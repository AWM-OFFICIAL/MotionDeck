# MotionDeck user guide

Turn a plain screen recording into a product demo without learning a keyframe timeline. Everything runs locally on your computer; MotionDeck does not upload your recordings or projects.

## Your first demo in 3 minutes

1. Open **Create** on the left sidebar and click **Record Screen**, or drag an existing MP4, MOV, or WebM file into the panel.
2. Click the video on the canvas, then click **Make it beautiful** in the right Inspector. MotionDeck frames the recording, rounds corners, adds a shadow, picks a calm background, and adds motion.
3. Press `T` to add a headline, or select an element and press `A` to open the Animate library and choose an entrance, emphasis, or exit preset.
4. Press `Space` to play your demo. When it looks right, click **Export** in the top right and save the MP4.

## Workspace overview

The editor has five areas arranged around the canvas:

| Area | What it does |
| --- | --- |
| Left sidebar | Switches between Create (record or import), Templates, Elements (text, shapes, callouts, and Layers), and Project (media bin and scenes). |
| Center canvas and transport bar | Drag to move, pull corners to resize, and drag the top circle to rotate. Play, loop, scrub, and zoom below the canvas. |
| Right Inspector | Shows controls for the active selection. With nothing selected, it edits the scene duration, transition, and background. |
| Scene strip | Manages multi-scene storyboards. Drag scenes to reorder or click **+ Scene** to add another beat. |
| Quick and Advanced modes | Quick Mode hides the timeline and collapses numeric panels. Advanced Mode opens the multi-track Timeline, keyframe diamonds, and camera focus dots. |

## Step-by-step recipes

### Record your screen

1. Click **Record Screen**, or press `Ctrl + Shift + R` (`⌘ + Shift + R` on macOS).
2. Choose **Full Screen**, **Window**, or **Region** (capture first, then crop inside MotionDeck).
3. Choose **30 FPS** or **60 FPS** and pick a resolution (`720p`, `1080p`, `1440p`, or **Native**).
4. Turn on **Microphone**, **Camera** (saved as a circular picture-in-picture overlay in the bottom-right corner), or **System audio** (supported in desktop Chromium browsers).
5. Use the floating bar to **Pause**, **Resume**, **Stop**, or **Discard**. On desktop platforms with cursor tracking turned on, global clicks and pointer movement are saved for automatic camera zooms.

### Import an existing video

Drag a file onto the **Create** panel or click **Import a Recording**. MP4, WebM, and MOV load directly. Unusual containers such as MKV, AVI, FLV, WMV, TS, MPG, and 3GP convert automatically using system FFmpeg (when installed on Desktop) or MotionDeck's built-in converter (files up to about 180 MB).

### Showcase a website with click animations

1. Record your browser window or import a website walkthrough video. If you captured extra desktop chrome, click **Crop App Screen** and select **16:9 Website**.
2. Open **Templates > Website Showcases** and choose one of the five layouts: **Website Hero Tour** (dark browser frame, Web Hand cursor, Spark Burst clicks, and click zooms), **Website Light Studio** (bright canvas with light browser chrome and ripple clicks), **Website Click-Through** (dark browser frame with a Cursor Click callout badge), **Website Launch Reel** (three-scene Hero, Live Tour, and Visit URL film), or **Laptop Site Scroll** (laptop mockup with slow push and ring clicks).
3. Enter your site name in the **Address bar** field in the Inspector.
4. Open **Taps & Interactions** and click **Website Clicks** to detect clicks and add ripple rings, button highlights, and zooms. You can also place standalone **Click Ripple** or **Cursor Click** callouts from **Elements > Callouts**.
5. Open **Cursor** in the Inspector to choose **Web Hand** and pick **Spark Burst**, **Ripple**, **Ring**, or **Shockwave**.

### Crop an Android emulator recording

1. Record or import your emulator capture.
2. Select the clip and click **Crop App Screen**.
3. Check the detected phone display. Drag any handle to tighten the edges, switch between **Original** and **App Screen** to preview, and scrub the slider to check across time.
4. Click **Apply Crop**. The original file stays untouched, and you can click **Restore Original** anytime.
5. In the **Android App Screen** panel, choose a phone frame (**Android Phone**, **Pixel-style**, **Generic Android**, or **Browser**), pick a shape and shadow, run an **Auto Tap** pack (**Minimal**, **Premium**, **Focus**, or **Showcase**), and apply an **App motion** preset (**App Rise**, **Mobile Zoom**, **Float**, **Snap In**, or **Cinematic**).

### Zoom the camera onto clicks and buttons

