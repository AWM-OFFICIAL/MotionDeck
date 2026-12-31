/**
 * Scene compositor.
 *
 * One pure function draws a scene at a given time. Preview and export both call it,
 * which is what guarantees "what you see is what you export". The only difference
 * between the two is where the video frames come from (`FrameProvider`).
 */

import { clamp, ease, lerp } from '../core/easing';
import { isLayerActive, resolveLayerTransform } from '../core/animation';
import { evaluateCamera, sampleCursor, smoothCursorPath } from '../core/camera';
import { containRect, mediaSize } from '../core/mediaLayout';
import {
  frameScreenLocal,
  nestedVideoIds,
} from '../core/frameNest';
import { resolveWorldParentTransform } from '../core/hierarchy';
import type {
  AdjustmentLayer,
  BlendMode,
  BorderSpec,
  CalloutLayer,
  CursorEvent,
  FrameLayer,
  GlowSpec,
  ImageLayer,
  Layer,
  LayerEffects,
  MaskShape,
  MediaAsset,
  NullLayer,
  Project,
  Scene,
  ShapeLayer,
  Size,
  TextLayer,
  VideoLayer,
} from '../core/types';
import { drawBackground } from './background';
import { drawCursor, timeSinceClick, withAlpha } from './cursor';
import { cropAtTime } from '../core/cropTrack';
import { getFrame, roundRect } from './frames';
import { motionBlurConfig, motionPathSamples, peakVelocity, shouldMotionBlur } from './motionBlur';

type Ctx = CanvasRenderingContext2D;

export type FrameImage = CanvasImageSource & { width?: number; height?: number };

/** Supplies decoded frames for a layer at a specific source time. */
export interface FrameProvider {
  getFrame(layer: VideoLayer, sourceTime: number): FrameImage | null;
  getImage(assetId: string): FrameImage | null;
  getAsset(assetId: string): MediaAsset | undefined;
}

export interface RenderOptions {
  /** Draw selection handles and focus-point markers. Preview only. */
  overlays?: { selectedLayerId?: string | null; showSafeArea?: boolean };
  /** Disables time-varying idle motion for users who prefer reduced motion. */
  reducedMotion?: boolean;
}

/* ------------------------------------------------------------- cursor cache */

// Smoothing a 30-minute cursor log is expensive; cache per (asset, amount).
const smoothCache = new Map<string, CursorEvent[]>();

export function getSmoothedCursor(asset: MediaAsset | undefined, amount: number): CursorEvent[] {
  const events = asset?.recording?.cursor;
  if (!events || events.length === 0) return [];
  if (amount <= 0.001) return events;
  const key = `${asset.id}:${amount.toFixed(2)}`;
  const hit = smoothCache.get(key);
  if (hit) return hit;
  const result = smoothCursorPath(events, amount);
  if (smoothCache.size > 12) smoothCache.clear();
  smoothCache.set(key, result);
  return result;
}

export const clearCursorCache = () => smoothCache.clear();

/* ----------------------------------------------------- masks, blends, looks */

function blendModeToComposite(mode?: BlendMode): GlobalCompositeOperation {
  if (!mode || mode === 'normal') return 'source-over';
  return mode;
}

