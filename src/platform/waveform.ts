/**
 * Lightweight peak envelopes for audio / video-with-audio clips.
 * Cached by storage key so scrubbing the timeline never re-decodes.
 */

import { readMedia } from '../platform/mediaVault';

const MAX_DECODE_BYTES = 80 * 1024 * 1024;
const cache = new Map<string, Float32Array>();
const inflight = new Map<string, Promise<Float32Array>>();

let decodeCtx: AudioContext | null = null;
function getDecodeCtx(): AudioContext | null {
  if (decodeCtx) return decodeCtx;
  if (typeof AudioContext === 'undefined') return null;
  try {
    decodeCtx = new AudioContext({ sampleRate: 22050 });
    return decodeCtx;
  } catch {
    return null;
  }
}

const cacheKeyFor = (storageKey: string, buckets: number) => `${storageKey}:${buckets}`;

/**
 * Returns ~N peak samples in 0–1. Empty array if the asset has no audio or
 * decoding fails — callers should fall back to a flat tint.
 */
export async function getWaveformPeaks(
  storageKey: string,
  buckets = 128,
): Promise<Float32Array> {
  const key = cacheKeyFor(storageKey, buckets);
  const cached = cache.get(key);
  if (cached) return cached;

  let pending = inflight.get(key);
  if (!pending) {
    pending = decodePeaks(storageKey, buckets).finally(() => inflight.delete(key));
    inflight.set(key, pending);
  }
  return pending;
}

async function decodePeaks(storageKey: string, buckets: number): Promise<Float32Array> {
  const key = cacheKeyFor(storageKey, buckets);
  const empty = new Float32Array(buckets);
  const ctx = getDecodeCtx();
  if (!ctx) {
    cache.set(key, empty);
    return empty;
  }

  try {
    const blob = await readMedia(storageKey);
    if (!blob || blob.size > MAX_DECODE_BYTES) {
      cache.set(key, empty);
      return empty;
    }
    const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
    const channel = buffer.getChannelData(0);
    const peaks = new Float32Array(buckets);
    const block = Math.max(1, Math.floor(channel.length / buckets));

    for (let i = 0; i < buckets; i++) {
      let peak = 0;
      const start = i * block;
      const end = Math.min(channel.length, start + block);
      for (let j = start; j < end; j++) {
        const v = Math.abs(channel[j]);
        if (v > peak) peak = v;
      }
      peaks[i] = peak;
    }

    // Normalise so quiet voiceovers still read as a shape.
    let max = 0;
    for (let i = 0; i < peaks.length; i++) max = Math.max(max, peaks[i]);
    if (max > 0) {
      for (let i = 0; i < peaks.length; i++) peaks[i] /= max;
    }

    cache.set(key, peaks);
    return peaks;
  } catch (err) {
    console.warn('[MotionDeck] waveform decode failed', storageKey, err);
    cache.set(key, empty);
    return empty;
  }
}

export function clearWaveformCache(storageKey?: string): void {
  if (storageKey) {
    const prefix = `${storageKey}:`;
    for (const k of cache.keys()) if (k.startsWith(prefix)) cache.delete(k);
    for (const k of inflight.keys()) if (k.startsWith(prefix)) inflight.delete(k);
  } else {
    cache.clear();
    inflight.clear();
  }
}
