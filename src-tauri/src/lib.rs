mod cursor;

use cursor::{CursorCapture, CursorSample};
use serde::Serialize;
use std::sync::Mutex;
use tauri::{Manager, State};

/// Reported to the frontend so the UI can enable/disable native-only affordances
/// instead of offering controls that silently do nothing.
#[derive(Debug, Clone, Serialize)]
pub struct NativeCapabilities {
    pub platform: String,
    pub arch: String,
    /// Global cursor + click sampling during recording.
    pub native_cursor_capture: bool,
    /// An `ffmpeg` binary was found on PATH or standard OS install locations.
    pub ffmpeg: bool,
    pub ffmpeg_path: Option<String>,
    /// Region/window capture is delegated to the OS picker in the WebView.
    pub display_media_picker: bool,
    /// Active display server / windowing backend (e.g. "win32", "quartz", "x11", "wayland", "wayland+xwayland").
    pub display_server: Option<String>,
    /// Human-readable reason or caveat for global cursor capture availability.
    pub cursor_capture_reason: Option<String>,
}

struct AppState {
    cursor: CursorCapture,
}

fn find_ffmpeg() -> Option<std::path::PathBuf> {
    if let Ok(path) = which::which("ffmpeg") {
        return Some(path);
    }
    #[cfg(target_os = "macos")]
    let candidates: &[&str] = &[
        "/opt/homebrew/bin/ffmpeg",
        "/usr/local/bin/ffmpeg",
        "/opt/local/bin/ffmpeg",
        "/usr/bin/ffmpeg",
    ];
    #[cfg(target_os = "linux")]
    let candidates: &[&str] = &[
        "/usr/bin/ffmpeg",
        "/usr/local/bin/ffmpeg",
        "/snap/bin/ffmpeg",
        "/var/lib/flatpak/exports/bin/ffmpeg",
    ];
    #[cfg(not(any(target_os = "macos", target_os = "linux")))]
    let candidates: &[&str] = &[];

    candidates
        .iter()
        .map(std::path::PathBuf::from)
        .find(|p| p.is_file())
}

fn detect_display_server() -> Option<String> {
    #[cfg(target_os = "macos")]
    {
        return Some("quartz".to_string());
    }
    #[cfg(target_os = "windows")]
    {
        return Some("win32".to_string());
    }
    #[cfg(target_os = "linux")]
    {
        let wayland = std::env::var("WAYLAND_DISPLAY")
            .map(|v| !v.trim().is_empty())
            .unwrap_or(false);
        let x11 = std::env::var("DISPLAY")
            .map(|v| !v.trim().is_empty())
            .unwrap_or(false);
        return match (wayland, x11) {
            (true, true) => Some("wayland+xwayland".to_string()),
            (true, false) => Some("wayland".to_string()),
            (false, true) => Some("x11".to_string()),
            (false, false) => std::env::var("XDG_SESSION_TYPE")
                .ok()
                .map(|v| v.trim().to_lowercase())
                .filter(|v| !v.is_empty()),
        };
    }
    #[cfg(not(any(target_os = "macos", target_os = "windows", target_os = "linux")))]
    {
        None
    }
}

#[cfg(target_os = "macos")]
fn macos_accessibility_trusted() -> bool {
    #[link(name = "ApplicationServices", kind = "framework")]
    extern "C" {
        fn AXIsProcessTrusted() -> u8;
    }
    unsafe { AXIsProcessTrusted() != 0 }
}

fn probe_cursor_capture(display_server: Option<&str>) -> (bool, Option<String>) {
    #[cfg(target_os = "macos")]
    {
        let _ = display_server;
        if !macos_accessibility_trusted() {
            return (
                false,
                Some("Enable Accessibility for MotionDeck in System Settings → Privacy & Security → Accessibility for automatic click tracking. Manual focus points still work.".into()),
            );
        }
        if CursorCapture::is_available() {
            return (true, None);
        }
        return (
            false,
            Some("Global cursor tracking is unavailable in this macOS session. Manual focus points still work.".into()),
        );
    }
    #[cfg(target_os = "linux")]
    {
        let has_display = std::env::var("DISPLAY")
            .map(|v| !v.trim().is_empty())
            .unwrap_or(false);
        if display_server == Some("wayland") || !has_display {
            return (
                false,
                Some("Global cursor tracking on Linux requires an X11 or XWayland session. Recording and manual focus points still work on Wayland.".into()),
            );
        }
        if !CursorCapture::is_available() {
            return (
                false,
                Some("Could not connect to the X11 display for global cursor tracking. Manual focus points still work.".into()),
            );
        }
        if display_server == Some("wayland+xwayland") {
            return (
                true,
                Some("Running under Wayland (XWayland): global cursor tracking may only detect X11/XWayland apps. Use an X11 session or manual focus points for native Wayland windows.".into()),
            );
        }
        return (true, None);
    }
    #[cfg(not(any(target_os = "macos", target_os = "linux")))]
    {
        let _ = display_server;
        if CursorCapture::is_available() {
            (true, None)
        } else {
            (
                false,
                Some("Global cursor tracking is unavailable on this system. Manual focus points still work.".into()),
            )
        }
    }
}

