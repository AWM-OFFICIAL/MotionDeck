/**
 * Timeline.
 *
 * Deliberately simpler than a pro NLE: one lane per layer type, drag to move,
 * edge-drag to trim, snapping to neighbours and the playhead. Keyframes appear as
 * diamonds only once a layer actually has them, so beginners never see them.
 */

import clsx from 'clsx';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useEditor } from '../state/editorStore';
import type { AnimatableProperty, Layer } from '../core/types';
import { clamp } from '../core/easing';
import { getWaveformPeaks } from '../platform/waveform';
import { IconButton, Tooltip } from '../ui/primitives';
import {
  IconAudio,
  IconBackground,
  IconCallout,
  IconCamera,
  IconEye,
  IconEyeOff,
  IconKeyframe,
  IconLock,
  IconMedia,
  IconShape,
  IconSplit,
  IconText,
  IconTrash,
  IconUnlock,
} from '../ui/icons';

const LANE_HEIGHT = 34;
const HEADER_WIDTH = 196;
const RULER_HEIGHT = 26;

const LAYER_ICON: Record<Layer['type'], typeof IconMedia> = {
  video: IconMedia,
  image: IconMedia,
  text: IconText,
  shape: IconShape,
  callout: IconCallout,
  frame: IconMedia,
  audio: IconAudio,
  null: IconKeyframe,
  adjustment: IconBackground,
};

const LAYER_TINT: Record<Layer['type'], string> = {
  video: 'bg-[#1c4a56] border-[#2b7488] hover:bg-[#215a68]',
  image: 'bg-[#1c4a56] border-[#2b7488] hover:bg-[#215a68]',
  text: 'bg-[#3a3560] border-[#544b8a] hover:bg-[#443d70]',
  shape: 'bg-[#2c4a34] border-[#3f6b4a] hover:bg-[#345840]',
  callout: 'bg-[#5a4320] border-[#87642f] hover:bg-[#6a5026]',
  frame: 'bg-[#2f3540] border-[#4b5563] hover:bg-[#3a4250]',
  audio: 'bg-[#4a2f45] border-[#6f4667] hover:bg-[#583753]',
  null: 'bg-[#593c14] border-[#b4741a] hover:bg-[#6e4b1a]',
  adjustment: 'bg-[#3b295e] border-[#7c56c7] hover:bg-[#493373]',
};

type DragKind = 'move' | 'trimStart' | 'trimEnd';

interface DragState {
  kind: DragKind;
  layerId: string;
  startX: number;
  origStart: number;
  origDuration: number;
  origTrimStart: number;
}

