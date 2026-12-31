/**
 * Playback clock.
 *
 * Time advances from `performance.now()` deltas rather than a frame counter, so
 * playback stays correct on 120Hz displays and when frames are dropped. The playhead
 * is written straight to the store; only components that subscribe to it re-render.
 */

import { useEffect, useRef } from 'react';
import { useEditor } from '../state/editorStore';
import type { MediaPool } from '../render/mediaPool';
import type { Scene } from '../core/types';

function activeMedia(scene: Scene, time: number) {
  const out: { assetId: string; sourceTime: number; rate: number; volume: number }[] = [];
  const hasSolo = scene.layers.some(
    (l) => (l.type === 'audio' || l.type === 'video') && Boolean(l.solo),
  );
  for (const layer of scene.layers) {
    if (layer.hidden) continue;
    if (hasSolo && (layer.type === 'audio' || layer.type === 'video') && !layer.solo) continue;
    const local = time - layer.start;
    if (local < 0 || local >= layer.duration) continue;
    if (layer.type === 'video') {
      out.push({
        assetId: layer.assetId,
        sourceTime: layer.trimStart + local * layer.playbackRate,
        rate: layer.playbackRate,
        volume: layer.muted ? 0 : layer.volume,
      });
    } else if (layer.type === 'audio') {
      // Fades are applied here so preview matches the exported mixdown.
      const fadeIn = layer.fadeIn > 0 ? Math.min(1, local / layer.fadeIn) : 1;
      const remaining = layer.duration - local;
      const fadeOut = layer.fadeOut > 0 ? Math.min(1, remaining / layer.fadeOut) : 1;
      out.push({
        assetId: layer.assetId,
        sourceTime: layer.trimStart + local,
        rate: 1,
        volume: layer.muted ? 0 : layer.volume * fadeIn * fadeOut,
      });
    }
  }
  return out;
}

export function usePlayback(pool: MediaPool | null) {
  const lastTick = useRef(0);
  const rafRef = useRef(0);

  useEffect(() => {
    if (!pool) return;

    const tick = (now: number) => {
      const state = useEditor.getState();
      if (!state.isPlaying) {
        rafRef.current = 0;
        lastTick.current = 0;
        return;
      }

      const dt = lastTick.current === 0 ? 0 : (now - lastTick.current) / 1000;
      lastTick.current = now;
      // A tab that was backgrounded produces a huge delta; clamp rather than jump.
      const step = Math.min(dt, 0.25);

      const scene = state.project.scenes[state.activeSceneIndex];
      const duration = state.sceneDuration();
      const workStart =
        scene?.workAreaStart !== undefined ? Math.max(0, Math.min(scene.workAreaStart, duration)) : 0;
      const workEnd =
        scene?.workAreaEnd !== undefined
          ? Math.max(workStart + 0.05, Math.min(scene.workAreaEnd, duration))
          : duration;

      let next = state.playhead + step;
      if (next >= workEnd) {
        if (state.loop) {
          next = workStart;
        } else {
          rafRef.current = 0;
          lastTick.current = 0;
          useEditor.setState({ playhead: workEnd, isPlaying: false });
          pool.pause();
          return;
        }
      } else if (next < workStart) {
        next = workStart;
      }

      useEditor.setState({ playhead: next });
      pool.play(activeMedia(state.project.scenes[state.activeSceneIndex], next));
      rafRef.current = requestAnimationFrame(tick);
    };

    const start = () => {
      if (rafRef.current) return;
      lastTick.current = 0;
      const state = useEditor.getState();
      pool.play(activeMedia(state.project.scenes[state.activeSceneIndex], state.playhead));
      rafRef.current = requestAnimationFrame(tick);
    };

    const stop = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      lastTick.current = 0;
      pool.pause();
    };

    if (useEditor.getState().isPlaying) start();

    // Pausing stops both the rAF loop and the underlying media elements.
    const unsubscribe = useEditor.subscribe((state, prev) => {
      if (state.isPlaying === prev.isPlaying) return;
      if (state.isPlaying) start();
      else stop();
    });

    return () => {
      unsubscribe();
      stop();
    };
  }, [pool]);
}
