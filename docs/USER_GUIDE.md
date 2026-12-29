# MotionDeck User Guide

**Turn a plain screen recording into a polished product demo — no keyframe timeline required.**

Everything runs locally on your computer. Your recordings and projects never get uploaded.

---

## 1. Your First Demo in 3 Minutes

Follow these four steps to ship your first video:

1. **Add footage** — Open **Create** on the left sidebar and click **Record Screen**, or drag in an existing MP4, MOV, or WebM file.
2. **Polish in one click** — Click the video on the canvas, then press **Make It Beautiful** in the right Inspector. MotionDeck automatically frames the recording, rounds corners, adds a soft shadow, picks a calm background, and adds smooth motion.
3. **Add text or motion** — Press **T** to drop in a headline, or select any element and press **A** to open the **Animate** library and pick an entrance, emphasis, or exit preset.
4. **Preview & export** — Press **Space** to play your demo. When it looks good, click **Export** in the top right and save your MP4.

---

## 2. Workspace at a Glance

```
┌─────────────────────────────────────────────────────────────────────────┐
│ Top Bar: Projects · Project Name · Quick / Advanced · Guide · Undo/Redo │
│          Preview · Export                                               │
├───────┬────────────────┬────────────────────────────┬───────────────────┤
│ Nav   │ Sidebar Panel  │                            │ Right Inspector   │
│Create │  • Record      │      Center Canvas         │  • Quick Actions  │
│Templ. │  • Import      │   (Drag, resize, rotate)   │  • Appearance     │
│Elem.  │  • Templates   │                            │  • Motion         │
│Proj.  │  • Elements    ├────────────────────────────┤  • Camera / Taps  │
│       │  • Media bin   │ Play · Loop · Scrubber · % │  • Timing         │
├───────┴────────────────┴────────────────────────────┴───────────────────┤
│ Scene Strip: Intro · Product demo · Call to action · + Scene            │
├─────────────────────────────────────────────────────────────────────────┤
│ Timeline (Advanced Mode): Move clips, trim edges, split (S), keyframes  │
└─────────────────────────────────────────────────────────────────────────┘
```

- **Left Sidebar**
  - **Create** — Record your screen or import video, images, and audio.
  - **Templates** — One-click layouts for app demos, social verticals, and launches.
  - **Elements** — Add headlines, subtitles, shapes, arrows, spotlights, and callouts. Switch to the **Layers** tab to reorder, rename, hide, or lock items.
  - **Project** — Manage imported media, scenes, and audio tracks.
- **Center Canvas & Transport Bar** — Click any item to select it, drag to move, drag corners to resize, and drag the top circle to rotate. Use the bar underneath to play, toggle looping, scrub to any second, and zoom or fit the view.
- **Right Inspector** — Updates based on what you select. With nothing selected, it edits the scene duration, transition, and background.
- **Quick vs Advanced Mode** — Switch anytime in the top bar:
  - **Quick Mode** hides the timeline and collapses advanced numeric sections so you can focus on recording, styling, and animating.
  - **Advanced Mode** reveals the full multi-track Timeline, keyframe diamonds, camera focus dots, and all numeric controls.

---

## 3. Step-by-Step Recipes

### Record your screen
1. Click **Record Screen** (or press `Ctrl + Shift + R`).
2. Choose **Full Screen**, **Window**, or **Region** (capture first, crop cleanly inside MotionDeck).
3. Pick **30 FPS** or **60 FPS** and resolution (**720p**, **1080p**, **1440p**, or **Native**).
4. Optional: Turn on **Microphone**, **Camera** (saved as a rounded picture-in-picture layer in the bottom-right corner), and **System audio** (supported on Chromium/Windows).
5. Use the floating bar to **Pause**, **Resume**, **Stop**, or **Discard**. On the Windows Desktop app, global clicks and cursor movement are captured automatically for smart camera zooms.

### Import an existing video
- Drag a file onto the **Create** panel or click **Import a Recording**.
- **MP4, WebM, and MOV** load directly.
- Unusual containers like **MKV, AVI, FLV, WMV, TS, MPG, and 3GP** are converted automatically using system FFmpeg (if installed on Desktop) or MotionDeck's built-in converter (files up to ~180 MB).

