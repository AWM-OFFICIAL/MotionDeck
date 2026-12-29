import { describe, expect, it } from 'vitest';
import {
  TEMPLATE_CATEGORIES,
  TEMPLATES,
  applyTemplate,
  templatesByCategory,
} from '../../library/templates';
import { AUTO_TAP_PACKS, buildAutoTapPack, createManualCursorClick, createManualTap } from '../../library/autoTap';
import { COMPOSITION_PRESETS } from '../../library/autoDesign';
import { createCalloutLayer, createProject, createVideoLayer } from '../defaults';
import { cropPresetRect } from '../appScreen';
import { CLICK_EFFECT_OPTIONS, CURSOR_STYLE_OPTIONS } from '../../render/cursor';

describe('website showcases & click animations', () => {
  it('exposes a website category with 5 showcase templates that carry existing footage', () => {
    expect(TEMPLATE_CATEGORIES[0]?.id).toBe('website');
    const websiteTemplates = templatesByCategory('website');
    expect(websiteTemplates).toHaveLength(5);

    const clip = createVideoLayer('asset-web', { duration: 10 });
    const base = createProject('Web Demo');
    base.scenes[0].layers.push(clip);

    for (const template of websiteTemplates) {
      const result = applyTemplate(template, { scenes: base.scenes, canvas: base.canvas }, {
        url: 'motiondeck.app',
        title: 'Launch Day',
        cta: 'Get Started',
      });
      expect(result.scenes.length).toBeGreaterThan(0);
      const hasVideo = result.scenes.some((s) => s.layers.some((l) => l.type === 'video'));
      expect(hasVideo).toBe(true);
    }

    expect(TEMPLATES.length).toBeGreaterThanOrEqual(25);
  });

  it('builds animated clickRipple callouts and camera focus points for webClick pack', () => {
    const clip = createVideoLayer('asset-web', { duration: 8 });
    const events = [
      { t: 1.0, x: 0.4, y: 0.5, down: true, button: 1 },
      { t: 4.0, x: 0.7, y: 0.3, down: true, button: 1 },
    ];
    expect(AUTO_TAP_PACKS[0]?.id).toBe('webClick');

    const result = buildAutoTapPack(clip, events, 'webClick', { width: 1280, height: 720 });
    const ripples = result.layers.filter((l) => l.type === 'callout' && l.callout === 'clickRipple');
    const highlights = result.layers.filter((l) => l.type === 'callout' && l.callout === 'highlight');
    expect(ripples).toHaveLength(2);
    expect(highlights).toHaveLength(2);
    expect(result.focusPoints).toHaveLength(2);
    expect(result.focusPoints[0]?.coordinateSpace).toBe('crop');
  });

  it('creates valid defaults for clickRipple and cursorClick callouts', () => {
    const ripple = createCalloutLayer('clickRipple');
    expect(ripple.callout).toBe('clickRipple');
    expect(ripple.dim).toBe(0);
    expect(ripple.duration).toBeCloseTo(1.0);

    const cursorClick = createCalloutLayer('cursorClick');
    expect(cursorClick.callout).toBe('cursorClick');
    expect(cursorClick.dim).toBe(0);
    expect(cursorClick.duration).toBeCloseTo(1.6);

    const manualRipple = createManualTap('vid-1', { x: 20, y: 30 }, 1.2, 0);
    expect(manualRipple.callout).toBe('clickRipple');
    expect(manualRipple.attachToLayerId).toBe('vid-1');

    const manualCursor = createManualCursorClick('vid-1', { x: 20, y: 30 }, 2.0, 0, 'Sign Up');
    expect(manualCursor.callout).toBe('cursorClick');
    expect(manualCursor.label).toBe('Sign Up');
    expect(manualCursor.attachToLayerId).toBe('vid-1');
  });

  it('adds Web Hand cursor style, Spark Burst click effect, and website compositions', () => {
    expect(CURSOR_STYLE_OPTIONS.some((o) => o.id === 'pointer')).toBe(true);
    expect(CLICK_EFFECT_OPTIONS.some((o) => o.id === 'burst')).toBe(true);
    expect(COMPOSITION_PRESETS.some((p) => p.id === 'website-light')).toBe(true);
    expect(COMPOSITION_PRESETS.some((p) => p.id === 'website-click-focus')).toBe(true);
  });

  it('computes a valid 16:9 crop for websiteWide', () => {
    const rect = cropPresetRect('websiteWide');
    expect(rect.width).toBeGreaterThan(0.5);
    expect(rect.height).toBeGreaterThan(0.3);
    expect(rect.width / rect.height).toBeCloseTo(16 / 9, 2);
  });
});