export function Timeline() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const headersScrollRef = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<DragState | null>(null);

  const scene = useEditor((s) => s.project.scenes[s.activeSceneIndex]);
  const assets = useEditor((s) => s.project.assets);
  const playhead = useEditor((s) => s.playhead);
  const pxPerSecond = useEditor((s) => s.timelinePxPerSecond);
  const setPxPerSecond = useEditor((s) => s.setTimelinePxPerSecond);
  const selectedIds = useEditor((s) => s.selectedLayerIds);
  const selectLayers = useEditor((s) => s.selectLayers);
  const setPlayhead = useEditor((s) => s.setPlayhead);
  const updateLayer = useEditor((s) => s.updateLayer);
  const removeLayers = useEditor((s) => s.removeLayers);
  const splitLayer = useEditor((s) => s.splitLayerAtPlayhead);
  const autoKey = useEditor((s) => s.autoKey);
  const setAutoKey = useEditor((s) => s.setAutoKey);
  const easyEaseSelected = useEditor((s) => s.easyEaseSelected);
  const staggerSelectedLayers = useEditor((s) => s.staggerSelectedLayers);
  const setWorkArea = useEditor((s) => s.setWorkArea);
  const clearWorkArea = useEditor((s) => s.clearWorkArea);
  const toggleLayerSolo = useEditor((s) => s.toggleLayerSolo);
  const cycleLayerLabelColor = useEditor((s) => s.cycleLayerLabelColor);
  const jumpToKeyframe = useEditor((s) => s.jumpToKeyframe);
  const mode = useEditor((s) => s.mode);
  const hasWorkArea = scene.workAreaStart !== undefined || scene.workAreaEnd !== undefined;
  const workStart = scene.workAreaStart ?? 0;
  const workEnd = scene.workAreaEnd ?? scene.duration;

  const hasSelectedKeyframes = useMemo(
    () =>
      scene.layers.some(
        (l) => selectedIds.includes(l.id) && Object.values(l.keyframes).some((t) => (t?.length ?? 0) > 0),
      ),
    [scene.layers, selectedIds],
  );

  const duration = useMemo(
    () => Math.max(scene.duration, ...scene.layers.map((l) => l.start + l.duration), 2),
    [scene],
  );
  const contentWidth = duration * pxPerSecond + 120;

  /* ------------------------------------------------------- scrubbing */

  const timeFromClientX = useCallback(
    (clientX: number) => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect) return 0;
      const scroll = scrollRef.current?.scrollLeft ?? 0;
      return clamp((clientX - rect.left + scroll) / pxPerSecond, 0, duration);
    },
    [pxPerSecond, duration],
  );

  const scrubbing = useRef(false);
  const startScrub = (e: React.PointerEvent) => {
    scrubbing.current = true;
    useEditor.getState().pause();
    setPlayhead(timeFromClientX(e.clientX));
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  /* ---------------------------------------------------- clip dragging */

  useEffect(() => {
    if (!drag) return;

    const snapTargets = [
      0,
      duration,
      ...scene.layers.filter((l) => l.id !== drag.layerId).flatMap((l) => [l.start, l.start + l.duration]),
    ];
    const snap = (value: number, threshold: number) => {
      let best = value;
      let bestDist = threshold;
      for (const target of [...snapTargets, useEditor.getState().playhead]) {
        const dist = Math.abs(target - value);
        if (dist < bestDist) {
          bestDist = dist;
          best = target;
        }
      }
      return best;
    };

    const move = (e: PointerEvent) => {
      const deltaSeconds = (e.clientX - drag.startX) / pxPerSecond;
      const threshold = 8 / pxPerSecond;
      const layer = scene.layers.find((l) => l.id === drag.layerId);
      if (!layer) return;

      if (drag.kind === 'move') {
        const start = Math.max(0, e.shiftKey ? drag.origStart + deltaSeconds : snap(drag.origStart + deltaSeconds, threshold));
        updateLayer(drag.layerId, { start }, 'Move clip', true);
        return;
      }

      if (drag.kind === 'trimStart') {
        const rate = layer.type === 'video' ? Math.max(layer.playbackRate, 0.01) : 1;
        const minDeltaForTrim =
          layer.type === 'video' || layer.type === 'audio' ? -drag.origTrimStart / rate : -Infinity;
        const rawStart = clamp(
          drag.origStart + Math.max(deltaSeconds, minDeltaForTrim),
          0,
          drag.origStart + drag.origDuration - 0.15,
        );
        const start = e.shiftKey ? rawStart : snap(rawStart, threshold);
        const clampedStart = Math.max(drag.origStart + minDeltaForTrim, start);
        const delta = clampedStart - drag.origStart;
        const nextDuration = Math.max(0.15, drag.origDuration - delta);
        const patch: Partial<Layer> & { trimStart?: number; trimEnd?: number } = {
          start: clampedStart,
          duration: nextDuration,
        };
        // Trimming the head of a media clip must advance its in-point too.
        if (layer.type === 'video' || layer.type === 'audio') {
          const nextTrimStart = Math.max(0, drag.origTrimStart + delta * rate);
          patch.trimStart = nextTrimStart;
          patch.trimEnd = nextTrimStart + nextDuration * rate;
        }
        updateLayer(drag.layerId, patch as Partial<Layer>, 'Trim clip', true);
        return;
      }

      const rawEnd = Math.max(drag.origStart + 0.15, drag.origStart + drag.origDuration + deltaSeconds);
      const snappedEnd = e.shiftKey ? rawEnd : snap(rawEnd, threshold);
      let nextDuration = Math.max(0.15, snappedEnd - drag.origStart);
      if (layer.type === 'video' || layer.type === 'audio') {
        const rate = layer.type === 'video' ? Math.max(layer.playbackRate, 0.01) : 1;
        const asset = assets.find((a) => a.id === layer.assetId);
        if (asset && asset.duration > 0) {
          const maxDuration = Math.max(0.15, (asset.duration - layer.trimStart) / rate);
          nextDuration = Math.min(nextDuration, maxDuration);
        }
        const patch: Partial<Layer> & { trimEnd?: number } = {
          duration: nextDuration,
          trimEnd: layer.trimStart + nextDuration * rate,
        };
        updateLayer(drag.layerId, patch as Partial<Layer>, 'Trim clip', true);
        return;
      }
      updateLayer(drag.layerId, { duration: nextDuration }, 'Trim clip', true);
    };

    const up = () => setDrag(null);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [drag, duration, pxPerSecond, scene.layers, assets, updateLayer]);

  /* ------------------------------------------------------------ ruler */

  const tickStep = useMemo(() => {
    const candidates = [0.1, 0.25, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300];
    return candidates.find((c) => c * pxPerSecond >= 62) ?? 600;
  }, [pxPerSecond]);

  const ticks = useMemo(() => {
    const out: number[] = [];
    for (let t = 0; t <= duration + tickStep; t += tickStep) out.push(Number(t.toFixed(3)));
    return out;
  }, [duration, tickStep]);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[var(--color-ink-850)]">
      {/* toolbar */}
      <div className="hairline-b flex h-9 shrink-0 items-center gap-1 px-2.5">
        <span className="text-[11.5px] font-semibold text-[var(--color-ink-300)]">
          Timeline
        </span>
        <div className="mx-2 h-4 w-px bg-[var(--color-ink-700)]" />
        <IconButton label="Split at playhead (S)" size="sm" onClick={splitLayer}>
          <IconSplit size={15} />
        </IconButton>
        <IconButton
          label="Delete selected (Del)"
          size="sm"
          tone="danger"
          disabled={selectedIds.length === 0}
          onClick={() => removeLayers(selectedIds)}
        >
          <IconTrash size={15} />
        </IconButton>

        <div className="mx-2 h-4 w-px bg-[var(--color-ink-700)]" />

        <Tooltip content="Auto-Key: record keyframes automatically when you move, scale, rotate, or fade">
          <button
            type="button"
            aria-pressed={autoKey}
            onClick={() => setAutoKey(!autoKey)}
            className={clsx(
              'inline-flex h-6 items-center gap-1.5 rounded-[6px] border px-2 text-[11px] font-medium transition-colors',
              autoKey
                ? 'border-[rgba(248,113,113,0.5)] bg-[rgba(248,113,113,0.14)] text-[#fca5a5]'
                : 'border-[var(--color-ink-700)] text-[var(--color-ink-300)] hover:border-[var(--color-ink-500)] hover:text-white',
            )}
          >
            <span
              className={clsx(
                'h-2 w-2 rounded-full',
                autoKey ? 'bg-[var(--color-danger)]' : 'bg-[var(--color-ink-500)]',
              )}
            />
            Auto-Key
          </button>
        </Tooltip>

        <Tooltip content="Smooth all selected keyframes (F9)">
          <button
            type="button"
            disabled={!hasSelectedKeyframes}
            onClick={easyEaseSelected}
            className="h-6 rounded-[6px] border border-[var(--color-ink-700)] px-2 text-[11px] font-medium text-[var(--color-ink-200)] transition-colors hover:border-[var(--color-ink-500)] hover:text-white disabled:pointer-events-none disabled:opacity-40"
          >
            Easy Ease
          </button>
        </Tooltip>

        {selectedIds.length >= 2 && (
          <Tooltip content="Cascade selected layers by 0.18s each">
            <button
              type="button"
              onClick={() => staggerSelectedLayers(0.18)}
              className="h-6 rounded-[6px] border border-[rgba(34,211,238,0.35)] bg-[rgba(34,211,238,0.08)] px-2 text-[11px] font-medium text-[var(--color-accent)] transition-colors hover:bg-[rgba(34,211,238,0.16)]"
            >
              Stagger
            </button>
          </Tooltip>
        )}

        <div className="mx-1.5 h-4 w-px bg-[var(--color-ink-700)]" />

        <Tooltip content="Jump to previous keyframe (J)">
          <button
            type="button"
            onClick={() => jumpToKeyframe('prev')}
            className="h-6 rounded-[6px] border border-[var(--color-ink-700)] px-1.5 text-[10.5px] font-medium text-[var(--color-ink-300)] transition-colors hover:border-[var(--color-ink-500)] hover:text-white"
          >
            Prev KF
          </button>
        </Tooltip>
        <Tooltip content="Jump to next keyframe (K)">
          <button
            type="button"
            onClick={() => jumpToKeyframe('next')}
            className="h-6 rounded-[6px] border border-[var(--color-ink-700)] px-1.5 text-[10.5px] font-medium text-[var(--color-ink-300)] transition-colors hover:border-[var(--color-ink-500)] hover:text-white"
          >
            Next KF
          </button>
        </Tooltip>

        <Tooltip content="Set Work Area start at playhead (B)">
          <button
            type="button"
            onClick={() => setWorkArea(playhead, undefined)}
            className="h-6 rounded-[6px] border border-[var(--color-ink-700)] px-1.5 text-[10.5px] font-medium text-[var(--color-ink-300)] transition-colors hover:border-[var(--color-ink-500)] hover:text-white"
          >
            B
          </button>
        </Tooltip>
        <Tooltip content="Set Work Area end at playhead (N)">
          <button
            type="button"
            onClick={() => setWorkArea(undefined, playhead)}
            className="h-6 rounded-[6px] border border-[var(--color-ink-700)] px-1.5 text-[10.5px] font-medium text-[var(--color-ink-300)] transition-colors hover:border-[var(--color-ink-500)] hover:text-white"
          >
            N
          </button>
        </Tooltip>
        {hasWorkArea && (
          <Tooltip content="Clear Work Area loop range">
            <button
              type="button"
              onClick={clearWorkArea}
              className="h-6 rounded-[6px] border border-[rgba(34,211,238,0.35)] bg-[rgba(34,211,238,0.08)] px-1.5 text-[10.5px] font-medium text-[var(--color-accent)] transition-colors hover:bg-[rgba(34,211,238,0.16)]"
            >
              Reset
            </button>
          </Tooltip>
        )}

        <div className="flex-1" />

        <span className="text-[11px] text-[var(--color-ink-500)]">Zoom</span>
        <input
          type="range"
          aria-label="Timeline zoom"
          min={12}
          max={420}
          step={1}
          value={pxPerSecond}
          onChange={(e) => setPxPerSecond(Number(e.target.value))}
          className="w-28"
        />
      </div>

      <div className="flex min-h-0 flex-1">
        {/* lane headers */}
        <div
          className="hairline-r shrink-0 overflow-hidden bg-[var(--color-ink-850)]"
          style={{ width: HEADER_WIDTH }}
        >
          <div className="hairline-b" style={{ height: RULER_HEIGHT }} />
          <div
            ref={headersScrollRef}
            className="overflow-y-hidden"
            style={{ maxHeight: `calc(100% - ${RULER_HEIGHT}px)` }}
          >
            {scene.layers.length === 0 && (
              <p className="px-3 py-4 text-[11.5px] leading-relaxed text-[var(--color-ink-500)]">
                Record or import to add your first clip.
              </p>
            )}
            {[...scene.layers].reverse().map((layer) => {
              const Icon = LAYER_ICON[layer.type];
              return (
                <div
                  key={layer.id}
                  onClick={() => selectLayers([layer.id])}
                  className={clsx(
                    'group flex cursor-pointer items-center gap-1.5 px-2.5',
                    selectedIds.includes(layer.id) && 'bg-[rgba(34,211,238,0.07)]',
                  )}
                  style={{ height: LANE_HEIGHT }}
                >
                  <button
                    type="button"
                    title="Cycle label color"
                    aria-label={`Cycle label color for ${layer.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      cycleLayerLabelColor(layer.id);
                    }}
                    className="h-3 w-1.5 shrink-0 rounded-full transition-transform hover:scale-x-125"
                    style={{ background: layer.labelColor ?? '#4b5563' }}
                  />
                  <Icon size={13} className="shrink-0 text-[var(--color-ink-400)]" />
                  <span className="min-w-0 flex-1 truncate text-[12px] text-[var(--color-ink-200)]">
                    {layer.name}
                  </span>
                  <button
                    type="button"
                    aria-label={layer.solo ? `Unsolo ${layer.name}` : `Solo ${layer.name}`}
                    aria-pressed={Boolean(layer.solo)}
                    title={layer.solo ? 'Solo on' : 'Solo layer'}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleLayerSolo(layer.id);
                    }}
                    className={clsx(
                      'flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] text-[9.5px] font-bold transition-opacity',
                      layer.solo
                        ? 'bg-[var(--color-warn)] text-[#1a1305] opacity-100'
                        : 'text-[var(--color-ink-400)] opacity-0 hover:bg-white/10 hover:text-white group-hover:opacity-100 focus-visible:opacity-100',
                    )}
                  >
                    S
                  </button>
                  <button
                    type="button"
                    aria-label={layer.hidden ? `Show ${layer.name}` : `Hide ${layer.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateLayer(layer.id, { hidden: !layer.hidden }, 'Toggle visibility');
                    }}
                    className={clsx(
                      'shrink-0 transition-opacity hover:text-white',
                      layer.hidden
                        ? 'text-[var(--color-warn)] opacity-100'
                        : 'text-[var(--color-ink-400)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
                    )}
                  >
                    {layer.hidden ? <IconEyeOff size={13} /> : <IconEye size={13} />}
                  </button>
                  <button
                    type="button"
                    aria-label={layer.locked ? `Unlock ${layer.name}` : `Lock ${layer.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateLayer(layer.id, { locked: !layer.locked }, 'Toggle lock');
                    }}
                    className={clsx(
                      'shrink-0 transition-opacity hover:text-white',
                      layer.locked
                        ? 'text-[var(--color-warn)] opacity-100'
                        : 'text-[var(--color-ink-400)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
                    )}
                  >
                    {layer.locked ? <IconLock size={13} /> : <IconUnlock size={13} />}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* tracks */}
        <div
          ref={scrollRef}
          className="relative min-w-0 flex-1 overflow-auto"
          onScroll={(e) => {
            if (headersScrollRef.current) {
              headersScrollRef.current.scrollTop = e.currentTarget.scrollTop;
            }
          }}
        >
          <div ref={trackRef} className="relative" style={{ width: contentWidth }}>
            {/* ruler */}
            <div
              className="hairline-b sticky top-0 z-20 cursor-ew-resize bg-[var(--color-ink-850)]"
              style={{ height: RULER_HEIGHT }}
              title="Click to scrub, double-click to reset Work Area"
              onDoubleClick={() => hasWorkArea && clearWorkArea()}
              onPointerDown={startScrub}
              onPointerMove={(e) => scrubbing.current && setPlayhead(timeFromClientX(e.clientX))}
              onPointerUp={() => (scrubbing.current = false)}
            >
              {hasWorkArea && (
                <div
                  className="pointer-events-none absolute bottom-0 top-0 border-x-2 border-[var(--color-accent)] bg-[rgba(34,211,238,0.14)]"
                  style={{
                    left: workStart * pxPerSecond,
                    width: Math.max(4, (workEnd - workStart) * pxPerSecond),
                  }}
                />
              )}
              {ticks.map((t) => (
                <div key={t} className="absolute top-0 h-full" style={{ left: t * pxPerSecond }}>
                  <div className="h-2 w-px bg-[var(--color-ink-600)]" />
                  <span className="tabular absolute left-1 top-1.5 text-[10px] text-[var(--color-ink-500)]">
                    {formatTick(t)}
                  </span>
                </div>
              ))}
            </div>

            {/* lanes */}
            <div className="relative">
              {[...scene.layers].reverse().map((layer, index) => (
                <div
                  key={layer.id}
                  className={clsx('relative', index % 2 === 1 && 'bg-[rgba(255,255,255,0.012)]')}
                  style={{ height: LANE_HEIGHT }}
                >
                  <Clip
                    layer={layer}
                    pxPerSecond={pxPerSecond}
                    selected={selectedIds.includes(layer.id)}
                    showKeyframes={mode === 'advanced'}
                    onSelect={(additive) => {
                      if (additive) useEditor.getState().toggleLayerSelected(layer.id);
                      else selectLayers([layer.id]);
                    }}
                    onDragStart={(kind, clientX) =>
                      setDrag({
                        kind,
                        layerId: layer.id,
                        startX: clientX,
                        origStart: layer.start,
                        origDuration: layer.duration,
                        origTrimStart:
                          layer.type === 'video' || layer.type === 'audio' ? layer.trimStart : 0,
                      })
                    }
                  />
                </div>
              ))}

              {/* scene end marker */}
              <div
                className="pointer-events-none absolute top-0 h-full w-px bg-[var(--color-ink-600)]"
                style={{ left: scene.duration * pxPerSecond }}
              />
            </div>

            {/* playhead */}
            <div
              className="pointer-events-none absolute top-0 z-30 h-full"
              style={{ left: playhead * pxPerSecond }}
            >
              <div className="h-full w-px bg-[var(--color-accent)]" />
              <div className="absolute -left-[5px] top-0 h-2.5 w-2.5 rotate-45 rounded-[2px] bg-[var(--color-accent)]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ clip */

function Clip({
  layer,
  pxPerSecond,
  selected,
  showKeyframes,
  onSelect,
  onDragStart,
}: {
  layer: Layer;
  pxPerSecond: number;
  selected: boolean;
  showKeyframes: boolean;
  onSelect: (additive: boolean) => void;
  onDragStart: (kind: DragKind, clientX: number) => void;
}) {
  const left = layer.start * pxPerSecond;
  const width = Math.max(14, layer.duration * pxPerSecond);
  const keyframeEntries = showKeyframes
    ? (Object.entries(layer.keyframes) as [AnimatableProperty, { id: string; time: number; easing: string }[]][])
    : [];

  const motionBands: { label: string; start: number; end: number; color: string }[] = [];
  if (layer.motion.entrance !== 'none') {
    motionBands.push({
      label: 'In',
      start: 0,
      end: Math.min(layer.duration, layer.motion.entranceDuration),
      color: 'bg-[#22d3ee]/70',
    });
  }
  if (layer.motion.idle !== 'none') {
    const inEnd = layer.motion.entrance !== 'none' ? layer.motion.entranceDuration : 0;
    const outStart =
      layer.motion.exit !== 'none' ? Math.max(0, layer.duration - layer.motion.exitDuration) : layer.duration;
    if (outStart > inEnd) {
      motionBands.push({
        label: 'Emp',
        start: inEnd,
        end: outStart,
        color: 'bg-[#a78bfa]/55',
      });
    }
  }
  if (layer.motion.exit !== 'none') {
    motionBands.push({
      label: 'Out',
      start: Math.max(0, layer.duration - layer.motion.exitDuration),
      end: layer.duration,
      color: 'bg-[#fb7185]/65',
    });
  }

  const assetId = layer.type === 'video' || layer.type === 'audio' ? layer.assetId : null;
  const storageKey = useEditor((s) =>
    assetId ? s.project.assets.find((a) => a.id === assetId)?.storageKey : undefined,
  );
  const [peaks, setPeaks] = useState<Float32Array | null>(null);

  useEffect(() => {
    if (!storageKey || (layer.type !== 'audio' && layer.type !== 'video')) {
      setPeaks(null);
      return;
    }
    let cancelled = false;
    void getWaveformPeaks(storageKey, 128).then((data) => {
      if (!cancelled) setPeaks(data);
    });
    return () => {
      cancelled = true;
    };
  }, [storageKey, layer.type]);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`${layer.name}, ${layer.duration.toFixed(1)} seconds`}
      onPointerDown={(e) => {
        if (layer.locked) return;
        onSelect(e.metaKey || e.ctrlKey);
        onDragStart('move', e.clientX);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(false);
        }
      }}
      className={clsx(
        'absolute top-1 flex h-[26px] items-center overflow-hidden rounded-[5px] border text-[11.5px] transition-colors',
        LAYER_TINT[layer.type],
        layer.locked ? 'cursor-not-allowed opacity-60' : 'cursor-grab active:cursor-grabbing',
        layer.hidden && 'opacity-40',
        selected && 'ring-1 ring-[var(--color-accent)] ring-offset-0',
      )}
      style={{
        left,
        width,
        ...(layer.labelColor ? { borderColor: layer.labelColor } : {}),
      }}
    >
      {peaks && peaks.some((v) => v > 0) && (
        <WaveformSvg peaks={peaks} className="pointer-events-none absolute inset-0 opacity-55" />
      )}
      <span className="pointer-events-none relative z-[1] truncate px-2 text-[var(--color-ink-100)]">
        {layer.name}
      </span>

      {motionBands.map((band) => (
        <Tooltip key={band.label} content={`${band.label} · ${layer.motion.entrance}/${layer.motion.idle}/${layer.motion.exit}`}>
          <span
            className={clsx('pointer-events-none absolute bottom-0 z-[1] h-[3px] rounded-sm', band.color)}
            style={{
              left: (band.start / Math.max(layer.duration, 0.01)) * width,
              width: Math.max(2, ((band.end - band.start) / Math.max(layer.duration, 0.01)) * width),
            }}
          />
        </Tooltip>
      ))}

      {keyframeEntries.map(([property, track]) =>
        track.map((kf) => (
          <Tooltip
            key={kf.id}
            content={`${property} · ${kf.time.toFixed(2)}s (${kf.easing}): drag to retime, double-click to remove`}
          >
            <button
              type="button"
              aria-label={`${property} keyframe at ${kf.time.toFixed(2)} seconds`}
              className="absolute top-1/2 z-[3] h-2.5 w-2.5 -translate-y-1/2 rotate-45 cursor-ew-resize border border-[#0c0d10] bg-[var(--color-warn)] transition-transform hover:scale-125"
              style={{ left: kf.time * pxPerSecond - 5 }}
              onPointerDown={(e) => {
                e.stopPropagation();
                e.preventDefault();
                const startX = e.clientX;
                const origTime = kf.time;
                const store = useEditor.getState();
                store.selectLayers([layer.id]);
                store.setPlayhead(layer.start + origTime);
                const onMove = (ev: PointerEvent) => {
                  const dx = ev.clientX - startX;
                  const next = clamp(origTime + dx / pxPerSecond, 0, layer.duration);
                  useEditor.getState().moveKeyframe(layer.id, property, kf.id, next);
                  useEditor.getState().setPlayhead(layer.start + next);
                };
                const onUp = () => {
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                  window.removeEventListener('pointercancel', onUp);
                };
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
                window.addEventListener('pointercancel', onUp);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                useEditor.getState().removeKeyframe(layer.id, property, kf.id);
              }}
            />
          </Tooltip>
        )),
      )}

      {layer.type === 'video' &&
        layer.camera.focusPoints.map((fp, index) => (
          <Tooltip key={fp.id} content={`Focus ${index + 1} · ${fp.time.toFixed(2)}s`}>
            <button
              type="button"
              className="absolute top-0.5 z-[2] h-2 w-2 -translate-x-1/2 rounded-full border border-[#0c0d10] bg-[var(--color-accent)]"
              style={{ left: fp.time * pxPerSecond }}
              onPointerDown={(e) => {
                e.stopPropagation();
                useEditor.getState().setPlayhead(layer.start + fp.time);
                useEditor.getState().selectLayers([layer.id]);
              }}
              aria-label={`Focus ${index + 1}`}
            />
          </Tooltip>
        ))}

      {!layer.locked && (
        <>
          <span
            role="separator"
            aria-label="Trim start"
            onPointerDown={(e) => {
              e.stopPropagation();
              onDragStart('trimStart', e.clientX);
            }}
            className="absolute left-0 top-0 z-[2] h-full w-1.5 cursor-ew-resize hover:bg-white/25"
          />
          <span
            role="separator"
            aria-label="Trim end"
            onPointerDown={(e) => {
              e.stopPropagation();
              onDragStart('trimEnd', e.clientX);
            }}
            className="absolute right-0 top-0 z-[2] h-full w-1.5 cursor-ew-resize hover:bg-white/25"
          />
        </>
      )}
    </div>
  );
}

function WaveformSvg({ peaks, className }: { peaks: Float32Array; className?: string }) {
  const mid = 13;
  const path = Array.from(peaks, (v, i) => {
    const x = (i / Math.max(peaks.length - 1, 1)) * 100;
    const h = Math.max(1, v * 10);
    return `M${x} ${mid - h} V${mid + h}`;
  }).join(' ');

  return (
    <svg viewBox="0 0 100 26" preserveAspectRatio="none" className={className} aria-hidden>
      <path d={path} stroke="rgba(255,255,255,0.55)" strokeWidth={0.6} fill="none" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function formatTick(seconds: number): string {
  if (seconds < 60) return `${Number(seconds.toFixed(2))}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export { IconCamera };