1. Select your video clip.
2. Open **Taps & Interactions** in the right Inspector. Click **Focus on Click** to build automatic smooth zooms from captured or detected clicks, or click **Pick point** and click directly on a button inside the video to place a focus point at the playhead. Press `Esc` when finished.
3. Open **Camera** to switch modes (**Smooth Focus**, **Follow Clicks**, **Follow Cursor**, **Dynamic**, or **Manual points**) and adjust **Zoom** and **Smoothing**.

### Highlight taps on imported videos

Imported MP4, MOV, and WebM files do not carry MotionDeck's cursor log. Open **Taps & Interactions** and use one of three tools: **Detect Taps** scans the video for local UI changes and opens **Review detected taps** so you can delete false positives, nudge coordinates, and confirm real taps; **Mark path** lets you drag over the video while scrubbing or playing to draw a custom cursor path; **Add Interaction** places an editable tap ripple at the current playhead.

### Animate without keyframes

1. Select a layer (video, image, text, shape, callout, or phone frame).
2. Press `A`, or click **Animate** on the selection bar or in the Inspector.
3. Browse **Suggested**, **Entrance**, **Emphasis**, **Exit**, or **Premium**.
4. Hover a card to preview the movement, then click to apply. Adjust **Duration** and **Easing** (**Smooth**, **Snappy**, **Cinematic**, or **Spring**) at the bottom.

You can also drag a preset card onto a canvas element, or use **Copy Motion** and **Paste Motion** in the **Clip** section to reuse motion across clips.

### Build multi-scene storyboards with templates

Open **Templates** on the left and browse by category (**App Demo**, **Social**, **Showcase**, **Cinematic**, or **Quick**). Click **Use Template**; if you already have a recording in the project, MotionDeck places it into the footage slot with motion already set up.

Click **+ Scene** in the bottom strip to add more scenes. Drag scenes to reorder them, click the background with nothing selected to set **Transition in** (`Fade`, `Slide`, `Zoom`, `Blur`, or `Wipe`), and choose a scene background.

### Use After Effects tools without the dense menus

MotionDeck includes six everyday compositing features directly in the Inspector and Timeline:

| Tool | How to use it |
| --- | --- |
| 3D Tilt | Open **Transform > 3D Tilt** and click **Hero Left**, **Hero Right**, **Pitch Back**, or **Isometric**, or apply **3D Tilt In** / **3D Sway** from the Animate library. |
| Auto-Key and Easy Ease (`F9`) | Turn on **Auto-Key** in **Transform**, **Keyframes**, or the **Timeline** toolbar. Scrub forward and move, scale, rotate, or fade to write keyframes automatically. Drag yellow diamonds to retime, double-click to remove, and press `F9` to smooth selected keyframes. |
| Effects and color looks | Open **Effects & Looks** on any video, image, or frame to apply a look (**Studio Vivid**, **Warm Film**, **Crisp Tech**, **Soft Pastel**, or **Noir B&W**) or adjust **Brightness**, **Contrast**, **Saturation**, **Blur**, and **Vignette**. |
| Masks and blend modes | Crop videos or images into **Circle**, **Pill**, **Arch**, or **Diamond** masks. Camera recordings use a circular mask automatically. Change **Blend mode** (`Screen`, `Multiply`, `Overlay`, `Lighten`, or `Darken`) inside **Transform**. |
| Stagger and sequence | Select two or more layers and click **Stagger (+0.18s each)**, **Sequence (End-to-End)**, or **Match End Times** in the Inspector, or click **Stagger** on the Timeline toolbar. |
| Essential graphics | Open **Elements > Text** to add a **Badge Pill**, **Kinetic Title**, or **Lower Third** overlay, or turn on **Background pill** on any text layer. |

### Edit on the Timeline (Advanced Mode)

Switch to **Advanced** in the top bar to reveal the multi-track Timeline. Drag a clip left or right to change when it appears (hold `Shift` to ignore snapping), drag its edges to trim, and press `S` to split at the playhead (keyframes, focus points, and crop-track keyframes move to the new half automatically).

Select a video clip and open **Clip** to adjust playback speed (`0.25×` to `4×`), volume, mute, or replace the media file without losing your layout. Open **Keyframes** in the Inspector to add manual keyframes for X, Y, Scale, Rotation, Opacity, Blur, or Corner Radius. Manual keyframes override presets for that property only.

### Export your finished video

1. Click **Export** in the top right, or press `Ctrl + E` (`⌘ + E` on macOS).
2. Choose a format: MP4 (WebCodecs H.264 for sharing anywhere), WebM (web-native VP9/VP8), GIF (short silent loops), or PNG/JPG (a single frame at the current playhead).
3. Choose a size (**Match Canvas**, **720p HD**, **1080p Landscape**, **1080p Portrait**, **Square**, or **4K UHD**).
4. Set frame rate (`24`, `30`, or `60` FPS), quality, and bitrate (`12` to `20` Mbps works well for 1080p demos).
5. Turn **Export all scenes** off if you only want to render the active scene.

