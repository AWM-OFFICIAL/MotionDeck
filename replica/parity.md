# Parity report: Adobe After Effects core 2D/2.5D slice

Scored from [features.csv](features.csv) using `replica-diff` weighting (`must = 3`, `should = 2`, `could = 1`, `partial = 0.5`; `skip` and `original = no` rows excluded).

## Summary

- Overall weighted feature score: **100.0%** (63 / 63 points across 27 in-scope features)
- Must-haves complete: **14 / 14**
- Skipped out-of-scope items: **6** (true 3D/Cinema 4D, `.aex`/`.aep`, Mocha/Roto Brush ML, Dynamic Link, JS expression sandbox, render farm/Team Projects)
- Extra MotionDeck additions (`original = no`): **2** (Command Palette `Ctrl+K`/`⌘+K`, native screen recording with global click capture)
- Verdict: **shippable** for the scoped 2D/2.5D compositing workflow.

## Scores by area

| Area | Earned | Total | Score |
| --- | --- | --- | --- |
| Composition | 5 | 5 | 100% |
| Timeline | 8 | 8 | 100% |
| Layers | 16 | 16 | 100% |
| Animation | 18 | 18 | 100% |
| Effects | 11 | 11 | 100% |
| Audio | 2 | 2 | 100% |
| Export | 3 | 3 | 100% |

## Key limitations (honest notes)

- Graph Curve Editor plots built-in easing curves and updates keyframes directly; draggable Bezier tangent handles are not implemented yet.
- Adjustment Layers re-draw the composited Canvas2D buffer through CSS filters, blend modes, masks, and vignette rather than GPU shaders.
- Export relies on WebCodecs in Chromium/supported WebViews (GIF, PNG, and JPG remain available everywhere).