#[tauri::command]
fn native_capabilities() -> NativeCapabilities {
    let ffmpeg_path = find_ffmpeg().map(|p| p.to_string_lossy().to_string());
    let display_server = detect_display_server();
    let (native_cursor_capture, cursor_capture_reason) =
        probe_cursor_capture(display_server.as_deref());
    NativeCapabilities {
        platform: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
        native_cursor_capture,
        ffmpeg: ffmpeg_path.is_some(),
        ffmpeg_path,
        display_media_picker: true,
        display_server,
        cursor_capture_reason,
    }
}

#[tauri::command]
fn start_cursor_capture(state: State<'_, Mutex<AppState>>, hz: Option<u32>) -> Result<bool, String> {
    let state = state.lock().map_err(|e| e.to_string())?;
    Ok(state.cursor.start(hz.unwrap_or(120)))
}

#[tauri::command]
fn stop_cursor_capture(state: State<'_, Mutex<AppState>>) -> Result<Vec<CursorSample>, String> {
    let state = state.lock().map_err(|e| e.to_string())?;
    Ok(state.cursor.stop())
}

#[tauri::command]
fn cursor_position() -> (i32, i32) {
    CursorCapture::position()
}

#[tauri::command]
fn cursor_left_down() -> bool {
    CursorCapture::left_down()
}

/// Only files the app just wrote under the OS temp directory may be remuxed.
fn path_is_temp_media(path: &str) -> bool {
    if path.contains('\0') {
        return false;
    }
    let p = std::path::Path::new(path);
    if p.components()
        .any(|c| matches!(c, std::path::Component::ParentDir))
    {
        return false;
    }
    let Some(parent_intent) = p.parent() else {
        return false;
    };
    let Ok(temp) = std::env::temp_dir().canonicalize() else {
        return false;
    };
    let Ok(parent) = parent_intent.canonicalize() else {
        return false;
    };
    let name = p.file_name().and_then(|n| n.to_str()).unwrap_or("");
    if !parent.starts_with(&temp) || !name.starts_with("motiondeck-") || name.starts_with('-') {
        return false;
    }
    // For existing input files, verify canonical target cannot escape temp via symlinks.
    if p.exists() {
        let Ok(canon) = p.canonicalize() else {
            return false;
        };
        if !canon.starts_with(&temp) {
            return false;
        }
    }
    true
}

fn new_ffmpeg_command(ffmpeg: &std::path::Path) -> std::process::Command {
    let mut cmd = std::process::Command::new(ffmpeg);
    cmd.stdin(std::process::Stdio::null());
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        // CREATE_NO_WINDOW prevents a console window flash on Windows desktop builds.
        cmd.creation_flags(0x08000000);
    }
    cmd
}

#[tauri::command]
async fn remux_video_file(input_path: String, output_path: String) -> Result<(), String> {
    if !path_is_temp_media(&input_path) || !path_is_temp_media(&output_path) {
        return Err("Conversion is limited to MotionDeck temporary files.".into());
    }
    let ffmpeg = find_ffmpeg().ok_or_else(|| {
        "FFmpeg was not found. MotionDeck will try its built-in converter instead.".to_string()
    })?;

    tauri::async_runtime::spawn_blocking(move || {
        // Prefer lossless remux when codecs fit in MP4.
        let copy_ok = new_ffmpeg_command(&ffmpeg)
            .args([
                "-y",
                "-i",
                &input_path,
                "-c",
                "copy",
                "-movflags",
                "+faststart",
                &output_path,
            ])
            .status()
            .map_err(|e| format!("FFmpeg remux failed to start: {e}"))?
            .success();

        if copy_ok && std::path::Path::new(&output_path).is_file() {
            let meta = std::fs::metadata(&output_path).map_err(|e| e.to_string())?;
            if meta.len() > 1024 {
                return Ok(());
            }
        }

        let _ = std::fs::remove_file(&output_path);

        let encode_ok = new_ffmpeg_command(&ffmpeg)
            .args([
                "-y",
                "-i",
                &input_path,
                "-c:v",
                "libx264",
                "-preset",
                "veryfast",
                "-crf",
                "20",
                "-pix_fmt",
                "yuv420p",
                "-c:a",
                "aac",
                "-b:a",
                "192k",
                "-movflags",
                "+faststart",
                &output_path,
            ])
            .status()
            .map_err(|e| format!("FFmpeg transcode failed to start: {e}"))?
            .success();

        if !encode_ok || !std::path::Path::new(&output_path).is_file() {
            return Err(
                "FFmpeg could not convert this file. Export as MP4 (H.264 + AAC) from your capture tool."
                    .into(),
            );
        }
        Ok(())
    })
    .await
    .map_err(|e| format!("FFmpeg task failed: {e}"))?
}

/// Keeps the floating recording controls above the user's application without
/// stealing focus from it.
#[tauri::command]
fn set_overlay_mode(window: tauri::WebviewWindow, enabled: bool) -> Result<(), String> {
    window.set_always_on_top(enabled).map_err(|e| e.to_string())?;
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            app.manage(Mutex::new(AppState {
                cursor: CursorCapture::new(),
            }));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            native_capabilities,
            start_cursor_capture,
            stop_cursor_capture,
            cursor_position,
            cursor_left_down,
            set_overlay_mode,
            remux_video_file
        ])
        .run(tauri::generate_context!())
        .expect("error while running MotionDeck");
}
