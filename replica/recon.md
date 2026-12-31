# Recon map: Adobe After Effects (core 2D/2.5D motion-graphics loop)

Clean-room functional map of the core Adobe After Effects compositing workflow targeted for MotionDeck. Sources are public documentation concepts and general user-facing interaction patterns; no Adobe source code, proprietary binaries, `.aep` schemas, or brand assets are used.

## Scope

- Platform: Desktop (Windows, macOS, Linux via Tauri) and Chromium browser.
- Slice: Core 2D/2.5D composition, layer stack, parenting, Null Objects, Adjustment Layers, keyframes with easing/graph curve, masks, blend modes, effects, Work Area preview/loop, and video export.
- Audience: Creators and developers building product demos, UI showcases, and motion graphics without dense pro-NLE menus.

## Screen inventory

| ID | Screen / panel | Access | Purpose | Key components | States |
| --- | --- | --- | --- | --- | --- |
| S01 | Home / project hub | Launch | Create, open, duplicate, rename, delete projects | Project grid, quick actions, template shortcut | Empty, populated, load error |
| S02 | Composition viewer (canvas) | Editor center | Preview composited frame, drag/resize/rotate layers, snap guides | Canvas, selection handles, rotate stem, transport bar | Empty scene, active, playing, paused, focus pick |
| S03 | Layer timeline | Editor bottom (Advanced) | Sequence clips, trim edges, split, label colors, solo/hide/lock, Work Area, keyframes | Ruler, Work Area bar, lane headers, clip bars, keyframe diamonds | Empty, populated, dragging, trimmed, solo active |
| S04 | Project & media bin | Sidebar > Project | Manage imported footage, images, audio, and scenes | Asset list, scene switcher, usage info | Empty, populated, importing |
| S05 | Elements / layer creation | Sidebar > Elements | Create text, shapes, callouts, Null Objects, Adjustment Layers | Preset insert buttons, searchable layer tree | Insert tab, Layers tab |
| S06 | Properties inspector | Editor right | Edit active selection: transform, 3D tilt, parent link, blend, mask, effects, keyframes | Collapsible sections, sliders, swatches, Graph Curve Editor | Scene, multi-select, video, text, null, adjustment |
| S07 | Animate / effects library | Modal (`A`) | Apply pre-built motion presets and easing curves | Category tabs, hover preview cards, duration/feel pickers | Suggested, category, favorites, recent |
| S08 | Render queue / export | Modal (`Ctrl+E`) | Choose format, size, FPS, quality, bitrate, and render progress | Format selector, size presets, progress bar, cancel | Idle, encoding, done, error, WebCodecs unavailable |

## User flows

- **F01 Rig a group with a Null Object**: Elements > Null Object -> position/animate Null -> Inspector > Parent & Link on child layers -> select Null -> animate position/scale/rotation -> all children follow recursively.
- **F02 Color-grade a whole stack with an Adjustment Layer**: Elements > Adjustment Layer -> drag above target layers -> Inspector > Effects & Looks -> choose Color Look or sliders -> every layer below updates in preview and export.
- **F03 Shape easing with Graph Curve Editor**: Turn on Auto-Key or add keyframes -> jump with `J`/`K` -> Inspector > Keyframes > Graph Curve Editor -> click easing preset or `F9` Easy Ease -> preview curve in real time.
- **F04 Loop a section with Work Area**: Scrub to start and press `B` -> scrub to end and press `N` -> press `Space` to loop playback strictly inside `[B, N]` -> reset via ruler double-click or Reset button.
- **F05 Isolate a layer with Solo**: Click `S` in timeline lane header -> compositor and playback hide/mute non-soloed layers -> click `S` again to restore stack.
- **F06 Color-label layers for organization**: Click swatch dot on timeline lane header to cycle through 8 label colors -> clip bar adopts tint color.
- **F07 Render and export**: Press `Ctrl+E` -> select MP4/WebM/GIF/PNG/JPG -> render through the exact same `renderScene` compositor used for preview.

## Inferred data model

- `Project`: `id`, `name`, `canvas (w, h)`, `fps`, `scenes[]`, `assets[]`, `exportSettings`
- `Scene` (composition): `id`, `name`, `duration`, `background`, `transitionIn`, `layers[]`, `workAreaStart?`, `workAreaEnd?`
- `BaseLayer`: `id`, `name`, `type`, `start`, `duration`, `hidden`, `locked`, `solo?`, `labelColor?`, `attachToLayerId?`, `position`, `scale`, `rotation`, `opacity`, `motion`, `keyframes`, `tilt?`, `blendMode?`, `mask?`, `effects?`
- `NullLayer` (extends `BaseLayer`): `type: 'null'`, `size` (invisible at render time; dashed amber rig guide in preview)
- `AdjustmentLayer` (extends `BaseLayer`): `type: 'adjustment'` (re-draws composited frame below through opacity, blend mode, mask, effects, vignette)

## Out of scope (explicitly skipped)

- True 3D camera/light raytracing and Cinema 4D engine (skipped: MotionDeck targets fast 2D/2.5D Canvas2D compositing).
- `.aex` native C++ plugin ABI and `.aep` binary project import (skipped: proprietary format/SDK).
- Mocha planar tracking and Roto Brush ML segmentation (skipped: heavy native ML models).
- Dynamic Link to Premiere Pro / Media Encoder (skipped: Adobe ecosystem IPC).
- JavaScript expression engine executing arbitrary user scripts (skipped: sandboxing complexity and security surface).
- Network render farm / Team Projects cloud sync (skipped: MotionDeck is local-first).
