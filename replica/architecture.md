# Architecture: Clean-Room After Effects Core in MotionDeck

## Design goals

Map the core After Effects 2D/2.5D compositing loop cleanly onto MotionDeck's existing single-document, single-compositor architecture without introducing a parallel render path or breaking beginner Quick Mode.

## Layer mapping

| Concept | MotionDeck module | Responsibility |
| --- | --- | --- |
| Document model | `src/core/types.ts` | `Project`, `Scene` (with `workAreaStart`/`workAreaEnd`), `BaseLayer` (with `solo`/`labelColor`), `NullLayer`, `AdjustmentLayer`. |
| Defaults & factories | `src/core/defaults.ts` | `LAYER_LABEL_COLORS`, `createNullLayer`, `createAdjustmentLayer`, `defaultEffects`. |
| Hierarchy & keyframe nav | `src/core/hierarchy.ts` | Pure, cycle-safe `resolveWorldParentTransform`, `wouldCreateParentCycle`, `findAdjacentKeyframeTime`. |
| Compositor | `src/render/compositor.ts` | Single `renderScene` function handling solo filtering, multi-level parenting, preview-only Null rig overlay, and scratch-canvas Adjustment Layer compositing. |
| Playback clock | `src/editor/usePlayback.ts` | `requestAnimationFrame` clock honoring `solo` for audio-bearing layers and clamping playback loops to `[workAreaStart, workAreaEnd]`. |
| State & undo/redo | `src/state/editorStore.ts` | Zustand + Immer patch history with `setWorkArea`, `clearWorkArea`, `toggleLayerSolo`, `cycleLayerLabelColor`, and `jumpToKeyframe`. |
| Graph Curve Editor | `src/editor/GraphCurveEditor.tsx` | Interactive SVG easing and velocity curve visualizer over `src/core/easing.ts` with one-click preset application and keyframe jump chips. |
| Timeline UI | `src/editor/Timeline.tsx` | Lane label color swatches, Solo (`S`) toggle, tinted clip bars, draggable Work Area ruler bar, `B`/`N` and `J`/`K` toolbar controls. |
| Inspector & pick-whip | `src/editor/Inspector.tsx` | Generalized Parent & Link selector (cycle-filtered), Null Object panel, Adjustment Layer effects/mask/blend panel, embedded Graph Curve Editor. |
| Export pipeline | `src/export/exporter.ts` | Calls `renderScene` without `overlays` so Null Object guides never appear in rendered MP4/WebM/GIF/PNG/JPG outputs. |

## Invariants

1. Preview and export always execute `renderScene`. Adjustment layers and multi-level parenting behave identically in both paths.
2. `resolveWorldParentTransform` tracks a `visited` set and `wouldCreateParentCycle` blocks circular links in the UI.
3. Null layers draw only when `options.overlays` is truthy.
4. Adjustment layers reuse a single cached offscreen canvas per resolution to avoid per-frame DOM allocation.
5. `Project` remains plain JSON serializable with no runtime handles or binary blobs inside the document.
