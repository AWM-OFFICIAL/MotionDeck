/**
 * Multi-level parent transform resolution, cycle detection, and keyframe navigation.
 * Pure functions used by both the compositor and the editor store.
 */

import { resolveLayerTransform } from './animation';
import { findNestHost, nestedAppScreenWorld } from './frameNest';
import type { Layer, Scene, Size } from './types';

export interface WorldTransform {
  x: number;
  y: number;
  scale: number;
  rotation: number;
}

const IDENTITY_TRANSFORM: WorldTransform = { x: 0, y: 0, scale: 1, rotation: 0 };

/**
 * Walks the `attachToLayerId` chain from root down to `layer`'s immediate parent
 * and composes translation, scale, and rotation. Stops safely on missing parents
 * or circular links.
 */
export function resolveWorldParentTransform(
  layer: Layer,
  scene: Scene,
  sceneTime: number,
  canvas: Size,
): WorldTransform {
  if (!layer.attachToLayerId) return IDENTITY_TRANSFORM;

  const chain: Layer[] = [];
  const visited = new Set<string>([layer.id]);
  let cursorId: string | undefined = layer.attachToLayerId;

  while (cursorId) {
    if (visited.has(cursorId)) break;
    visited.add(cursorId);
    const parent = scene.layers.find((l) => l.id === cursorId);
    if (!parent || parent.type === 'audio') break;
    chain.push(parent);
    // A nested video parent already supplies its world coordinates via frameNest.
    if (parent.type === 'video' && findNestHost(scene, parent.id)) break;
    cursorId = parent.attachToLayerId;
  }

  if (chain.length === 0) return IDENTITY_TRANSFORM;

  // Compose from outermost ancestor down to the immediate parent.
  let worldX = 0;
  let worldY = 0;
  let worldScale = 1;
  let worldRot = 0;

  for (let i = chain.length - 1; i >= 0; i--) {
    const node = chain[i];
    if (node.type === 'video') {
      const host = findNestHost(scene, node.id);
      if (host) {
        const nest = nestedAppScreenWorld(host, node, sceneTime, canvas);
        worldX = nest.x;
        worldY = nest.y;
        worldScale = nest.scale;
        worldRot = nest.rotation;
        continue;
      }
    }

    const localTime = Math.max(0, sceneTime - node.start);
    const lt = resolveLayerTransform(node, localTime, {
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
    });

    const rad = (worldRot * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const rx = lt.x * cos - lt.y * sin;
    const ry = lt.x * sin + lt.y * cos;

    worldX += rx * worldScale;
    worldY += ry * worldScale;
    worldScale *= lt.scale;
    worldRot += lt.rotation;
  }

  return { x: worldX, y: worldY, scale: worldScale, rotation: worldRot };
}

/** Returns true if setting `childId.attachToLayerId = candidateParentId` would create a cycle. */
export function wouldCreateParentCycle(
  scene: Scene,
  childId: string,
  candidateParentId: string,
): boolean {
  if (childId === candidateParentId) return true;
  const visited = new Set<string>([childId]);
  let cursorId: string | undefined = candidateParentId;
  while (cursorId) {
    if (visited.has(cursorId)) return true;
    visited.add(cursorId);
    const node = scene.layers.find((l) => l.id === cursorId);
    if (!node) return false;
    cursorId = node.attachToLayerId;
  }
  return false;
}

/**
 * Finds the nearest previous or next keyframe timestamp (in scene seconds)
 * across `selectedIds`, or across all scene layers when none are selected.
 */
export function findAdjacentKeyframeTime(
  scene: Scene,
  selectedIds: string[],
  playhead: number,
  direction: 'prev' | 'next',
): number | null {
  const pool =
    selectedIds.length > 0
      ? scene.layers.filter((l) => selectedIds.includes(l.id))
      : scene.layers;

  const eps = 0.005;
  const times: number[] = [];
  for (const layer of pool) {
    for (const track of Object.values(layer.keyframes)) {
      if (!track) continue;
      for (const kf of track) {
        const sceneTime = layer.start + kf.time;
        if (sceneTime >= 0) times.push(sceneTime);
      }
    }
  }
  if (times.length === 0) return null;

  if (direction === 'prev') {
    let best: number | null = null;
    for (const t of times) {
      if (t < playhead - eps && (best === null || t > best)) best = t;
    }
    return best;
  }

  let best: number | null = null;
  for (const t of times) {
    if (t > playhead + eps && (best === null || t < best)) best = t;
  }
  return best;
}