function buildFilterString(blur: number, effects?: LayerEffects): string {
  const parts: string[] = [];
  const totalBlur = blur + (effects?.blur ?? 0);
  if (totalBlur > 0.2) parts.push(`blur(${totalBlur.toFixed(1)}px)`);
  if (effects) {
    if (Math.abs(effects.brightness - 1) > 0.01) parts.push(`brightness(${effects.brightness.toFixed(2)})`);
    if (Math.abs(effects.contrast - 1) > 0.01) parts.push(`contrast(${effects.contrast.toFixed(2)})`);
    if (Math.abs(effects.saturation - 1) > 0.01) parts.push(`saturate(${effects.saturation.toFixed(2)})`);
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

function clipMaskPath(
  ctx: Ctx,
  mask: MaskShape | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  if (!mask || mask === 'none') {
    roundRect(ctx, x, y, w, h, radius);
    return;
  }
  const cx = x + w / 2;
  const cy = y + h / 2;
  if (mask === 'circle') {
    const r = Math.min(w, h) / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    return;
  }
  if (mask === 'pill') {
    roundRect(ctx, x, y, w, h, Math.min(w, h) / 2);
    return;
  }
  if (mask === 'arch') {
    const r = Math.min(w / 2, h);
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    return;
  }
  if (mask === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(cx, y);
    ctx.lineTo(x + w, cy);
    ctx.lineTo(cx, y + h);
    ctx.lineTo(x, cy);
    ctx.closePath();
    return;
  }
  roundRect(ctx, x, y, w, h, radius);
}

function drawVignette(ctx: Ctx, amount: number, x: number, y: number, w: number, h: number): void {
  if (amount <= 0.01) return;
  const cx = x + w / 2;
  const cy = y + h / 2;
  const inner = Math.min(w, h) * 0.25;
  const outer = Math.hypot(w, h) * 0.54;
  const grad = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `rgba(0,0,0,${clamp(amount * 0.85, 0, 0.88)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
}

/* ----------------------------------------------------------- dim mask cache */

let dimCanvas: HTMLCanvasElement | null = null;
function getDimCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: Ctx } | null {
  if (!dimCanvas) dimCanvas = document.createElement('canvas');
  if (dimCanvas.width !== width || dimCanvas.height !== height) {
    dimCanvas.width = width;
    dimCanvas.height = height;
  }
  const ctx = dimCanvas.getContext('2d');
  if (!ctx) return null;
  return { canvas: dimCanvas, ctx };
}

let adjCanvas: HTMLCanvasElement | null = null;
function getAdjustmentCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: Ctx } | null {
  if (!adjCanvas) adjCanvas = document.createElement('canvas');
  if (adjCanvas.width !== width || adjCanvas.height !== height) {
    adjCanvas.width = width;
    adjCanvas.height = height;
  }
  const ctx = adjCanvas.getContext('2d');
  if (!ctx) return null;
  return { canvas: adjCanvas, ctx };
}

/* --------------------------------------------------------------- scene draw */

export function renderScene(
  ctx: Ctx,
  project: Project,
  scene: Scene,
  sceneTime: number,
  provider: FrameProvider,
  options: RenderOptions = {},
): void {
  const canvas: Size = project.canvas;

  ctx.save();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground(ctx, scene.background, canvas);

  // Scene transition-in affects everything in the scene.
  const trans = scene.transitionIn;
  let sceneAlpha = 1;
  let sceneScale = 1;
  let sceneShiftX = 0;
  let sceneBlur = 0;
  if (trans.kind !== 'none' && sceneTime < trans.duration) {
    const p = ease('easeOut', clamp(sceneTime / Math.max(trans.duration, 1e-4), 0, 1));
    switch (trans.kind) {
      case 'fade':
        sceneAlpha = p;
        break;
      case 'slide':
        sceneShiftX = (1 - p) * canvas.width * 0.12;
        sceneAlpha = p;
        break;
      case 'zoom':
        sceneScale = lerp(1.08, 1, p);
        sceneAlpha = p;
        break;
      case 'blur':
        sceneBlur = (1 - p) * 20;
        sceneAlpha = p;
        break;
      case 'wipe':
        ctx.beginPath();
        ctx.rect(0, 0, canvas.width * p, canvas.height);
        ctx.clip();
        break;
    }
  }

  ctx.globalAlpha = sceneAlpha;
  if (sceneBlur > 0) ctx.filter = `blur(${sceneBlur}px)`;
  if (sceneScale !== 1 || sceneShiftX !== 0) {
    ctx.translate(canvas.width / 2 + sceneShiftX, canvas.height / 2);
    ctx.scale(sceneScale, sceneScale);
    ctx.translate(-canvas.width / 2, -canvas.height / 2);
  }

  // Audio layers have no visual representation. When any visual layer is soloed, draw only soloed layers.
  const hasSolo = scene.layers.some((l) => l.type !== 'audio' && l.solo);
  const visible = scene.layers.filter(
    (l) => l.type !== 'audio' && isLayerActive(l, sceneTime) && (!hasSolo || Boolean(l.solo)),
  );
  const nested = nestedVideoIds(scene, sceneTime);

  for (const layer of visible) {
    // Nested app screens are painted inside their host frame (pixel-perfect bezels).
    if (layer.type === 'video' && nested.has(layer.id)) continue;
    drawLayer(ctx, layer, sceneTime - layer.start, project, scene, provider, options, sceneTime);
  }

  ctx.filter = 'none';
  ctx.globalAlpha = 1;
  ctx.restore();
}

function drawLayer(
  ctx: Ctx,
  layer: Layer,
  localTime: number,
  project: Project,
  scene: Scene,
  provider: FrameProvider,
  options: RenderOptions,
  sceneTime: number,
): void {
  const canvas = project.canvas;

  // Adjustment layers snapshot the composited frame below and re-apply filters, blend, and mask.
  if (layer.type === 'adjustment') {
    const localTransform = resolveLayerTransform(
      options.reducedMotion ? { ...layer, motion: { ...layer.motion, idle: 'none' } } : layer,
      localTime,
      { canvasWidth: canvas.width, canvasHeight: canvas.height },
    );
    drawAdjustmentLayer(ctx, layer, localTransform.opacity, localTransform.blur, canvas);
    return;
  }

  // Null layers never render in export; in preview they draw a dashed rig controller.
  if (layer.type === 'null' && !options.overlays) return;

  // Walk the full attachToLayerId chain (supports multi-level Null / Frame / App Screen parenting).
  const parentWorld = resolveWorldParentTransform(layer, scene, sceneTime, canvas);
  const parentX = parentWorld.x;
  const parentY = parentWorld.y;
  const parentScale = parentWorld.scale;
  const parentRot = parentWorld.rotation;

  const paintOnce = (opacityMul: number, xOff: number, yOff: number, scaleMul: number, rotOff: number) => {
    const t = resolveLayerTransform(
      options.reducedMotion ? { ...layer, motion: { ...layer.motion, idle: 'none' } } : layer,
      localTime,
      { canvasWidth: canvas.width, canvasHeight: canvas.height },
    );
    if (t.opacity * opacityMul <= 0.001) return;

    const lx = t.x + xOff;
    const ly = t.y + yOff;
    let ox = lx;
    let oy = ly;
    if (parentRot) {
      const rad = (parentRot * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      ox = lx * cos - ly * sin;
      oy = lx * sin + ly * cos;
    }

    const cx = canvas.width / 2 + parentX + ox * parentScale;
    const cy = canvas.height / 2 + parentY + oy * parentScale;

    // Paint callout dim mask in an offscreen canvas so destination-out never
    // erases layers underneath and export resolution scaling is preserved.
    if (layer.type === 'callout' && layer.dim > 0) {
      const dim = getDimCanvas(canvas.width, canvas.height);
      if (dim) {
        const { width: w, height: h } = layer.size;
        const pulse = layer.pulse ? 1 + Math.sin(localTime * 3.4) * 0.035 : 1;
        const dCtx = dim.ctx;
        dCtx.save();
        dCtx.setTransform(1, 0, 0, 1, 0, 0);
        dCtx.clearRect(0, 0, canvas.width, canvas.height);
        dCtx.globalCompositeOperation = 'source-over';
        dCtx.fillStyle = `rgba(0,0,0,${clamp(layer.dim * t.opacity * opacityMul, 0, 1)})`;
        dCtx.fillRect(0, 0, canvas.width, canvas.height);

        dCtx.globalCompositeOperation = 'destination-out';
        dCtx.translate(cx, cy);
        const totalRot = parentRot + t.rotation + rotOff;
        if (totalRot) dCtx.rotate((totalRot * Math.PI) / 180);
        const holeScale = t.scale * parentScale * scaleMul * pulse;
        dCtx.scale(holeScale, holeScale);
        if (layer.callout === 'spotlight') {
          const r = Math.max(w, h) / 2;
          const grad = dCtx.createRadialGradient(0, 0, r * 0.45, 0, 0, r);
          grad.addColorStop(0, 'rgba(0,0,0,1)');
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          dCtx.fillStyle = grad;
          dCtx.beginPath();
          dCtx.arc(0, 0, r, 0, Math.PI * 2);
          dCtx.fill();
        } else {
          dCtx.fillStyle = '#000';
          roundRect(dCtx, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.14);
          dCtx.fill();
        }
        dCtx.restore();

        ctx.save();
        ctx.drawImage(dim.canvas, 0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    }

    ctx.save();
    ctx.globalAlpha = t.opacity * opacityMul;
    ctx.globalCompositeOperation = blendModeToComposite(layer.blendMode);
    const filter = buildFilterString(t.blur, layer.effects);
    if (filter !== 'none') ctx.filter = filter;

    ctx.translate(cx, cy);
    if (parentRot) ctx.rotate((parentRot * Math.PI) / 180);
    if (t.rotation + rotOff) ctx.rotate(((t.rotation + rotOff) * Math.PI) / 180);
    ctx.scale(t.scale * parentScale * scaleMul, t.scale * parentScale * scaleMul);

    if (Math.abs(t.tiltX) > 0.05 || Math.abs(t.tiltY) > 0.05) {
      const rx = (clamp(t.tiltX, -40, 40) * Math.PI) / 180;
      const ry = (clamp(t.tiltY, -40, 40) * Math.PI) / 180;
      ctx.transform(Math.cos(ry), -Math.sin(ry) * 0.18, Math.sin(rx) * 0.18, Math.cos(rx), 0, 0);
    }

    switch (layer.type) {
      case 'video':
        drawVideoLayer(ctx, layer, localTime, project, provider, t.cornerRadiusDelta, options);
        break;
      case 'image':
        drawImageLayer(ctx, layer, provider, t.cornerRadiusDelta);
        break;
      case 'text':
        drawTextLayer(ctx, layer, t.reveal);
        break;
      case 'shape':
        drawShapeLayer(ctx, layer);
        break;
      case 'callout':
        drawCalloutLayer(ctx, layer, localTime);
        break;
      case 'frame':
        drawFrameLayer(ctx, layer, localTime, project, scene, provider, options, sceneTime);
        break;
      case 'null':
        if (options.overlays) {
          drawNullOverlay(ctx, layer, options.overlays.selectedLayerId === layer.id);
        }
        break;
      default:
        break;
    }

    ctx.filter = 'none';
    ctx.restore();
  };

  // Optical motion blur along the transform path (skip text and Null guides).
  if (!options.reducedMotion && shouldMotionBlur(layer) && layer.type !== 'frame' && layer.type !== 'null') {
    const level = layer.motionBlur!;
    const cfg = motionBlurConfig(level)!;
    const samples = motionPathSamples(layer, localTime, canvas, level);
    const vel = peakVelocity(samples, cfg.shutter);
    if (vel > 8 && samples.length > 1) {
      const present = samples[samples.length - 1].transform;
      for (let i = 0; i < samples.length - 1; i++) {
        const s = samples[i];
        paintOnce(
          s.weight * 0.85,
          s.transform.x - present.x,
          s.transform.y - present.y,
          s.transform.scale / Math.max(present.scale, 1e-4),
          s.transform.rotation - present.rotation,
        );
      }
      paintOnce(samples[samples.length - 1].weight + 0.35, 0, 0, 1, 0);
      return;
    }
  }

  paintOnce(1, 0, 0, 1, 0);
}

/* --------------------------------------------------------------- video layer */

/** Where a video layer's footage lands on the canvas, before camera zoom. */
export function videoLayoutRect(
  layer: VideoLayer,
  asset: MediaAsset | undefined,
  canvas: Size,
  live?: { width?: number; height?: number; videoWidth?: number; videoHeight?: number },
  localTime = 0,
) {
  const src = mediaSize(live, asset);
  const crop = cropAtTime(layer, localTime);
  const srcW = src.width * crop.width;
  const srcH = src.height * crop.height;
  const aspect = srcW / Math.max(srcH, 1);

  const frame = getFrame(layer.frame.kind);
  // Leave breathing room so shadows and frames aren't clipped by the canvas edge.
  const margin = layer.frame.kind === 'none' ? 0.86 : 0.8;
  const maxW = canvas.width * margin;
  const maxH = canvas.height * margin;

  if (frame) {
    // Fit the *frame* inside the canvas, then derive the screen rect from it.
    let fw = maxW;
    let fh = fw / frame.outerAspect;
    if (fh > maxH) {
      fh = maxH;
      fw = fh * frame.outerAspect;
    }
    return { frameW: fw, frameH: fh, aspect, frame };
  }

  let w = maxW;
  let h = w / aspect;
  if (h > maxH) {
    h = maxH;
    w = h * aspect;
  }
  return { frameW: w, frameH: h, aspect, frame: null };
}

function drawVideoLayer(
  ctx: Ctx,
  layer: VideoLayer,
  localTime: number,
  project: Project,
  provider: FrameProvider,
  radiusDelta: number,
  options: RenderOptions = {},
  nestScreen?: { w: number; h: number; radius: number },
): void {
  const asset = provider.getAsset(layer.assetId);
  const canvas = project.canvas;
  const sourceTime = layer.trimStart + localTime * layer.playbackRate;
  const image = provider.getFrame(layer, sourceTime);

  let screenW: number;
  let screenH: number;
  let screenX: number;
  let screenY: number;
  let radius: number;
  let frame = getFrame(layer.frame.kind);

  if (nestScreen) {
    // Nested into a Phone Frame: fill the host screenRect exactly.
    screenW = nestScreen.w;
    screenH = nestScreen.h;
    screenX = -nestScreen.w / 2;
    screenY = -nestScreen.h / 2;
    radius = Math.max(0, nestScreen.radius + radiusDelta);
    frame = null;
  } else {
    const layout = videoLayoutRect(
      layer,
      asset,
      canvas,
      image as { width?: number; height?: number; videoWidth?: number; videoHeight?: number } | undefined,
      localTime,
    );
    frame = layout.frame;
    screenW = frame ? layout.frameW * frame.screenRect.width : layout.frameW;
    screenH = frame ? layout.frameH * frame.screenRect.height : layout.frameH;
    screenX = frame
      ? -layout.frameW / 2 + layout.frameW * frame.screenRect.x
      : -layout.frameW / 2;
    screenY = frame
      ? -layout.frameH / 2 + layout.frameH * frame.screenRect.y
      : -layout.frameH / 2;
    radius = frame
      ? layout.frameW * frame.screenRadius
      : Math.max(0, layer.cornerRadius + radiusDelta);

    if (frame) frameChrome(ctx, frame, layout.frameW, layout.frameH, layer.frame.url);
  }

  // Dynamic / image background sits behind the footage but inside the layer transform.
  if (layer.background.type === 'dynamic' && image) {
    ctx.save();
    ctx.filter = `blur(${layer.background.blur}px) brightness(${layer.background.brightness})`;
    const bw = canvas.width * layer.background.scale;
    const bh = canvas.height * layer.background.scale;
    ctx.drawImage(image as CanvasImageSource, -bw / 2, -bh / 2, bw, bh);
    ctx.restore();
  } else if (layer.background.type !== 'transparent' && !nestScreen) {
    ctx.save();
    ctx.translate(-canvas.width / 2, -canvas.height / 2);
    drawBackground(ctx, layer.background, canvas);
    ctx.restore();
  }

  // Glow and shadow are painted behind the clipped footage so outer blur is never cropped.
  paintGlow(ctx, layer.glow, screenX, screenY, screenW, screenH, radius, layer.mask);
  if (layer.shadow.enabled && layer.shadow.opacity > 0) {
    ctx.save();
    ctx.shadowColor = withAlpha(layer.shadow.color, layer.shadow.opacity);
    ctx.shadowBlur = layer.shadow.blur;
    ctx.shadowOffsetY = layer.shadow.y;
    ctx.fillStyle = 'rgba(0,0,0,1)';
    const s = layer.shadow.spread;
    clipMaskPath(ctx, layer.mask, screenX - s, screenY - s, screenW + s * 2, screenH + s * 2, radius + s);
    ctx.fill();
    ctx.restore();
  }

  // Camera
  const cursorEvents = getSmoothedCursor(asset, layer.cursor.smoothing);
  const cropRect = cropAtTime(layer, localTime);
  const cam = evaluateCamera(layer.camera, {
    time: localTime,
    sourceTime,
    cursor: cursorEvents,
    source: { width: asset?.width ?? 1920, height: asset?.height ?? 1080 },
    crop: cropRect,
  });

  let fitted = { x: 0, y: 0, w: screenW, h: screenH };

  ctx.save();
  clipMaskPath(ctx, layer.mask, screenX, screenY, screenW, screenH, radius);
  ctx.clip();

  if (image) {
    const src = mediaSize(
      image as { width?: number; height?: number; videoWidth?: number; videoHeight?: number },
      asset,
    );
    const iw = src.width;
    const ih = src.height;
    const cropX = cropRect.x * iw;
    const cropY = cropRect.y * ih;
    const cropW = cropRect.width * iw;
    const cropH = cropRect.height * ih;

    const viewW = cropW / cam.zoom;
    const viewH = cropH / cam.zoom;
    const sx = clamp(cropX + cam.x * cropW - viewW / 2, 0, Math.max(0, iw - viewW));
    const sy = clamp(cropY + cam.y * cropH - viewH / 2, 0, Math.max(0, ih - viewH));

    // Optical camera motion blur: samples along zoom/pan shutter path.
    const blurLevel = layer.motionBlur;
    const camCfg = motionBlurConfig(blurLevel);
    if (camCfg && !options.reducedMotion && (cam.zoom > 1.01 || blurLevel === 'high')) {
      const shutter = camCfg.shutter;
      const n = camCfg.samples;
      for (let i = 0; i < n; i++) {
        const f = i / n;
        const pastLocal = Math.max(0, localTime - shutter * (1 - f));
        const past = evaluateCamera(layer.camera, {
          time: pastLocal,
          sourceTime: Math.max(0, layer.trimStart + pastLocal * layer.playbackRate),
          cursor: cursorEvents,
          source: { width: asset?.width ?? 1920, height: asset?.height ?? 1080 },
          crop: cropRect,
        });
        const z = past.zoom;
        const gViewW = cropW / z;
        const gViewH = cropH / z;
        const gsx = clamp(cropX + past.x * cropW - gViewW / 2, 0, Math.max(0, iw - gViewW));
        const gsy = clamp(cropY + past.y * cropH - gViewH / 2, 0, Math.max(0, ih - gViewH));
        const gFitted = containRect(gViewW, gViewH, screenW, screenH);
        ctx.save();
        ctx.globalAlpha = (0.08 + 0.14 * f) / n;
        ctx.drawImage(
          image as CanvasImageSource,
          gsx,
          gsy,
          gViewW,
          gViewH,
          screenX + gFitted.x,
          screenY + gFitted.y,
          gFitted.w,
          gFitted.h,
        );
        ctx.restore();
      }
    }

    fitted = containRect(viewW, viewH, screenW, screenH);
    if (fitted.w < screenW - 1 || fitted.h < screenH - 1) {
      ctx.fillStyle = '#0c0f14';
      ctx.fillRect(screenX, screenY, screenW, screenH);
    }
    ctx.drawImage(
      image as CanvasImageSource,
      sx,
      sy,
      viewW,
      viewH,
      screenX + fitted.x,
      screenY + fitted.y,
      fitted.w,
      fitted.h,
    );
  } else {
    ctx.fillStyle = '#101317';
    ctx.fillRect(screenX, screenY, screenW, screenH);
  }

  if (layer.cursor.style !== 'hidden' && cursorEvents.length > 0) {
    const sample = sampleCursor(cursorEvents, sourceTime);
    if (sample) {
      const relX = (sample.x - cropRect.x) / Math.max(cropRect.width, 1e-4);
      const relY = (sample.y - cropRect.y) / Math.max(cropRect.height, 1e-4);
      const half = 1 / (2 * cam.zoom);
      const viewLeft = cam.x - half;
      const viewTop = cam.y - half;
      const px = screenX + fitted.x + ((relX - viewLeft) / (2 * half)) * fitted.w;
      const py = screenY + fitted.y + ((relY - viewTop) / (2 * half)) * fitted.h;

      if (
        px >= screenX - 60 &&
        px <= screenX + screenW + 60 &&
        py >= screenY - 60 &&
        py <= screenY + screenH + 60
      ) {
        drawCursor(ctx, layer.cursor, {
          x: px,
          y: py,
          sinceClick: timeSinceClick(cursorEvents, sourceTime),
          displayScale: (fitted.w / Math.max(asset?.width ?? 1920, 1)) * cam.zoom,
        });
      }
    }
  }

  if (options.overlays && layer.appScreen?.showSafeArea) {
    ctx.save();
    ctx.strokeStyle = 'rgba(34,211,238,0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 5]);
    const top = screenH * 0.06;
    const bottom = screenH * 0.08;
    ctx.strokeRect(screenX + 2, screenY + top, screenW - 4, screenH - top - bottom);
    ctx.fillStyle = 'rgba(34,211,238,0.08)';
    ctx.fillRect(screenX, screenY, screenW, top);
    ctx.fillRect(screenX, screenY + screenH - bottom, screenW, bottom);
    ctx.restore();
  }

  if (layer.effects?.vignette) {
    drawVignette(ctx, layer.effects.vignette, screenX, screenY, screenW, screenH);
  }

  ctx.restore();

  // Paint border outside clip so stroke thickness isn't halved by the clip rect.
  paintBorder(ctx, layer.border, screenX, screenY, screenW, screenH, radius, layer.mask);
}

function paintGlow(
  ctx: Ctx,
  glow: GlowSpec | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  mask?: MaskShape,
) {
  if (!glow?.enabled || glow.opacity <= 0) return;
  ctx.save();
  ctx.shadowColor = withAlpha(glow.color, glow.opacity * glow.intensity);
  ctx.shadowBlur = glow.blur;
  ctx.fillStyle = withAlpha(glow.color, 0.001);
  const s = glow.spread;
  clipMaskPath(ctx, mask, x - s, y - s, w + s * 2, h + s * 2, radius + s);
  ctx.fill();
  ctx.restore();
}

function paintBorder(
  ctx: Ctx,
  border: BorderSpec | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  mask?: MaskShape,
) {
  if (!border?.enabled || border.opacity <= 0 || border.thickness <= 0) return;
  ctx.save();
  ctx.strokeStyle = withAlpha(border.color, border.opacity);
  ctx.lineWidth = border.thickness;
  if (border.style === 'soft') ctx.shadowBlur = border.thickness * 1.8;
  if (border.style === 'soft') ctx.shadowColor = withAlpha(border.color, border.opacity * 0.6);
  clipMaskPath(ctx, mask, x, y, w, h, radius);
  ctx.stroke();
  ctx.restore();
}

function drawFrameLayer(
  ctx: Ctx,
  layer: FrameLayer,
  localTime: number,
  project: Project,
  scene: Scene,
  provider: FrameProvider,
  options: RenderOptions,
  sceneTime: number,
): void {
  const def = getFrame(layer.frame.kind);
  if (!def) return;
  const w = layer.size.width;
  const h = layer.size.height;
  const radius = w * def.screenRadius;

  // Optical blur on the frame chrome when moving.
  if (!options.reducedMotion && shouldMotionBlur(layer)) {
    const cfg = motionBlurConfig(layer.motionBlur!);
    if (cfg) {
      const samples = motionPathSamples(layer, localTime, project.canvas, layer.motionBlur!);
      if (peakVelocity(samples, cfg.shutter) > 8) {
        const present = samples[samples.length - 1].transform;
        for (let i = 0; i < samples.length - 1; i++) {
          const s = samples[i];
          ctx.save();
          ctx.globalAlpha = s.weight * 0.7;
          ctx.translate(s.transform.x - present.x, s.transform.y - present.y);
          paintFrameChrome(ctx, layer, w, h, radius);
          ctx.restore();
        }
      }
    }
  }

  paintFrameChrome(ctx, layer, w, h, radius);

  // Nest linked app screen into the screenRect (pixel-perfect).
  if (layer.nestAppScreen !== false && layer.linkedLayerId) {
    const video = scene.layers.find((l) => l.id === layer.linkedLayerId);
    if (video?.type === 'video' && isLayerActive(video, sceneTime)) {
      const screen = frameScreenLocal(layer);
      const videoLocal = Math.max(0, sceneTime - video.start);
      const vt = resolveLayerTransform(
        options.reducedMotion ? { ...video, motion: { ...video.motion, idle: 'none' } } : video,
        videoLocal,
        { canvasWidth: project.canvas.width, canvasHeight: project.canvas.height },
      );
      ctx.save();
      // Local nest offsets from the video's own animation (independent of frame).
      ctx.translate(screen.x + screen.w / 2 + vt.x, screen.y + screen.h / 2 + vt.y);
      if (vt.rotation) ctx.rotate((vt.rotation * Math.PI) / 180);
      ctx.scale(vt.scale, vt.scale);
      ctx.globalAlpha *= vt.opacity;
      drawVideoLayer(ctx, video, videoLocal, project, provider, vt.cornerRadiusDelta, options, {
        w: screen.w,
        h: screen.h,
        radius: screen.radius,
      });
      ctx.restore();
    }
  }
}

function paintFrameChrome(ctx: Ctx, layer: FrameLayer, w: number, h: number, radius: number) {
  paintGlow(ctx, layer.glow, -w / 2, -h / 2, w, h, radius);
  if (layer.shadow.enabled && layer.shadow.opacity > 0) {
    ctx.save();
    ctx.shadowColor = withAlpha(layer.shadow.color, layer.shadow.opacity);
    ctx.shadowBlur = layer.shadow.blur;
    ctx.shadowOffsetY = layer.shadow.y;
    ctx.fillStyle = 'rgba(0,0,0,1)';
    const s = layer.shadow.spread;
    roundRect(ctx, -w / 2 - s, -h / 2 - s, w + s * 2, h + s * 2, w * 0.12 + s);
    ctx.fill();
    ctx.restore();
  }
  frameChrome(ctx, getFrame(layer.frame.kind)!, w, h, layer.frame.url);
  paintBorder(ctx, layer.border, -w / 2, -h / 2, w, h, w * 0.12);
}

function frameChrome(
  ctx: Ctx,
  frame: NonNullable<ReturnType<typeof getFrame>>,
  w: number,
  h: number,
  url?: string,
): void {
  ctx.save();
  ctx.translate(-w / 2, -h / 2);
  frame.draw(ctx, w, h, { url });
  ctx.restore();
}

/* --------------------------------------------------------------- image layer */

function drawImageLayer(ctx: Ctx, layer: ImageLayer, provider: FrameProvider, radiusDelta: number) {
  const image = provider.getImage(layer.assetId);
  const asset = provider.getAsset(layer.assetId);
  if (!image) return;

  const w = asset?.width ?? (image.width as number) ?? 600;
  const h = asset?.height ?? (image.height as number) ?? 400;
  const radius = Math.max(0, layer.cornerRadius + radiusDelta);

  paintGlow(ctx, layer.glow, -w / 2, -h / 2, w, h, radius, layer.mask);
  if (layer.shadow.enabled) {
    ctx.save();
    ctx.shadowColor = withAlpha(layer.shadow.color, layer.shadow.opacity);
    ctx.shadowBlur = layer.shadow.blur;
    ctx.shadowOffsetY = layer.shadow.y;
    ctx.fillStyle = '#000';
    clipMaskPath(ctx, layer.mask, -w / 2, -h / 2, w, h, radius);
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  clipMaskPath(ctx, layer.mask, -w / 2, -h / 2, w, h, radius);
  ctx.clip();
  ctx.drawImage(image as CanvasImageSource, -w / 2, -h / 2, w, h);
  if (layer.effects?.vignette) {
    drawVignette(ctx, layer.effects.vignette, -w / 2, -h / 2, w, h);
  }
  ctx.restore();
  paintBorder(ctx, layer.border, -w / 2, -h / 2, w, h, radius, layer.mask);
}

/* ---------------------------------------------------------------- text layer */

export function wrapText(ctx: Ctx, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split('\n')) {
    if (paragraph === '') {
      lines.push('');
      continue;
    }
    let current = '';
    for (const word of paragraph.split(' ')) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width > maxWidth && current) {
        lines.push(current);
        current = word;
      } else {
        current = candidate;
      }
    }
    if (current) lines.push(current);
  }
  return lines;
}

function drawTextLayer(ctx: Ctx, layer: TextLayer, reveal: number) {
  ctx.font = `${layer.fontWeight} ${layer.fontSize}px "${layer.fontFamily}", Inter, system-ui, sans-serif`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = layer.align;
  ctx.letterSpacing = `${layer.letterSpacing}px`;

  let content = layer.text;
  if (layer.animation === 'typewriter') {
    content = layer.text.slice(0, Math.ceil(layer.text.length * reveal));
  } else if (layer.animation === 'wordReveal') {
    const words = layer.text.split(' ');
    content = words.slice(0, Math.ceil(words.length * reveal)).join(' ');
  }

  const lines = wrapText(ctx, content, layer.maxWidth);
  const lineH = layer.fontSize * layer.lineHeight;
  const totalH = lines.length * lineH;
  const startY = -totalH / 2 + lineH / 2;
  const anchorX = layer.align === 'left' ? -layer.maxWidth / 2 : layer.align === 'right' ? layer.maxWidth / 2 : 0;

  if (layer.background) {
    const widest = Math.max(1, ...lines.map((l) => ctx.measureText(l).width));
    const pad = layer.background.padding;
    ctx.fillStyle = layer.background.color;
    roundRect(
      ctx,
      anchorX - (layer.align === 'left' ? 0 : layer.align === 'right' ? widest : widest / 2) - pad,
      -totalH / 2 - pad,
      widest + pad * 2,
      totalH + pad * 2,
      layer.background.radius,
    );
    ctx.fill();
  }

  ctx.fillStyle = layer.color;
  lines.forEach((line, i) => ctx.fillText(line, anchorX, startY + i * lineH));
  ctx.letterSpacing = '0px';
}

/* --------------------------------------------------------------- shape layer */

function drawShapeLayer(ctx: Ctx, layer: ShapeLayer) {
  const { width: w, height: h } = layer.size;
  ctx.fillStyle = layer.fill;
  ctx.strokeStyle = layer.stroke;
  ctx.lineWidth = layer.strokeWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  switch (layer.shape) {
    case 'rect':
      roundRect(ctx, -w / 2, -h / 2, w, h, layer.cornerRadius);
      if (layer.fill !== 'transparent') ctx.fill();
      if (layer.strokeWidth > 0) ctx.stroke();
      break;
    case 'ellipse':
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      if (layer.fill !== 'transparent') ctx.fill();
      if (layer.strokeWidth > 0) ctx.stroke();
      break;
    case 'triangle':
      ctx.beginPath();
      ctx.moveTo(0, -h / 2);
      ctx.lineTo(w / 2, h / 2);
      ctx.lineTo(-w / 2, h / 2);
      ctx.closePath();
      if (layer.fill !== 'transparent') ctx.fill();
      if (layer.strokeWidth > 0) ctx.stroke();
      break;
    case 'line': {
      const end = layer.endPoint ?? { x: w, y: 0 };
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(end.x, end.y);
      ctx.stroke();
      break;
    }
    case 'arrow': {
      const end = layer.endPoint ?? { x: w, y: 0 };
      ctx.beginPath();
      ctx.moveTo(0, 0);
      // Gentle arc reads better than a straight line for pointing at UI.
      ctx.quadraticCurveTo(end.x * 0.35, end.y * 0.9, end.x, end.y);
      ctx.stroke();
      const angle = Math.atan2(end.y - end.y * 0.9, end.x - end.x * 0.35);
      const head = Math.max(18, layer.strokeWidth * 3.2);
      ctx.beginPath();
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(end.x - head * Math.cos(angle - 0.42), end.y - head * Math.sin(angle - 0.42));
      ctx.lineTo(end.x - head * Math.cos(angle + 0.42), end.y - head * Math.sin(angle + 0.42));
      ctx.closePath();
      ctx.fillStyle = layer.stroke;
      ctx.fill();
      break;
    }
  }
}

/* ------------------------------------------------------------- callout layer */

function drawCalloutLayer(ctx: Ctx, layer: CalloutLayer, localTime: number) {
  const { width: w, height: h } = layer.size;
  const skipOuterPulse = layer.callout === 'clickRipple' || layer.callout === 'cursorClick';
  const pulse = !skipOuterPulse && layer.pulse ? 1 + Math.sin(localTime * 3.4) * 0.035 : 1;

  ctx.save();
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = layer.color;
  ctx.lineWidth = layer.strokeWidth;

  switch (layer.callout) {
    case 'clickRipple': {
      const rBase = Math.min(w, h) / 2;
      const p =
        layer.pulse && layer.duration > 1.05
          ? (localTime % 1.1) / 1.1
          : clamp(localTime / Math.max(Math.min(layer.duration, 0.95), 0.2), 0, 1);
      const e = 1 - Math.pow(1 - p, 3);

      // Soft press dot at centre that fades out rapidly.
      if (p < 0.45) {
        const dotP = p / 0.45;
        ctx.fillStyle = withAlpha(layer.color, (1 - dotP) * 0.55);
        ctx.beginPath();
        ctx.arc(0, 0, rBase * (0.28 - dotP * 0.12), 0, Math.PI * 2);
        ctx.fill();
      }

      // Two staggered expanding rings.
      for (const delay of [0, 0.2]) {
        const rp = clamp((p - delay) / (1 - delay), 0, 1);
        if (rp <= 0) continue;
        const re = 1 - Math.pow(1 - rp, 3);
        ctx.beginPath();
        ctx.arc(0, 0, rBase * (0.2 + re * 0.8), 0, Math.PI * 2);
        ctx.strokeStyle = withAlpha(layer.color, (1 - re) * 0.9);
        ctx.lineWidth = Math.max(1.5, layer.strokeWidth * (1 - re * 0.55));
        ctx.stroke();
      }

      // Six subtle radiating micro-sparks.
      const sparks = 6;
      ctx.strokeStyle = withAlpha(layer.color, (1 - e) * 0.85);
      ctx.lineWidth = Math.max(1.5, layer.strokeWidth * 0.7 * (1 - e * 0.5));
      ctx.lineCap = 'round';
      for (let i = 0; i < sparks; i++) {
        const angle = (i / sparks) * Math.PI * 2;
        const inner = rBase * (0.24 + e * 0.52);
        const outer = rBase * (0.42 + e * 0.68);
        ctx.beginPath();
        ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
        ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
        ctx.stroke();
      }
      break;
    }
    case 'cursorClick': {
      const rBase = Math.min(w, h) / 2;
      const clickAt = Math.min(0.45, layer.duration * 0.32);
      const arriveP = ease('easeOut', clamp(localTime / Math.max(clickAt, 0.05), 0, 1));
      const cx = lerp(w * 0.48, 0, arriveP);
      const cy = lerp(h * 0.48, 0, arriveP);
      const afterClick = localTime - clickAt;

      // Impact ripple rings + 8 micro-sparks.
      if (afterClick >= 0) {
        const ip = clamp(afterClick / 0.68, 0, 1);
        const ie = 1 - Math.pow(1 - ip, 3);
        for (const delay of [0, 0.18]) {
          const rp = clamp((ip - delay) / (1 - delay), 0, 1);
          if (rp <= 0) continue;
          const re = 1 - Math.pow(1 - rp, 3);
          ctx.beginPath();
          ctx.arc(0, 0, rBase * (0.18 + re * 0.85), 0, Math.PI * 2);
          ctx.strokeStyle = withAlpha(layer.color, (1 - re) * 0.9);
          ctx.lineWidth = Math.max(1.5, layer.strokeWidth * (1 - re * 0.5));
          ctx.stroke();
        }
        const rays = 8;
        ctx.strokeStyle = withAlpha(layer.color, (1 - ie) * 0.9);
        ctx.lineWidth = Math.max(1.5, layer.strokeWidth * 0.65 * (1 - ie * 0.4));
        ctx.lineCap = 'round';
        for (let i = 0; i < rays; i++) {
          const angle = (i / rays) * Math.PI * 2;
          const inner = rBase * (0.2 + ie * 0.55);
          const outer = rBase * (0.36 + ie * 0.72);
          ctx.beginPath();
          ctx.moveTo(Math.cos(angle) * inner, Math.sin(angle) * inner);
          ctx.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
          ctx.stroke();
        }
      }

      // Crisp animated cursor arrow gliding in and bouncing on click.
      const pressScale =
        afterClick >= 0 && afterClick < 0.2
          ? afterClick < 0.07
            ? lerp(1, 0.82, afterClick / 0.07)
            : lerp(0.82, 1, (afterClick - 0.07) / 0.13)
          : 1;
      const curSize = Math.max(24, rBase * 0.72);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(pressScale, pressScale);
      ctx.shadowColor = 'rgba(0,0,0,0.45)';
      ctx.shadowBlur = curSize * 0.28;
      ctx.shadowOffsetY = curSize * 0.08;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, curSize * 0.76);
      ctx.lineTo(curSize * 0.2, curSize * 0.58);
      ctx.lineTo(curSize * 0.33, curSize * 0.9);
      ctx.lineTo(curSize * 0.47, curSize * 0.84);
      ctx.lineTo(curSize * 0.34, curSize * 0.53);
      ctx.lineTo(curSize * 0.57, curSize * 0.52);
      ctx.closePath();
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = Math.max(1.5, curSize * 0.055);
      ctx.strokeStyle = 'rgba(0,0,0,0.75)';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();

      // Optional floating badge pill pops in right after impact.
      if (layer.label && afterClick >= 0) {
        const bp = ease('easeOut', clamp(afterClick / 0.25, 0, 1));
        ctx.save();
        ctx.globalAlpha *= bp;
        ctx.translate(0, -h * 0.38 - (1 - bp) * 8);
        ctx.font = `600 ${Math.max(18, Math.round(rBase * 0.32))}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const textW = ctx.measureText(layer.label).width;
        const padX = 18;
        const boxH = Math.max(32, Math.round(rBase * 0.52));
        ctx.fillStyle = layer.color;
        roundRect(ctx, -(textW + padX * 2) / 2, -boxH / 2, textW + padX * 2, boxH, boxH / 2);
        ctx.fill();
        ctx.fillStyle = '#04262C';
        ctx.fillText(layer.label, 0, 1);
        ctx.restore();
      }
      break;
    }
    case 'circle':
      ctx.beginPath();
      ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'roundedRect':
    case 'highlight':
    case 'spotlight':
      roundRect(ctx, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.14);
      if (layer.callout === 'highlight') {
        ctx.fillStyle = withAlpha(layer.color, 0.16);
        ctx.fill();
      }
      if (layer.callout !== 'spotlight') ctx.stroke();
      break;
    case 'number': {
      const r = Math.min(w, h) / 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = layer.color;
      ctx.fill();
      ctx.fillStyle = '#0B0F14';
      ctx.font = `700 ${r * 1.1}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(layer.label || '1', 0, r * 0.04);
      break;
    }
    case 'label': {
      ctx.font = `600 ${Math.max(20, h * 0.42)}px Inter, system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const textW = ctx.measureText(layer.label || 'Label').width;
      const pad = h * 0.36;
      const boxW = textW + pad * 2;
      ctx.fillStyle = layer.color;
      roundRect(ctx, -boxW / 2, -h / 2, boxW, h, h / 2);
      ctx.fill();
      ctx.fillStyle = '#0B0F14';
      ctx.fillText(layer.label || 'Label', 0, 1);
      break;
    }
  }

  if (layer.label && (layer.callout === 'circle' || layer.callout === 'roundedRect' || layer.callout === 'highlight')) {
    ctx.font = `600 ${Math.max(22, h * 0.26)}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const textW = ctx.measureText(layer.label).width;
    const padX = 22;
    const boxH = Math.max(40, h * 0.34);
    ctx.fillStyle = layer.color;
    roundRect(ctx, -(textW + padX * 2) / 2, -h / 2 - boxH - 14, textW + padX * 2, boxH, boxH / 2);
    ctx.fill();
    ctx.fillStyle = '#0B0F14';
    ctx.fillText(layer.label, 0, -h / 2 - boxH / 2 - 13);
  }

  ctx.restore();
}

/* ----------------------------------------------------- null & adjustment */

/** Preview-only control guide for Null Object rigs; omitted when exporting. */
function drawNullOverlay(ctx: Ctx, layer: NullLayer, selected: boolean): void {
  const { width: w, height: h } = layer.size;
  const hw = w / 2;
  const hh = h / 2;
  const color = layer.labelColor ?? '#F59E0B';

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = selected ? 3 : 2;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(-hw, -hh, w, h);
  ctx.setLineDash([]);

  // Corner brackets for quick visual recognition on crowded compositions.
  const tick = Math.min(20, w * 0.16, h * 0.16);
  ctx.lineWidth = selected ? 4 : 3;
  ctx.beginPath();
  ctx.moveTo(-hw, -hh + tick); ctx.lineTo(-hw, -hh); ctx.lineTo(-hw + tick, -hh);
  ctx.moveTo(hw - tick, -hh); ctx.lineTo(hw, -hh); ctx.lineTo(hw, -hh + tick);
  ctx.moveTo(-hw, hh - tick); ctx.lineTo(-hw, hh); ctx.lineTo(-hw + tick, hh);
  ctx.moveTo(hw - tick, hh); ctx.lineTo(hw, hh); ctx.lineTo(hw, hh - tick);
  ctx.stroke();

  // Center anchor crosshair.
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-14, 0); ctx.lineTo(14, 0);
  ctx.moveTo(0, -14); ctx.lineTo(0, 14);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

/** Snapshots the composited frame below and re-draws it through effects, blend, and mask. */
function drawAdjustmentLayer(
  ctx: Ctx,
  layer: AdjustmentLayer,
  opacity: number,
  blur: number,
  canvas: Size,
): void {
  const scratch = getAdjustmentCanvas(canvas.width, canvas.height);
  if (!scratch) return;

  scratch.ctx.save();
  scratch.ctx.setTransform(1, 0, 0, 1, 0, 0);
  scratch.ctx.clearRect(0, 0, canvas.width, canvas.height);
  scratch.ctx.drawImage(ctx.canvas, 0, 0, canvas.width, canvas.height);
  scratch.ctx.restore();

  ctx.save();
  if (layer.mask && layer.mask !== 'none') {
    clipMaskPath(ctx, layer.mask, 0, 0, canvas.width, canvas.height, 0);
    ctx.clip();
  }
  ctx.globalAlpha = clamp(opacity, 0, 1);
  ctx.globalCompositeOperation = blendModeToComposite(layer.blendMode);
  const filter = buildFilterString(blur, layer.effects);
  if (filter !== 'none') ctx.filter = filter;
  ctx.drawImage(scratch.canvas, 0, 0, canvas.width, canvas.height);
  ctx.filter = 'none';
  if (layer.effects && layer.effects.vignette > 0.01) {
    drawVignette(ctx, layer.effects.vignette, 0, 0, canvas.width, canvas.height);
  }
  ctx.restore();
}
