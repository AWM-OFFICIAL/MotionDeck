import { describe, expect, it } from 'vitest';
import { resolveLayerTransform } from '../animation';
import {
  BLEND_MODE_OPTIONS,
  COLOR_LOOKS,
  MASK_OPTIONS,
  TILT_PRESETS,
  createProject,
  createShapeLayer,
  createTextLayer,
} from '../defaults';
import { MOTION_PRESETS } from '../../library/motionPresets';
import { useEditor } from '../../state/editorStore';

describe('after effects basics', () => {
  it('resolves base tilt, tiltIn entrance, and tiltFloat idle', () => {
    const layer = createTextLayer('Hero', 0, 5);
    layer.tilt = { x: 6, y: -14 };
    const base = resolveLayerTransform(layer, 2, { canvasWidth: 1920, canvasHeight: 1080 });
    expect(base.tiltX).toBeCloseTo(6, 2);
    expect(base.tiltY).toBeCloseTo(-14, 2);

    layer.tilt = { x: 0, y: 0 };
    layer.motion = { ...layer.motion, entrance: 'tiltIn', entranceDuration: 1 };
    const start = resolveLayerTransform(layer, 0, { canvasWidth: 1920, canvasHeight: 1080 });
    const end = resolveLayerTransform(layer, 1.2, { canvasWidth: 1920, canvasHeight: 1080 });
    expect(Math.abs(start.tiltX)).toBeGreaterThan(Math.abs(end.tiltX));

    layer.motion = { ...layer.motion, entrance: 'none', idle: 'tiltFloat', intensity: 1 };
    const swayA = resolveLayerTransform(layer, 0, { canvasWidth: 1920, canvasHeight: 1080 });
    const swayB = resolveLayerTransform(layer, 1.5, { canvasWidth: 1920, canvasHeight: 1080 });
    expect(swayA.tiltX).not.toBeCloseTo(swayB.tiltX, 2);
    expect(swayA.tiltY).not.toBeCloseTo(swayB.tiltY, 2);
  });

  it('auto-key seeds t=0 and upserts keyframes on updateLayer, plus easing and Easy Ease (F9)', () => {
    const store = useEditor.getState();
    store.loadProject(createProject('AutoKeyTest'));
    const text = createTextLayer('Title', 0, 6);
    text.position = { x: 0, y: 0 };
    store.addLayer(text);
    store.selectLayers([text.id]);
    store.setAutoKey(true);
    store.setPlayhead(2);
    store.updateLayer(text.id, { position: { x: 240, y: 0 }, opacity: 0.5 });
    store.setAutoKey(false);

    const updated = useEditor.getState().findLayer(text.id)!;
    expect(updated.keyframes.x?.map((k) => [k.time, k.value])).toEqual([
      [0, 0],
      [2, 240],
    ]);
    expect(updated.keyframes.y).toBeUndefined();
    expect(updated.keyframes.opacity?.map((k) => [k.time, k.value])).toEqual([
      [0, 1],
      [2, 0.5],
    ]);

    const kfId = updated.keyframes.x![1].id;
    store.updateKeyframeEasing(text.id, 'x', kfId, 'spring');
    expect(useEditor.getState().findLayer(text.id)!.keyframes.x![1].easing).toBe('spring');

    store.easyEaseSelected();
    expect(useEditor.getState().findLayer(text.id)!.keyframes.x![1].easing).toBe('easeInOut');
  });

  it('staggers, sequences, and matches end times for selected layers', () => {
    const store = useEditor.getState();
    store.loadProject(createProject('ChoreoTest'));
    const a = createShapeLayer('rect');
    a.start = 1;
    a.duration = 2;
    const b = createTextLayer('One', 1, 3);
    const c = createTextLayer('Two', 1, 1);

    store.addLayer(a);
    store.addLayer(b);
    store.addLayer(c);
    store.selectLayers([a.id, b.id, c.id]);

    store.staggerSelectedLayers(0.25);
    let layers = useEditor.getState().activeScene().layers;
    expect(layers.map((l) => l.start)).toEqual([1, 1.25, 1.5]);

    store.sequenceSelectedLayers();
    layers = useEditor.getState().activeScene().layers;
    expect(layers.map((l) => l.start)).toEqual([1, 3, 6]);

    store.matchSelectedDurations();
    layers = useEditor.getState().activeScene().layers;
    const ends = layers.map((l) => Number((l.start + l.duration).toFixed(2)));
    expect(ends).toEqual([7, 7, 7]);
  });

  it('exposes tilt, color look, mask, blend mode, and 3D motion presets', () => {
    expect(TILT_PRESETS.length).toBeGreaterThanOrEqual(4);
    expect(COLOR_LOOKS.length).toBeGreaterThanOrEqual(5);
    expect(MASK_OPTIONS.some((m) => m.id === 'circle')).toBe(true);
    expect(BLEND_MODE_OPTIONS.some((b) => b.id === 'screen')).toBe(true);
    expect(MOTION_PRESETS.some((p) => p.id === 'tiltIn')).toBe(true);
    expect(MOTION_PRESETS.some((p) => p.id === 'tiltFloat')).toBe(true);
  });
});
