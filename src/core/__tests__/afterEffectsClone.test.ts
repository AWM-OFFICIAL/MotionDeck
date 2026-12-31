import { beforeEach, describe, expect, it } from 'vitest';
import {
  LAYER_LABEL_COLORS,
  createAdjustmentLayer,
  createNullLayer,
  createProject,
  createShapeLayer,
} from '../defaults';
import {
  findAdjacentKeyframeTime,
  resolveWorldParentTransform,
  wouldCreateParentCycle,
} from '../hierarchy';
import { useEditor } from '../../state/editorStore';

describe('After Effects core clone helpers', () => {
  it('creates Null and Adjustment layers with expected defaults', () => {
    const nullLayer = createNullLayer(1, 4);
    expect(nullLayer.type).toBe('null');
    expect(nullLayer.start).toBe(1);
    expect(nullLayer.duration).toBe(4);
    expect(nullLayer.size).toEqual({ width: 180, height: 180 });
    expect(nullLayer.labelColor).toBe('#F59E0B');

    const adj = createAdjustmentLayer(0.5, 6);
    expect(adj.type).toBe('adjustment');
    expect(adj.start).toBe(0.5);
    expect(adj.duration).toBe(6);
    expect(adj.effects).toBeDefined();
    expect(adj.labelColor).toBe('#A78BFA');
  });

  it('resolves multi-level grandparent -> parent -> child transforms accurately', () => {
    const project = createProject('Hierarchy Test', { width: 1920, height: 1080 });
    const scene = project.scenes[0];

    const root = createNullLayer(0, 10);
    root.position = { x: 100, y: 50 };
    root.scale = 2;
    root.rotation = 0;

    const mid = createShapeLayer('rect');
    mid.motion = { ...mid.motion, entrance: 'none' };
    mid.attachToLayerId = root.id;
    mid.position = { x: 20, y: 10 };
    mid.scale = 1.5;
    mid.rotation = 90;

    const child = createShapeLayer('ellipse');
    child.attachToLayerId = mid.id;

    scene.layers = [root, mid, child];

    const world = resolveWorldParentTransform(child, scene, 0, project.canvas);
    expect(world.x).toBeCloseTo(140);
    expect(world.y).toBeCloseTo(70);
    expect(world.scale).toBeCloseTo(3);
    expect(world.rotation).toBeCloseTo(90);
  });

  it('detects and safely breaks circular parenting links', () => {
    const project = createProject('Cycle Test', { width: 1920, height: 1080 });
    const scene = project.scenes[0];
    const a = createNullLayer(0, 5);
    const b = createNullLayer(0, 5);
    a.attachToLayerId = b.id;
    scene.layers = [a, b];

    expect(wouldCreateParentCycle(scene, a.id, a.id)).toBe(true);
    expect(wouldCreateParentCycle(scene, b.id, a.id)).toBe(true);

    // Force a cycle and confirm resolveWorldParentTransform terminates cleanly.
    b.attachToLayerId = a.id;
    const world = resolveWorldParentTransform(a, scene, 0, project.canvas);
    expect(Number.isFinite(world.x)).toBe(true);
    expect(Number.isFinite(world.y)).toBe(true);
  });

  it('finds adjacent keyframes across layers for J/K navigation', () => {
    const project = createProject('Keyframe Nav', { width: 1920, height: 1080 });
    const scene = project.scenes[0];
    const layer = createShapeLayer('rect');
    layer.start = 1;
    layer.keyframes = {
      x: [
        { id: 'k1', time: 0.5, value: 0, easing: 'linear' },
        { id: 'k2', time: 2.0, value: 100, easing: 'easeInOut' },
      ],
      opacity: [{ id: 'k3', time: 3.5, value: 0.5, easing: 'easeOut' }],
    };
    scene.layers = [layer];

    // Scene times are 1.5, 3.0, 4.5.
    expect(findAdjacentKeyframeTime(scene, [layer.id], 0, 'next')).toBeCloseTo(1.5);
    expect(findAdjacentKeyframeTime(scene, [layer.id], 1.5, 'next')).toBeCloseTo(3.0);
    expect(findAdjacentKeyframeTime(scene, [layer.id], 3.0, 'next')).toBeCloseTo(4.5);
    expect(findAdjacentKeyframeTime(scene, [layer.id], 4.5, 'next')).toBeNull();

    expect(findAdjacentKeyframeTime(scene, [layer.id], 5.0, 'prev')).toBeCloseTo(4.5);
    expect(findAdjacentKeyframeTime(scene, [layer.id], 3.0, 'prev')).toBeCloseTo(1.5);
    expect(findAdjacentKeyframeTime(scene, [layer.id], 1.5, 'prev')).toBeNull();
  });
});

describe('editorStore work area, solo, and label color actions', () => {
  beforeEach(() => {
    useEditor.getState().newProject('Store AE Test');
  });

  it('sets and clears the scene work area loop bounds', () => {
    useEditor.getState().setWorkArea(1.2, 4.5);
    let scene = useEditor.getState().activeScene();
    expect(scene.workAreaStart).toBe(1.2);
    expect(scene.workAreaEnd).toBe(4.5);

    // Setting end below start enforces a minimum 0.1s span.
    useEditor.getState().setWorkArea(3.0, 2.0);
    scene = useEditor.getState().activeScene();
    expect(scene.workAreaStart).toBe(3.0);
    expect(scene.workAreaEnd).toBeCloseTo(3.1);

    useEditor.getState().clearWorkArea();
    scene = useEditor.getState().activeScene();
    expect(scene.workAreaStart).toBeUndefined();
    expect(scene.workAreaEnd).toBeUndefined();
  });

  it('toggles layer solo and cycles label colors', () => {
    const nullLayer = createNullLayer(0, 5);
    useEditor.getState().addLayer(nullLayer, 'Add null');

    useEditor.getState().toggleLayerSolo(nullLayer.id);
    expect(useEditor.getState().findLayer(nullLayer.id)?.solo).toBe(true);
    useEditor.getState().toggleLayerSolo(nullLayer.id);
    expect(useEditor.getState().findLayer(nullLayer.id)?.solo).toBe(false);

    const startColor = useEditor.getState().findLayer(nullLayer.id)?.labelColor;
    const startIdx = LAYER_LABEL_COLORS.findIndex((c) => c.hex === startColor);
    useEditor.getState().cycleLayerLabelColor(nullLayer.id);
    const nextColor = useEditor.getState().findLayer(nullLayer.id)?.labelColor;
    expect(nextColor).toBe(LAYER_LABEL_COLORS[(startIdx + 1) % LAYER_LABEL_COLORS.length].hex);
  });
});