### Showcase a website with click animations
1. Record your browser window or import a website walkthrough video (use **Crop App Screen → 16:9 Website** if you captured extra desktop chrome).
2. Open **Templates → Website Showcases** and choose a layout:
   - **Website Hero Tour** — Dark browser frame, **Web Hand** cursor, **Spark Burst** clicks, and click-driven camera zooms.
   - **Website Light Studio** — Bright studio canvas with light browser chrome and smooth ripple clicks.
   - **Website Click-Through** — Dark browser frame with a built-in animated **Cursor Click** callout badge.
   - **Website Launch Reel** — Three-scene launch film (**Hero → Live Tour → Visit URL**).
   - **Laptop Site Scroll** — Website framed inside a laptop mockup with slow push and ring clicks.
3. Click the **Address bar** field in the Inspector to display your real website URL with a crisp padlock icon.
4. Add animated clicks anywhere:
   - Open **Taps & Interactions** and click **Website Clicks** to auto-detect clicks and add ripple rings, soft button highlights, and smooth zooms.
   - Click **Add Ripple** or **Add Cursor Click** to place standalone animated click effects on any button — or drag them in anytime from **Elements → Callouts**.
   - Open **Cursor** in the Inspector to pick **Web Hand** (with tactile click press-bounce) and **Spark Burst**, **Ripple**, **Ring**, or **Shockwave**.

### Turn an Android emulator recording into a phone demo
1. Record or import your emulator capture.
2. Select the clip and click **Crop App Screen**.
3. MotionDeck highlights the detected phone display. Drag any handle if you want to tighten the edges, toggle **Original / App Screen** to preview, and use the scrub slider if you want to verify across time.
4. Click **Apply Crop**. The original recording stays untouched — you can click **Restore Original** anytime.
5. In the **Android App Screen** panel that appears:
   - Choose a **Phone Frame** (**Android Phone**, **Pixel-style**, **Generic Android**, or **Browser**) — it nests the app screen inside the bezel automatically.
   - Pick a **Shape** (Rounded, Device, Rectangle, or iPhone-like) and **Shadow**.
   - Click **Auto Tap** packs (**Minimal**, **Premium**, **Focus**, **Showcase**) or **Add Tap** to highlight button presses.
   - Apply **App Motion** presets (**App Rise**, **Mobile Zoom**, **Float**, **Snap In**, **Cinematic**).

### Zoom the camera onto clicks and buttons
1. Select your video clip.
2. Open **Taps & Interactions** in the right Inspector:
   - **Focus on Click** builds smooth zooms from captured or detected clicks automatically.
   - **Pick point** lets you click directly on any button inside the video to add a camera focus point at the current playhead time. Press **Done (Esc)** when finished.
3. Open **Camera** to switch modes (**Smooth Focus**, **Follow Clicks**, **Follow Cursor**, **Dynamic**, or **Manual points**), and adjust **Zoom** and **Smoothing**.

### Highlight taps on imported videos
Imported MP4/MOV/WebM files do not contain MotionDeck's cursor stream, so you have three easy options inside **Taps & Interactions**:
- **Detect Taps** — Scans the video for local UI flashes/changes, then opens **Review detected taps** where you can delete false positives, nudge positions, add taps at the playhead, and click **Confirm taps**.
- **Mark path** — Click and drag over the video while scrubbing or playing to draw a custom cursor path and click events.
- **Add Interaction** — Drops an editable tap ripple directly on the canvas at the current playhead time.

### Add animations without keyframes
1. Select any layer (video, image, text, shape, callout, or phone frame).
2. Press **A** (or click **Animate** on the selection bar or in the Inspector).
3. Browse **Suggested**, **Entrance**, **Emphasis**, **Exit**, or **Premium**.
4. Hover any card to preview the movement, then click to apply. Set **Duration** and **Easing** feel (**Smooth**, **Snappy**, **Cinematic**, **Spring**) at the bottom.
5. Tip: Drag any preset card directly onto a canvas element, or use **Copy Motion / Paste Motion** in the **Clip** section to reuse your favorite look across clips.

### Use templates and multi-scene storyboards
- Open **Templates** on the left and search or browse by category (**App Demo**, **Social**, **Showcase**, **Cinematic**, **Quick**).
- Click **Use Template** — if you already have a recording, MotionDeck places it right into the footage slot with animations already wired up.
- Add more scenes with **+ Scene** in the bottom strip. Drag scenes to reorder them, click a scene with nothing selected to set its **Transition in** (`Fade`, `Slide`, `Zoom`, `Blur`, `Wipe`), and change its **Background**.

