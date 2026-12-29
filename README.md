# MotionDeck

**Record. Arrange. Animate. Done.**

MotionDeck is a beginner-friendly desktop motion-design tool that turns a screen recording — recorded in the app or imported — into a polished product demo. Add tap markers, phone frames, camera focus, and motion presets on a simple timeline, then export an MP4. There is no keyframe editor to learn.

Free and open source (MIT). Source: [github.com/AWM-OFFICIAL/MotionDeck](https://github.com/AWM-OFFICIAL/MotionDeck). Runs as a desktop app (Tauri) on Windows, macOS, and Linux, and in Chromium browsers. Recordings and projects stay on your machine.

[User Guide](docs/USER_GUIDE.md) · [Architecture](docs/ARCHITECTURE.md) · [Product page](https://wayystartechnologies.online/work/motiondeck) · Built by [WAYYSTAR Technologies](https://wayystartechnologies.online)

![MotionDeck: turn screen recordings into cinematic app demos](docs/assets/motiondeck-cover.jpg)

## Download

[![Latest Release](https://img.shields.io/github/v/release/AWM-OFFICIAL/MotionDeck?label=release&color=22d3ee)](https://github.com/AWM-OFFICIAL/MotionDeck/releases/latest)
[![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux-0e7490)](https://github.com/AWM-OFFICIAL/MotionDeck/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-34d399)](LICENSE)

Download the installer for your OS from the **[Latest GitHub Release](https://github.com/AWM-OFFICIAL/MotionDeck/releases/latest)**:

| Platform | Installer | Install / Setup |
| --- | --- | --- |
| **Windows 10/11 (x64)** | `.exe` (NSIS) · `.msi` | Run the installer. Global cursor capture & WebCodecs MP4/WebM work out of the box. |
| **macOS (Apple Silicon & Intel)** | `aarch64.dmg` · `x64.dmg` | Drag to **Applications**. Allow **Screen Recording** & **Accessibility** in System Settings → Privacy & Security. |
| **Linux (x64)** | `.AppImage` · `.deb` · `.rpm` | `chmod +x *.AppImage` to run, or install the `.deb`/`.rpm` package. X11/XWayland for cursor tracking; pure Wayland works safely with manual focus points. |
| **Browser (any OS)** | Chrome / Edge / Chromium | Run locally with `npm run dev` for full editing, screen capture with system audio, and MP4/WebM export. |

> **Publishing a new multi-OS GitHub Release:** push a version tag (`git tag v0.1.0 && git push origin v0.1.0`) and [release.yml](.github/workflows/release.yml) automatically builds and attaches Windows, macOS (Apple Silicon & Intel), and Linux installers to the release page.

## What it does

- Record a screen, window, or region, or import a video you already have.
- Treat recorded and imported footage as the same kind of clip: move, crop, trim, animate, frame, and export it.
- Crop an Android emulator recording down to the app screen and nest it in a phone frame.
- Add entrance, emphasis, and camera motion without a keyframe timeline.
- Preview and export through the same canvas compositor (MP4, WebM, or GIF).

## Core workflow

1. Create a project (or open the sample).
2. Record inside MotionDeck, or import an MP4, MOV, or WebM.
3. Select the clip. Drag, resize, crop, or press **A** to animate.
4. Optional: **Crop App Screen**, add a phone frame, focus, text, and tap markers.
5. Preview on the timeline, then export.

## Supported platforms

| Environment | Status |
| --- | --- |
| Windows 10/11 desktop (Tauri) | Supported. Global cursor capture, WebCodecs MP4/WebM export, and system FFmpeg detection. |
| macOS 11+ desktop (Tauri, Apple Silicon & Intel) | Supported. Native `⌘` shortcuts, `Info.plist`/entitlements, Accessibility permission check, Homebrew FFmpeg lookup, and MP4 recording defaults. |
| Linux desktop (Tauri, X11 / Wayland) | Supported. Panic-safe cursor capture (X11/XWayland), graceful Wayland fallback, `.deb`/`.rpm`/`AppImage` config, and clear WebKitGTK guidance. |
| Browser (Chromium on Windows/macOS/Linux) | Supported. Full editing, import, preview, screen capture with system audio, and WebCodecs MP4/WebM export. Global cursor sampling is desktop-only. |

Unusual containers (MKV, AVI, and similar) are converted in the app with ffmpeg.wasm, or with system FFmpeg when MotionDeck Desktop finds it. If conversion fails, export the file as MP4 (H.264 + AAC) from your capture tool.

## Install and run

Requirements:

- Node.js 20 or newer
- For the desktop shell: [Rust](https://rustup.rs/) and platform build tools:
  - **Windows:** Visual Studio Build Tools with the *Desktop development with C++* workload.
  - **macOS:** Xcode Command Line Tools (`xcode-select --install`). Optional: `brew install ffmpeg` (detected automatically even when launched from Finder). Grant **Screen Recording** and (for automatic click zooms) **Accessibility** permissions in **System Settings → Privacy & Security**.
  - **Linux (Ubuntu/Debian):**
    ```bash
    sudo apt-get install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf libx11-dev libxdo-dev ffmpeg
    ```
  - **Linux (Fedora):**
    ```bash
    sudo dnf install webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel patchelf libX11-devel libxdo-devel ffmpeg
    ```
  - *Linux notes:* Global cursor tracking works on X11 (and X11/XWayland apps under Wayland+XWayland). Pure Wayland sessions still record and support manual focus points. Because Linux WebKitGTK may lack WebCodecs (`VideoEncoder`), GIF/PNG/JPG export works in-app; use Chrome/Chromium for MP4/WebM export if unavailable. If you hit blank-window DMA-BUF issues, run with `WEBKIT_DISABLE_DMABUF_RENDERER=1`.
- Optional: FFmpeg on `PATH` (or `/opt/homebrew/bin/ffmpeg` / `/usr/local/bin/ffmpeg` on macOS) for faster system-side conversion of unusual imports. Exports themselves use WebCodecs and do not require FFmpeg.

Convenience desktop helper scripts:
- Windows: `scripts/run-desktop.bat`, `scripts/cargo-build.bat`
- macOS / Linux: `scripts/run-desktop.sh`, `scripts/cargo-build.sh`

```bash
npm install
npm run dev
```

Open [http://localhost:1420](http://localhost:1420).

Desktop shell:

```bash
npm run desktop
```

Production frontend bundle (no dev server):

```bash
npm run build
npm run preview
```

Desktop installer / release binary:

```bash
npm run desktop:build
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Vite dev server on port 1420 |
| `npm run build` | Typecheck and production frontend bundle |
| `npm run preview` | Serve the production bundle |
| `npm run typecheck` | TypeScript project references |
| `npm run test` | Vitest unit tests |
| `npm run lint` | ESLint |
| `npm run desktop` | Tauri development shell |
| `npm run desktop:build` | Tauri production build |
| `npm run validate:android-export` | Headless Android app-screen export check (needs Chrome or Edge) |
| `npm run validate:recorded-export` | Same compositor check with a recorded-style clip |
| `npm run validate:stress-soak` | Builds 5- and 10-minute loop fixtures locally, then re-validates export |

## Export

Exports are rendered in-process from the same scene graph as the editor preview.

- **MP4** needs WebCodecs H.264 (`VideoEncoder`). Chromium and the desktop WebView provide this. If it is missing, use WebM or GIF.
- **WebM** and **GIF** are fallbacks.
- Audio is mixed from the clip when the file decodes. If mixdown fails, the video still exports and the app warns that audio was dropped.

## Known limitations

- Imported files do not contain MotionDeck’s cursor stream. Use **Detect Taps** (then review the guesses), **Mark path**, or **Add Interaction**. Detection looks for local frame changes; it is not an OS cursor log.
- App-screen tracking follows a template match. Low-confidence results should be corrected by hand. The crop is non-destructive.
- In-app conversion is capped around 180 MB. Larger exotic files need system FFmpeg or a pre-converted MP4.
- The desktop WebView’s content security policy is not locked down, so ffmpeg.wasm can load its core. Do not load untrusted remote pages in this window.

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

Short version: one `VideoLayer` model, one compositor (`renderScene`) for preview and export, Zustand + Immer for the document, and OPFS (with an in-memory fallback) for media bytes.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## Credits

MotionDeck is a [WAYYSTAR Technologies](https://wayystartechnologies.online) project. Learn more on the [MotionDeck product page](https://wayystartechnologies.online/work/motiondeck).

## License

[MIT](LICENSE). Copyright 2026 WAYYSTAR Technologies.
