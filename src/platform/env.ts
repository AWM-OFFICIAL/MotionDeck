/**
 * Runtime capability detection.
 *
 * MotionDeck runs identically in a browser dev server and inside the Tauri WebView.
 * Native-only powers (global cursor sampling, filesystem export targets) are detected
 * here and surfaced to the UI so unsupported controls are disabled with an explanation
 * rather than failing silently.
 */

export type PlatformId = 'macos' | 'linux' | 'windows';

export interface Capabilities {
  /** Running inside the Tauri desktop shell. */
  isDesktop: boolean;
  platform: string;
  /** `getDisplayMedia`: screen, window, and monitor capture. */
  screenCapture: boolean;
  /** Browsers gate system audio capture; Chromium on desktop OSes supports it. */
  systemAudio: boolean;
  microphone: boolean;
  camera: boolean;
  /** WebCodecs hardware/software H.264/VP9 encoding for video export. */
  webCodecs: boolean;
  /** Global cursor + click sampling outside the app window. */
  nativeCursorCapture: boolean;
  /** Active display server reported by the desktop shell (e.g. win32, quartz, x11, wayland). */
  displayServer?: string;
  /** Human-readable reason or caveat for global cursor capture availability. */
  cursorCaptureReason?: string;
  /** Origin Private File System for the local media vault. */
  opfs: boolean;
  ffmpeg: boolean;
  ffmpegPath?: string;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: unknown;
  }
}

export const isTauri = (): boolean =>
  typeof window !== 'undefined' && window.__TAURI_INTERNALS__ !== undefined;

let cached: Capabilities | null = null;

export function detectPlatformFromUserAgent(ua?: string): PlatformId {
  const agent = ua ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (/Mac|Macintosh|MacIntel|MacPPC|Mac68K/i.test(agent)) return 'macos';
  if (/Linux|X11/i.test(agent)) return 'linux';
  return 'windows';
}

export function detectSystemAudioSupport(ua?: string): boolean {
  // There is no feature query for system audio; Chromium-family desktop engines
  // (Chrome, Chromium, Edge) support tab/system audio capture via getDisplayMedia,
  // while Safari/WKWebView, WebKitGTK, and Firefox silently drop the track.
  const agent = ua ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  if (!agent) return false;
  const chromium = /Chrome|Chromium|Edg\//.test(agent);
  const desktop = /Windows|Macintosh|Mac OS X|Linux|X11|CrOS/i.test(agent) && !/Android/i.test(agent);
  return chromium && desktop;
}

export function isMacPlatform(platformOverride?: string): boolean {
  const p = (platformOverride ?? cached?.platform ?? detectPlatformFromUserAgent()).toLowerCase();
  return p === 'macos' || p === 'darwin';
}

export function modKeyLabel(platformOverride?: string): '⌘' | 'Ctrl' {
  return isMacPlatform(platformOverride) ? '⌘' : 'Ctrl';
}

export function formatShortcut(shortcut: string, platformOverride?: string): string {
  if (!isMacPlatform(platformOverride)) return shortcut;
  return shortcut.replace(/\bCtrl\b/g, '⌘').replace(/\bAlt\b/g, '⌥');
}

async function detectSystemAudio(): Promise<boolean> {
  return detectSystemAudioSupport();
}

export async function detectCapabilities(): Promise<Capabilities> {
  if (cached) return cached;

  const md = typeof navigator !== 'undefined' ? navigator.mediaDevices : undefined;
  const base: Capabilities = {
    isDesktop: isTauri(),
    platform: detectPlatformFromUserAgent(),
    screenCapture: typeof md?.getDisplayMedia === 'function',
    systemAudio: await detectSystemAudio(),
    microphone: typeof md?.getUserMedia === 'function',
    camera: typeof md?.getUserMedia === 'function',
    webCodecs: typeof globalThis.VideoEncoder === 'function',
    nativeCursorCapture: false,
    opfs: typeof navigator?.storage?.getDirectory === 'function',
    ffmpeg: false,
  };

  if (base.isDesktop) {
    try {
      const { invoke } = await import('@tauri-apps/api/core');
      const native = await invoke<{
        platform: string;
        native_cursor_capture: boolean;
        ffmpeg: boolean;
        ffmpeg_path?: string | null;
        display_server?: string | null;
        cursor_capture_reason?: string | null;
      }>('native_capabilities');
      base.platform = native.platform;
      base.nativeCursorCapture = native.native_cursor_capture;
      base.ffmpeg = native.ffmpeg;
      base.ffmpegPath = native.ffmpeg_path ?? undefined;
      base.displayServer = native.display_server ?? undefined;
      base.cursorCaptureReason = native.cursor_capture_reason ?? undefined;
    } catch (err) {
      console.warn('[MotionDeck] native capability probe failed', err);
    }
  }

  cached = base;
  return base;
}

/** Synchronous read for render paths. Returns null until `detectCapabilities` resolves. */
export const peekCapabilities = (): Capabilities | null => cached;

export function isEncoderConfigSupported(): boolean {
  return typeof globalThis.VideoEncoder === 'function';
}
