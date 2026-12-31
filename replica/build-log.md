# Build log: After Effects core clone in MotionDeck

| Date | Surface / module | Status | Notes |
| --- | --- | --- | --- |
| 2026-12-31 | `replica/recon.md`, `replica/features.csv`, `replica/architecture.md` | done | Clean-room scope covering 2D/2.5D compositing; 6 proprietary/3D/ML items explicitly skipped. |
| 2026-12-31 | `src/core/types.ts`, `src/core/defaults.ts`, `src/core/hierarchy.ts` | done | Added `NullLayer`, `AdjustmentLayer`, `solo`, `labelColor`, `workAreaStart`/`workAreaEnd`, multi-level `resolveWorldParentTransform`, cycle guard, and `findAdjacentKeyframeTime`. |
| 2026-12-31 | `src/render/compositor.ts`, `src/editor/usePlayback.ts`, `src/state/editorStore.ts` | done | Solo filtering, preview-only Null rig overlay, cached scratch-canvas Adjustment Layer compositing, Work Area loop clamping, store actions. |
| 2026-12-31 | `src/editor/GraphCurveEditor.tsx` | done | Interactive SVG easing and velocity curve visualizer with one-click preset updates and keyframe jump chips. |
| 2026-12-31 | `src/editor/Timeline.tsx` | done | Lane label color swatches, Solo (`S`) switch, tinted clip borders, Work Area ruler bar with `B`/`N`/Reset, `Prev KF`/`Next KF` buttons. |
| 2026-12-31 | `src/editor/Inspector.tsx`, `src/editor/Sidebar.tsx`, `src/editor/CanvasStage.tsx` | done | Cycle-safe Parent & Link selector, Null Object and Adjustment Layer inspectors, embedded Graph Curve Editor, Compositing elements section, Null/Adjustment canvas bounds. |
| 2026-12-31 | `src/editor/useShortcuts.ts`, `src/editor/CommandPalette.tsx`, `src/editor/BeginnerGuide.tsx` | done | Wired `B`/`N` (Work Area), `J`/`K` (keyframe navigation), and Command Palette entries for Null, Adjustment, Solo, Work Area, and keyframe jump. |
| 2026-12-31 | `src/core/__tests__/afterEffectsClone.test.ts` | done | Unit coverage for multi-level parenting, cycle protection, `findAdjacentKeyframeTime`, factories, Work Area, Solo, and label color cycling. |
