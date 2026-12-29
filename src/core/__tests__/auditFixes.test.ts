import { describe, expect, it } from 'vitest';
import { resolveLayerTransform } from '../animation';
import { evaluateCamera } from '../camera';
import {
  createFrameLayer,
  createProject,
  createTextLayer,
  createVideoLayer,
  defaultCamera,
} from '../defaults';
import { useEditor } from '../../state/editorStore';
import { GifEncoder } from '../../export/gifEncoder';
import { normaliseCursorEvents } from '../../platform/recorder';
import { snapPosition } from '../../editor/snapGuides';

describe('audit fixes', () => {
  it('applies idle opacity modulation for breathe and highlight', () => {
    const breathe = createTextLayer('Pulse', 0, 6);
    breathe.motion = { ...breathe.motion, idle: 'breathe', intensity: 1.5 };
    const b0 = resolveLayerTransform(breathe, 0, { canvasWidth: 1920, canvasHeight: 1080 });
    const bPeak = resolveLayerTransform(breathe, 1.12, { canvasWidth: 1920, canvasHeight: 1080 });
    expect(b0.opacity).toBeLessThan(bPeak.opacity);
    expect(b0.opacity).toBeLessThan(1);

    const highlight = createTextLayer('Glow', 0, 6);
    highlight.motion = { ...highlight.motion, idle: 'highlight', intensity: 1.5 };
    const hLow = resolveLayerTransform(highlight, 1.35, { canvasWidth: 1920, canvasHeight: 1080 });
    const hHigh = resolveLayerTransform(highlight, 0.45, { canvasWidth: 1920, canvasHeight: 1080 });
    expect(hLow.opacity).toBeLessThan(hHigh.opacity);
  });

  it('uses sourceTime for cursor tracking while keeping focus points in layer-local time', () => {
    const cursor = [
      { t: 0, x: 0.1, y: 0.1 },
      { t: 5, x: 0.9, y: 0.9 },
      { t: 10, x: 0.9, y: 0.9 },
    ];
    const cam = {
      ...defaultCamera(),
      mode: 'followCursor' as const,
      zoom: 1.5,
      smoothing: 0,
      focusPoints: [
        {
          id: 'fp1',
          time: 1,
          x: 0.5,
          y: 0.5,
          zoom: 2.2,
          hold: 1,
          ramp: 0.1,
          easing: 'linear' as const,
        },
      ],
    };

    // At local time 0.2s with sourceTime 5.0s, cursor should be near (0.9, 0.9), focus inactive.
    const trimmed = evaluateCamera(cam, {
      time: 0.2,
      sourceTime: 5,
      cursor,
      source: { width: 1920, height: 1080 },
    });
    expect(trimmed.x).toBeGreaterThan(0.6);
    expect(trimmed.zoom).toBeCloseTo(1.5, 2);

    // At local time 1.5s, focus point should dominate regardless of sourceTime.
    const focused = evaluateCamera(cam, {
      time: 1.5,
      sourceTime: 7,
      cursor,
      source: { width: 1920, height: 1080 },
    });
    expect(focused.zoom).toBeCloseTo(2.2, 1);
    expect(focused.x).toBeCloseTo(0.5, 1);
  });

  it('remaps linkedLayerId, attachToLayerId, and groupId when duplicating a scene', () => {
    const store = useEditor.getState();
    store.loadProject(createProject('DupTest'));

    const video = createVideoLayer('asset-1', { duration: 6 });
    video.groupId = 'grp-orig';
    const frame = createFrameLayer('phoneAndroid', { duration: 6, linkedLayerId: video.id });
    frame.groupId = 'grp-orig';
    const badge = createTextLayer('Badge', 0, 4);
    badge.attachToLayerId = video.id;

    store.addLayer(video, 'Add video');
    store.addLayer(frame, 'Add frame');
    store.addLayer(badge, 'Add badge');
    store.duplicateScene(0);

    const state = useEditor.getState();
    expect(state.project.scenes).toHaveLength(2);
    const copy = state.project.scenes[1];
    const cVideo = copy.layers.find((l) => l.type === 'video')!;
    const cFrame = copy.layers.find((l) => l.type === 'frame')!;
    const cBadge = copy.layers.find((l) => l.type === 'text')!;

    expect(cVideo.id).not.toBe(video.id);
    expect(cFrame.linkedLayerId).toBe(cVideo.id);
    expect(cBadge.attachToLayerId).toBe(cVideo.id);
    expect(cVideo.groupId).toBeDefined();
    expect(cVideo.groupId).not.toBe('grp-orig');
    expect(cFrame.groupId).toBe(cVideo.groupId);
  });

  it('clears dangling attachToLayerId and linkedLayerId when deleting a layer', () => {
    const store = useEditor.getState();
    store.loadProject(createProject('RemoveTest'));

    const video = createVideoLayer('asset-1', { duration: 6 });
    const frame = createFrameLayer('phoneAndroid', { duration: 6, linkedLayerId: video.id });
    const badge = createTextLayer('Badge', 0, 4);
    badge.attachToLayerId = video.id;

    store.addLayer(video);
    store.addLayer(frame);
    store.addLayer(badge);
    store.removeLayers([video.id]);

    const scene = useEditor.getState().activeScene();
    const rFrame = scene.layers.find((l) => l.id === frame.id)!;
    const rBadge = scene.layers.find((l) => l.id === badge.id)!;
    expect(rFrame.type === 'frame' ? rFrame.linkedLayerId : undefined).toBeUndefined();
    expect(rBadge.attachToLayerId).toBeUndefined();
  });

  it('shifts keyframes, focus points, and cropTrack keyframes on splitLayerAtPlayhead', () => {
    const store = useEditor.getState();
    store.loadProject(createProject('SplitTest'));

    const video = createVideoLayer('asset-1', { duration: 10 });
    video.keyframes = {
      opacity: [
        { id: 'k1', time: 1, value: 0.2, easing: 'linear' },
        { id: 'k2', time: 6, value: 0.9, easing: 'linear' },
      ],
    };
    video.camera.focusPoints = [
      { id: 'f1', time: 1, x: 0.3, y: 0.3, zoom: 1.5, hold: 0.5, ramp: 0.2, easing: 'linear' },
      { id: 'f2', time: 6, x: 0.7, y: 0.7, zoom: 2, hold: 0.5, ramp: 0.2, easing: 'linear' },
    ];
    video.appScreen = {
      enabled: true,
      mode: 'custom',
      lockedAspect: false,
      aspectRatio: null,
      shape: 'rounded',
      cornerPreset: 'android',
      trackingEnabled: true,
      animateFullRecording: false,
      showSafeArea: false,
      cropTrack: {
        mode: 'tracked',
        initialRect: { x: 0, y: 0, width: 1, height: 1 },
        status: 'ready',
        avgConfidence: 0.9,
        keyframes: [
          { id: 'c1', time: 1, rect: { x: 0.1, y: 0.1, width: 0.5, height: 0.5 }, confidence: 0.9 },
          { id: 'c2', time: 6, rect: { x: 0.2, y: 0.2, width: 0.5, height: 0.5 }, confidence: 0.9 },
        ],
      },
    };

    store.addLayer(video);
    store.selectLayers([video.id]);
    store.setPlayhead(4);
    store.splitLayerAtPlayhead();

    const scene = useEditor.getState().activeScene();
    const left = scene.layers[0];
    const right = scene.layers[1];
    expect(left.keyframes.opacity?.map((k) => k.time)).toEqual([1]);
    expect(right.keyframes.opacity?.map((k) => k.time)).toEqual([2]);
    if (left.type === 'video' && right.type === 'video') {
      expect(left.camera.focusPoints.map((f) => f.time)).toEqual([1]);
      expect(right.camera.focusPoints.map((f) => f.time)).toEqual([2]);
      expect(left.appScreen?.cropTrack?.keyframes.map((k) => k.time)).toEqual([1]);
      expect(right.appScreen?.cropTrack?.keyframes.map((k) => k.time)).toEqual([2]);
    }
  });

  it('prunes nonexistent selectedLayerIds on redo', () => {
    const store = useEditor.getState();
    store.loadProject(createProject('RedoSel'));

    const text = createTextLayer('Temp', 0, 3);
    store.addLayer(text);
    store.removeLayers([text.id]);
    store.undo();
    store.selectLayers([text.id]);
    store.redo();

    expect(useEditor.getState().selectedLayerIds).toEqual([]);
  });

  it('encodes multi-frame GIF89a output using numeric LZW keys', async () => {
    const encoder = new GifEncoder(4, 4, 16);
    const makeFrame = (r: number, g: number, b: number) => {
      const data = new Uint8ClampedArray(4 * 4 * 4);
      for (let i = 0; i < data.length; i += 4) {
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
      }
      return { data, width: 4, height: 4 } as ImageData;
    };
    encoder.addFrame(makeFrame(255, 0, 0), 100);
    encoder.addFrame(makeFrame(0, 128, 255), 100);
    const blob = encoder.finish();
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const header = String.fromCharCode(...bytes.slice(0, 6));
    expect(blob.type).toBe('image/gif');
    expect(header).toBe('GIF89a');
    expect(bytes[bytes.length - 1]).toBe(0x3b);
  });

  it('drops paused cursor samples and subtracts pause durations', () => {
    const events = normaliseCursorEvents(
      [
        { t: 500, x: 100, y: 100, down: false, button: 0 },
        { t: 1500, x: 200, y: 200, down: true, button: 1 }, // inside pause
        { t: 3500, x: 300, y: 300, down: true, button: 1 }, // after 2s pause
      ],
      { width: 1000, height: 1000 },
      undefined,
      [{ start: 1000, end: 3000 }],
    );
    expect(events).toHaveLength(2);
    expect(events[0].t).toBeCloseTo(0.5, 4);
    expect(events[1].t).toBeCloseTo(1.5, 4);
    expect(events[1].down).toBe(true);
  });

  it('reports snap guide coordinates at the actual snapped edge', () => {
    const canvas = { width: 1920, height: 1080 };
    // Left edge of a 200px-wide layer (halfW=100) near canvas left (-960) => cx = -860
    const res = snapPosition(-857, 0, 100, 50, canvas, []);
    expect(res.x).toBe(-860);
    const xGuide = res.guides.find((g) => g.axis === 'x');
    expect(xGuide?.at).toBe(0); // canvas left edge, not center of layer (100)
  });
});