## Keyboard shortcuts

On macOS, MotionDeck displays `⌘` instead of `Ctrl` and `⌥` instead of `Alt`.

| Category | Shortcut | Action |
| --- | --- | --- |
| Playback | `Space` | Play or pause |
| Playback | `←` / `→` | Step one frame backward or forward |
| Playback | `Shift + ←` / `→` | Jump one second backward or forward |
| Playback | `Home` / `End` | Jump to start or end of scene |
| Editing | `Ctrl + Z` | Undo |
| Editing | `Ctrl + Shift + Z` / `Ctrl + Y` | Redo |
| Editing | `F9` | Easy Ease selected keyframes |
| Editing | `S` | Split clip at playhead |
| Editing | `Ctrl + D` | Duplicate selected layer |
| Editing | `Delete` / `Backspace` | Delete selected unlocked layers |
| Editing | `G` / `Shift + G` | Group or ungroup selection |
| Editing | `Ctrl + A` | Select all layers in scene |
| Editing | `Alt + Drag` (canvas) | Duplicate while dragging |
| Editing | `Shift + Drag` (canvas) | Lock move to horizontal/vertical, or snap rotation to 15° |
| Editing | `Ctrl + Drag` (canvas) | Turn off snap guides temporarily |
| Add and animate | `A` | Open Animate library |
| Add and animate | `T` | Add text headline |
| Add and animate | `R` | Add rectangle shape |
| Selection and view | `Ctrl + K` | Open Command Palette |
| Selection and view | `V` or `Esc` | Exit Pick or Mark tool and return to Select |
| Selection and view | `0` | Fit canvas to window |
| Selection and view | `Ctrl + Scroll` | Zoom canvas in or out |
| Selection and view | `Middle-drag` | Pan around zoomed canvas |
| Selection and view | `?` or `F1` | Open in-app user guide |
| Selection and view | `Ctrl + S` | Save project |
| Selection and view | `Ctrl + E` | Open Export dialog |

## Using MotionDeck on macOS and Linux

### macOS (Apple Silicon and Intel, macOS 11+)

MotionDeck renders `⌘` and `⌥` shortcuts automatically and selects MP4 (H.264) when recording in WKWebView. On first capture, allow MotionDeck under **System Settings > Privacy & Security > Screen Recording**, and restart the app if macOS prompts you. For global click tracking and automatic camera zooms, also turn on MotionDeck under **System Settings > Privacy & Security > Accessibility**; without Accessibility, recording still works and you can add focus points by hand or run **Detect Taps**.

Apps launched from Finder do not always inherit Homebrew's `PATH`, so MotionDeck checks `/opt/homebrew/bin/ffmpeg` and `/usr/local/bin/ffmpeg` automatically. Install FFmpeg with `brew install ffmpeg` if you import large unusual files.

### Linux (X11 and Wayland)

Global cursor and click tracking works on X11 sessions and on X11/XWayland apps under Wayland+XWayland. Pure Wayland sessions without `DISPLAY` fall back without crashing, so recording and manual focus points keep working.

Because Linux `WebKitGTK` may omit WebCodecs (`VideoEncoder`) or `getDisplayMedia` depending on the distro build, you can export GIF, PNG, or JPG directly inside the desktop app, or open MotionDeck in Chrome or Chromium for MP4 and WebM export and PipeWire portal screen capture. If you hit blank or flickering windows on certain GPU drivers, run `WEBKIT_DISABLE_DMABUF_RENDERER=1 ./MotionDeck`.

## Frequently asked questions

Does MotionDeck upload my recordings? No. Projects and media stay in local storage on your machine (OPFS in the browser and WebView).

Why did my MP4 export drop audio? When a clip's audio codec cannot decode or the environment lacks AAC or Opus encoding support, MotionDeck still exports the video and shows a warning banner. Try WebM or re-encode the source clip as MP4 (H.264 + AAC).

Can I import MKV or AVI files larger than 180 MB? The in-app converter caps around 180 MB to stay inside browser memory limits. Desktop builds with system FFmpeg installed bypass that cap. Otherwise, convert the file to MP4 first.

Why are automatic cursor zooms missing on an imported video? Imported files do not include an OS cursor log. Open **Taps & Interactions** and click **Detect Taps**, **Mark path**, or **Add Interaction**.

How does the desktop app differ from the browser version? Both share the same editor, templates, compositor, and WebCodecs export. The desktop app adds global cursor and click capture during recording (where the OS permits it) and automatic system FFmpeg detection for large unusual imports.