### After Effects-style tools, made simple
MotionDeck includes the everyday essentials from After Effects without the intimidating menus:
- **3D Tilt** — Open **Transform → 3D Tilt** and click **Hero Left**, **Hero Right**, **Pitch Back**, or **Isometric**, or apply **3D Tilt In** / **3D Sway** from the **Animate** library.
- **Auto-Key & Easy Ease (`F9`)** — Turn on **Auto-Key** in **Transform**, **Keyframes**, or the **Timeline** toolbar. Scrub the playhead and move, scale, rotate, or fade — MotionDeck writes the keyframes automatically. Drag yellow diamonds on the Timeline to retime, double-click to remove, and press **`F9`** (or **Easy Ease**) to smooth all selected keyframes.
- **Effects & Color Looks** — Open **Effects & Looks** on any video, image, or frame for 1-click looks (**Studio Vivid**, **Warm Film**, **Crisp Tech**, **Soft Pastel**, **Noir B&W**) plus **Brightness**, **Contrast**, **Saturation**, **Blur**, and **Vignette**.
- **Masks & Blend Modes** — Crop videos or images into **Circle**, **Pill**, **Arch**, or **Diamond** masks with one click (webcams recorded with Camera automatically use a circular bubble mask). Switch **Blend mode** (`Screen`, `Multiply`, `Overlay`, `Lighten`, `Darken`) inside **Transform**.
- **Stagger & Sequence Layers** — Select 2 or more layers and click **Stagger (+0.18s each)**, **Sequence (End-to-End)**, or **Match End Times** in the Inspector (or **Stagger** right on the Timeline toolbar).
- **Essential Graphics** — Open **Elements → Text** for 1-click **Badge Pill**, **Kinetic Title**, and **Lower Third** overlays, or toggle **Background pill** on any text layer.

### Edit on the Timeline (Advanced Mode)
Switch to **Advanced** in the top bar:
- **Drag a clip** left or right to change when it appears (hold `Shift` to bypass snapping).
- **Drag clip edges** to trim start or end.
- **Split (`S`)** cuts the selected clip at the playhead, shifting keyframes, focus points, and crop-track keyframes onto the new half automatically.
- **Speed & audio** — Select a video clip and open **Clip** to change playback speed (`0.25×`–`4×`), volume, mute, or replace the media file without losing your layout.
- **Keyframes** — Open **Keyframes** in the Inspector to add manual keyframes for X, Y, Scale, Rotation, Opacity, Blur, or Corner Radius. Keyframes appear as diamonds on the timeline and override presets for that property only.

### Export your finished video
1. Click **Export** in the top right (or press `Ctrl + E`).
2. Pick a format:
   - **MP4** — Best all-around format for sharing anywhere (uses WebCodecs H.264).
   - **WebM** — Smaller web-native video fallback (VP9/VP8).
   - **GIF** — Short looping clips with no audio.
   - **PNG / JPG** — Exports a single high-resolution frame at the current playhead.
3. Choose a size (**Match Canvas**, **720p HD**, **1080p Landscape**, **1080p Portrait**, **Square**, or **4K UHD**).
4. Set frame rate (**24**, **30**, or **60** FPS), quality, and bitrate. Higher bitrate = sharper text and gradients (12–20 Mbps is great for 1080p demos).
5. Turn **Export all scenes** off if you only want to render the scene you are currently editing.

---

## 4. Keyboard Shortcuts Cheat Sheet

