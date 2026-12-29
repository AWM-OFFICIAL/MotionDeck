import { describe, expect, it } from 'vitest';
import {
  detectPlatformFromUserAgent,
  detectSystemAudioSupport,
  formatShortcut,
  isMacPlatform,
  modKeyLabel,
} from '../../platform/env';
import { pickRecorderMimeType } from '../../platform/recorder';

const MAC_CHROME_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const MAC_SAFARI_UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const LINUX_CHROME_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const LINUX_WEBKIT_UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15';
const WIN_EDGE_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';
const LINUX_FIREFOX_UA =
  'Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0';
const ANDROID_CHROME_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

describe('cross-platform env helpers', () => {
  it('detects macOS, Linux, and Windows from user agents', () => {
    expect(detectPlatformFromUserAgent(MAC_CHROME_UA)).toBe('macos');
    expect(detectPlatformFromUserAgent(MAC_SAFARI_UA)).toBe('macos');
    expect(detectPlatformFromUserAgent(LINUX_CHROME_UA)).toBe('linux');
    expect(detectPlatformFromUserAgent(LINUX_WEBKIT_UA)).toBe('linux');
    expect(detectPlatformFromUserAgent(WIN_EDGE_UA)).toBe('windows');
  });

  it('reports system audio support for desktop Chromium engines only', () => {
    expect(detectSystemAudioSupport(WIN_EDGE_UA)).toBe(true);
    expect(detectSystemAudioSupport(MAC_CHROME_UA)).toBe(true);
    expect(detectSystemAudioSupport(LINUX_CHROME_UA)).toBe(true);
    expect(detectSystemAudioSupport(MAC_SAFARI_UA)).toBe(false);
    expect(detectSystemAudioSupport(LINUX_WEBKIT_UA)).toBe(false);
    expect(detectSystemAudioSupport(LINUX_FIREFOX_UA)).toBe(false);
    expect(detectSystemAudioSupport(ANDROID_CHROME_UA)).toBe(false);
    expect(detectSystemAudioSupport('')).toBe(false);
  });

  it('formats modifier labels natively for macOS vs Windows/Linux', () => {
    expect(isMacPlatform('macos')).toBe(true);
    expect(isMacPlatform('darwin')).toBe(true);
    expect(isMacPlatform('linux')).toBe(false);
    expect(isMacPlatform('windows')).toBe(false);

    expect(modKeyLabel('macos')).toBe('⌘');
    expect(modKeyLabel('linux')).toBe('Ctrl');
    expect(modKeyLabel('windows')).toBe('Ctrl');

    expect(formatShortcut('Ctrl+Shift+Z', 'macos')).toBe('⌘+Shift+Z');
    expect(formatShortcut('Ctrl + E', 'macos')).toBe('⌘ + E');
    expect(formatShortcut('Alt + Drag', 'macos')).toBe('⌥ + Drag');
    expect(formatShortcut('Ctrl+Shift+Z', 'linux')).toBe('Ctrl+Shift+Z');
    expect(formatShortcut('Ctrl + E', 'windows')).toBe('Ctrl + E');
  });
});

describe('pickRecorderMimeType', () => {
  it('prefers MP4 on macOS', () => {
    const supported = new Set([
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm',
    ]);
    expect(pickRecorderMimeType((t) => supported.has(t), 'macos')).toBe('video/mp4');
  });

  it('prefers WebM VP9 on Linux and Windows', () => {
    const supported = new Set([
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/webm;codecs=vp9,opus',
      'video/webm',
    ]);
    expect(pickRecorderMimeType((t) => supported.has(t), 'linux')).toBe('video/webm;codecs=vp9,opus');
    expect(pickRecorderMimeType((t) => supported.has(t), 'windows')).toBe('video/webm;codecs=vp9,opus');
  });

  it('falls back to empty string when no candidate is supported', () => {
    expect(pickRecorderMimeType(() => false, 'macos')).toBe('');
    expect(pickRecorderMimeType(() => false, 'linux')).toBe('');
  });
});
