# MotionDeck

**Record. Arrange. Animate. Done.**

MotionDeck turns a screen recording (captured in the app or imported) into a finished product demo. Add tap markers, phone frames, camera focus, and motion presets on a straightforward timeline, then export an MP4 without learning a full keyframe editor.

Free and open source (MIT). Source: [github.com/AWM-OFFICIAL/MotionDeck](https://github.com/AWM-OFFICIAL/MotionDeck). Runs as a desktop app (Tauri) on Windows, macOS, and Linux, and in Chromium browsers. Recordings and projects stay on your machine.

[User guide](docs/USER_GUIDE.md) · [Architecture](docs/ARCHITECTURE.md) · [Product page](https://wayystartechnologies.online/work/motiondeck) · Built by [WAYYSTAR Technologies](https://wayystartechnologies.online)

![MotionDeck: turn screen recordings into cinematic app demos](docs/assets/motiondeck-cover.jpg)

## Download

[![Latest Release](https://img.shields.io/github/v/release/AWM-OFFICIAL/MotionDeck?label=release&color=22d3ee)](https://github.com/AWM-OFFICIAL/MotionDeck/releases/latest)
[![Platforms](https://img.shields.io/badge/platforms-Windows%20%7C%20macOS%20%7C%20Linux-0e7490)](https://github.com/AWM-OFFICIAL/MotionDeck/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-34d399)](LICENSE)

Download the installer for your operating system from the [latest GitHub Release](https://github.com/AWM-OFFICIAL/MotionDeck/releases/latest):

| Platform | Installer | Install and setup |
| --- | --- | --- |
| Windows 10/11 (x64) | `.exe` (NSIS), `.msi` | Run the installer. Global cursor capture and WebCodecs MP4/WebM export work out of the box. |
| macOS (Apple Silicon and Intel) | `aarch64.dmg`, `x64.dmg` | Drag MotionDeck to Applications. Allow Screen Recording and Accessibility under System Settings > Privacy & Security. |
| Linux (x64) | `.AppImage`, `.deb`, `.rpm` | Run `chmod +x *.AppImage` to launch, or install the `.deb`/`.rpm` package. Cursor tracking uses X11/XWayland; pure Wayland supports recording and manual focus points. |
| Browser (any OS) | Chrome, Edge, Chromium | Run locally with `npm run dev` for editing, screen capture with system audio, and MP4/WebM export. |

To publish a new multi-OS GitHub Release, push a version tag (`git tag v0.1.0 && git push origin v0.1.0`). [release.yml](.github/workflows/release.yml) builds and attaches Windows, macOS (Apple Silicon and Intel), and Linux installers.

## Capabilities

- Record a screen, window, or region, or import an existing video file.
- Edit recorded and imported footage with the same clip tools: move, crop, trim, animate, frame, and export.
- Crop an Android emulator recording to the app screen and nest it in a phone frame.
- Apply entrance, emphasis, 3D tilt, color looks, masks, and camera motion without a keyframe timeline (or turn on Auto-Key when you want manual control).
- Preview and export through the same canvas compositor (MP4, WebM, GIF, PNG, or JPG).

## Core workflow

1. Create a project, or open the built-in sample.
2. Record inside MotionDeck, or import an MP4, MOV, or WebM file.
3. Select the clip. Drag, resize, crop, or press `A` to animate.
4. Optionally click **Crop App Screen**, add a phone frame, add focus points, or drop in tap markers.
5. Preview on the canvas or timeline, then click **Export**.

## Supported platforms

| Environment | Status |
| --- | --- |
| Windows 10/11 desktop (Tauri) | Supported. Global cursor capture, WebCodecs MP4/WebM export, and system FFmpeg detection. |
| macOS 11+ desktop (Tauri, Apple Silicon and Intel) | Supported. Native `⌘` shortcuts, `Info.plist` and entitlements, Accessibility permission check, Homebrew FFmpeg lookup, and MP4 recording defaults. |
| Linux desktop (Tauri, X11 and Wayland) | Supported. Panic-safe cursor capture on X11/XWayland, safe Wayland fallback, `.deb`/`.rpm`/`AppImage` packaging, and WebKitGTK export guidance. |
| Browser (Chromium on Windows, macOS, and Linux) | Supported. Editing, import, preview, screen capture with system audio, and WebCodecs MP4/WebM export. Global cursor sampling is desktop-only. |

Unusual containers (MKV, AVI, and similar) convert in the app with ffmpeg.wasm, or with system FFmpeg when MotionDeck Desktop finds it. If conversion fails, export the file as MP4 (H.264 + AAC) from your capture tool.

## Install and run

You need Node.js 20 or newer. To build the desktop shell, install [Rust](https://rustup.rs/) and your platform's build tools:

| Platform | Prerequisites and notes |
| --- | --- |
| Windows | Visual Studio Build Tools with the Desktop development with C++ workload. Helper scripts: `scripts/run-desktop.bat` and `scripts/cargo-build.bat`. |
| macOS | Xcode Command Line Tools (`xcode-select --install`). Optional: `brew install ffmpeg` (detected even when launched from Finder). Grant Screen Recording and Accessibility permissions under System Settings > Privacy & Security. Helper scripts: `scripts/run-desktop.sh` and `scripts/cargo-build.sh`. |
| Linux (Ubuntu/Debian) | `sudo apt-get install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev libssl-dev libgtk-3-dev patchelf libx11-dev libxdo-dev ffmpeg`. Helper scripts: `scripts/run-desktop.sh` and `scripts/cargo-build.sh`. |
| Linux (Fedora) | `sudo dnf install webkit2gtk4.1-devel libappindicator-gtk3-devel librsvg2-devel patchelf libX11-devel libxdo-devel ffmpeg`. |

On Linux, global cursor tracking works on X11 and on X11/XWayland apps under Wayland+XWayland; pure Wayland sessions still record and support manual focus points. Because Linux `WebKitGTK` may omit WebCodecs (`VideoEncoder`), GIF, PNG, and JPG export work inside the desktop app, while Chrome or Chromium handles MP4 and WebM export. If you see a blank window from a DMA-BUF driver issue, launch with `WEBKIT_DISABLE_DMABUF_RENDERER=1`.

FFmpeg on `PATH` (or `/opt/homebrew/bin/ffmpeg` and `/usr/local/bin/ffmpeg` on macOS) is optional and speeds up conversion of unusual imports. Exports use WebCodecs and do not need FFmpeg.

```bash
npm install
npm run dev
```

Open [http://localhost:1420](http://localhost:1420).

Run the desktop shell in development:

```bash
npm run desktop
```

Build the production frontend bundle:

```bash
npm run build
npm run preview
```

Build a desktop installer or release binary:

```bash
npm run desktop:build
```

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the Vite dev server on port 1420 |
| `npm run build` | Typechecks and builds the production frontend bundle |
| `npm run preview` | Serves the production bundle |
| `npm run typecheck` | Runs TypeScript project references |
| `npm run test` | Runs Vitest unit tests |
| `npm run lint` | Runs ESLint |
| `npm run desktop` | Starts the Tauri development shell |
| `npm run desktop:build` | Builds the Tauri production package |
| `npm run validate:android-export` | Runs the headless Android app-screen export check (requires Chrome or Edge) |
| `npm run validate:recorded-export` | Runs the same compositor check with a recorded-style clip |
| `npm run validate:stress-soak` | Builds 5- and 10-minute loop fixtures locally, then re-validates export |

## Export

Exports render in-process from the same scene graph as the editor preview. MP4 requires WebCodecs H.264 (`VideoEncoder`), which Chromium and supported desktop WebViews provide. When WebCodecs is unavailable, use GIF, PNG, or JPG, or open MotionDeck in a Chromium browser. Audio is mixed from the clip when the file decodes; if mixdown fails, the video still exports and the app warns that audio was dropped.

## Known limitations

- Imported files do not contain MotionDeck's cursor stream. Use **Detect Taps** (then review the guesses), **Mark path**, or **Add Interaction**. Detection scans for local frame changes rather than reading an OS cursor log.
- App-screen tracking follows a template match, so review low-confidence results and adjust them by hand. The crop stays non-destructive.
- In-app conversion caps around 180 MB. Larger unusual files need system FFmpeg or a pre-converted MP4.
- The desktop WebView content security policy is open so ffmpeg.wasm can load its core. Do not load untrusted remote pages in this window.

## Architecture

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md). In short: one `VideoLayer` model, one compositor (`renderScene`) for preview and export, Zustand + Immer for the document, and OPFS (with an in-memory fallback) for media bytes.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security reports: [SECURITY.md](SECURITY.md).

## Credits

MotionDeck is a [WAYYSTAR Technologies](https://wayystartechnologies.online) project. More details live on the [MotionDeck product page](https://wayystartechnologies.online/work/motiondeck).

## License

[MIT](LICENSE). Copyright 2026 WAYYSTAR Technologies.