| Category | Shortcut | Action |
| --- | --- | --- |
| **Playback** | `Space` | Play / pause |
| | `←` / `→` | Step 1 frame backward / forward |
| | `Shift + ←` / `→` | Jump 1 second backward / forward |
| | `Home` / `End` | Jump to start / end of scene |
| **Editing** | `Ctrl + Z` | Undo |
| | `Ctrl + Shift + Z` / `Ctrl + Y` | Redo |
| | `F9` | Easy Ease selected keyframes |
| | `S` | Split clip at playhead |
| | `Ctrl + D` | Duplicate selected layer |
| | `Delete` / `Backspace` | Delete selected unlocked layers |
| | `G` / `Shift + G` | Group / ungroup selection |
| | `Ctrl + A` | Select all layers in scene |
| | `Alt + Drag` (canvas) | Duplicate while dragging |
| | `Shift + Drag` (canvas) | Lock move to horizontal/vertical, or snap rotation to 15° |
| | `Ctrl + Drag` (canvas) | Disable snap guides temporarily |
| **Add & Animate** | `A` | Open Animate library |
| | `T` | Add text headline |
| | `R` | Add rectangle shape |
| **Selection & View** | `V` or `Esc` | Exit Pick/Mark tool and return to Select |
| | `0` | Fit canvas to window |
| | `Ctrl + Scroll` | Zoom canvas in / out |
| | `Middle-drag` | Pan around zoomed canvas |
| | `?` or `F1` | Open in-app User Guide |
| | `Ctrl + S` | Save project |
| | `Ctrl + E` | Open Export dialog |

---

## 5. FAQ & Troubleshooting

**Does MotionDeck upload my recordings?**
No. Projects and media stay in local storage on your machine (OPFS in the browser/WebView). Nothing leaves your computer.

**Why does my MP4 export say audio was dropped?**
If a clip's audio codec cannot be decoded or your environment lacks AAC/Opus encoding support, MotionDeck still exports the video and shows a warning banner. Try **WebM** as an alternative or re-encode the source clip as MP4 (H.264 + AAC).

**Can I import MKV or AVI files larger than 180 MB?**
The in-app converter caps around 180 MB to stay within browser memory limits. On Windows Desktop with **FFmpeg** installed on your `PATH`, MotionDeck uses system FFmpeg automatically with no size cap. Otherwise, convert the file to MP4 first.

**Why don't automatic cursor zooms appear on an imported video?**
Imported video files don't include an OS cursor log. Open **Taps & Interactions** and click **Detect Taps**, **Mark path**, or **Add Interaction** to give the camera and tap effects real coordinates to follow.

**What's the difference between the Desktop app and the browser version?**
Both share the same editor, templates, compositor, and WebCodecs export. The **Desktop (Tauri)** app adds global cursor + click capture during recording (where supported by your OS) and automatic system FFmpeg detection for large unusual imports.

---

## 6. Using MotionDeck on macOS & Linux

### macOS (Apple Silicon & Intel, macOS 11+)
- **Keyboard shortcuts** — MotionDeck automatically displays `⌘` instead of `Ctrl` and `⌥` instead of `Alt` on macOS.
- **Screen Recording permission** — When you record for the first time, allow MotionDeck in **System Settings → Privacy & Security → Screen Recording**, then restart the app if macOS asks you to.
- **Accessibility permission (for automatic click zooms)** — To capture global clicks outside the MotionDeck window, enable MotionDeck in **System Settings → Privacy & Security → Accessibility**. Without it, recording still works and you can add manual focus points or use **Detect Taps**.
- **Microphone & Camera** — macOS prompts when you turn on Mic or Camera in the Record dialog.
- **System FFmpeg** — Apps launched from Finder don't always inherit Homebrew's `PATH`, so MotionDeck checks `/opt/homebrew/bin/ffmpeg` and `/usr/local/bin/ffmpeg` automatically. Install with `brew install ffmpeg` if you import large unusual files.
- **Recording format** — Safari/WKWebView natively records MP4 (H.264), and MotionDeck picks MP4 automatically on macOS.

### Linux (X11 & Wayland)
- **Cursor tracking & Wayland** — Global cursor/click tracking works on **X11** sessions (and X11/XWayland apps under **Wayland+XWayland**). Pure Wayland sessions without `DISPLAY` fall back safely without crashing — recording and manual focus points still work.
- **WebKitGTK video export & recording** — Linux's Tauri WebView (`WebKitGTK`) may lack WebCodecs (`VideoEncoder`) or `getDisplayMedia` depending on your distro build. You can always export **GIF, PNG, or JPG** directly in the desktop app, or open MotionDeck in **Chrome/Chromium** for full MP4/WebM export and PipeWire/portal screen capture.
- **Blank/flickering window on some GPU drivers** — Launch with `WEBKIT_DISABLE_DMABUF_RENDERER=1 ./MotionDeck` if you hit a WebKitGTK DMA-BUF driver issue.
