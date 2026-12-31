/**
 * Visual easing and velocity curve editor for keyframed layers.
 * Plots `ease(easing, t)` over [0, 1] with one-click preset updates and keyframe jump chips.
 */

import { useMemo } from 'react';
import clsx from 'clsx';
import { EASINGS, type EasingName, type Layer } from '../core/types';
import { ease } from '../core/easing';
import { useEditor } from '../state/editorStore';

const WIDTH = 228;
const HEIGHT = 82;
const PAD_X = 12;
const PAD_Y = 14;

const EASING_LABELS: Record<EasingName, string> = {
  linear: 'Linear',
  easeIn: 'Ease In',
  easeOut: 'Ease Out',
  easeInOut: 'Easy Ease',
  smooth: 'Smooth',
  spring: 'Spring',
  elastic: 'Elastic',
  bounce: 'Bounce',
};

export function GraphCurveEditor({ layer }: { layer: Layer }) {
  const setPlayhead = useEditor((s) => s.setPlayhead);
  const updateKeyframeEasing = useEditor((s) => s.updateKeyframeEasing);
  const showToast = useEditor((s) => s.showToast);

  const keyframeEntries = useMemo(() => {
    const out: { property: keyof Layer['keyframes']; id: string; time: number; easing: EasingName }[] = [];
    for (const [prop, track] of Object.entries(layer.keyframes)) {
      if (!track) continue;
      for (const kf of track) {
        out.push({
          property: prop as keyof Layer['keyframes'],
          id: kf.id,
          time: kf.time,
          easing: kf.easing,
        });
      }
    }
    return out.sort((a, b) => a.time - b.time);
  }, [layer.keyframes]);

  const activeEasing: EasingName = keyframeEntries[0]?.easing ?? 'easeInOut';

  const { curvePath, velocityPath } = useMemo(() => {
    const plotW = WIDTH - PAD_X * 2;
    const plotH = HEIGHT - PAD_Y * 2;
    const steps = 48;
    const pts: { x: number; y: number; v: number }[] = [];
    let maxV = 0.01;
    let prev = ease(activeEasing, 0);

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const val = ease(activeEasing, t);
      const speed = Math.abs(val - prev) * steps;
      if (i > 0 && speed > maxV) maxV = speed;
      prev = val;
      pts.push({
        x: PAD_X + t * plotW,
        y: PAD_Y + (1 - Math.max(-0.22, Math.min(1.22, val))) * plotH,
        v: i === 0 ? 0 : speed,
      });
    }

    const curve = pts
      .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');

    const baseLine = PAD_Y + plotH;
    const velTop = pts
      .map((p, i) => {
        const vy = baseLine - Math.min(1, p.v / Math.max(maxV, 1.5)) * plotH * 0.65;
        return `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${vy.toFixed(1)}`;
      })
      .join(' ');
    const velocity = `${velTop} L ${(PAD_X + plotW).toFixed(1)} ${baseLine.toFixed(1)} L ${PAD_X.toFixed(1)} ${baseLine.toFixed(1)} Z`;

    return { curvePath: curve, velocityPath: velocity };
  }, [activeEasing]);

  const applyToAll = (easing: EasingName) => {
    if (keyframeEntries.length === 0) return;
    for (const kf of keyframeEntries) {
      updateKeyframeEasing(layer.id, kf.property, kf.id, easing);
    }
    showToast(`Applied ${EASING_LABELS[easing]} to ${keyframeEntries.length} keyframe${keyframeEntries.length === 1 ? '' : 's'}.`, 'success');
  };

  return (
    <div className="space-y-2 rounded-[9px] border border-[var(--color-ink-700)] bg-[var(--color-ink-900)] p-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold text-[var(--color-ink-200)]">Graph curve</span>
        <span className="text-[10.5px] text-[var(--color-ink-400)]">{EASING_LABELS[activeEasing]}</span>
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="block w-full rounded-[6px] border border-white/[0.06] bg-[var(--color-ink-950)]"
        role="img"
        aria-label={`${EASING_LABELS[activeEasing]} easing and speed curve`}
      >
        {/* Reference bounds */}
        <line x1={PAD_X} y1={PAD_Y} x2={WIDTH - PAD_X} y2={PAD_Y} stroke="rgba(255,255,255,0.08)" strokeDasharray="2 3" />
        <line x1={PAD_X} y1={HEIGHT / 2} x2={WIDTH - PAD_X} y2={HEIGHT / 2} stroke="rgba(255,255,255,0.05)" />
        <line x1={PAD_X} y1={HEIGHT - PAD_Y} x2={WIDTH - PAD_X} y2={HEIGHT - PAD_Y} stroke="rgba(255,255,255,0.08)" strokeDasharray="2 3" />
        {/* Velocity area fill */}
        <path d={velocityPath} fill="rgba(34,211,238,0.12)" />
        {/* Easing curve */}
        <path d={curvePath} fill="none" stroke="var(--color-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Endpoints */}
        <circle cx={PAD_X} cy={HEIGHT - PAD_Y} r="3" fill="var(--color-ink-50)" stroke="var(--color-accent)" strokeWidth="1.5" />
        <circle cx={WIDTH - PAD_X} cy={PAD_Y} r="3" fill="var(--color-ink-50)" stroke="var(--color-accent)" strokeWidth="1.5" />
      </svg>

      <div className="flex flex-wrap gap-1">
        {EASINGS.map((easing) => (
          <button
            key={easing}
            type="button"
            disabled={keyframeEntries.length === 0}
            onClick={() => applyToAll(easing)}
            className={clsx(
              'rounded-[5px] border px-1.5 py-0.5 text-[10.5px] transition-colors disabled:pointer-events-none disabled:opacity-40',
              activeEasing === easing
                ? 'border-[rgba(34,211,238,0.5)] bg-[rgba(34,211,238,0.12)] text-[var(--color-accent)]'
                : 'border-[var(--color-ink-700)] text-[var(--color-ink-300)] hover:border-[var(--color-ink-500)] hover:text-white',
            )}
          >
            {EASING_LABELS[easing]}
          </button>
        ))}
      </div>

      {keyframeEntries.length > 0 && (
        <div className="flex flex-wrap gap-1 border-t border-white/[0.06] pt-2">
          {keyframeEntries.slice(0, 12).map((kf) => (
            <button
              key={kf.id}
              type="button"
              onClick={() => setPlayhead(layer.start + kf.time)}
              className="tabular rounded-[4px] bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-[var(--color-ink-300)] transition-colors hover:bg-[rgba(34,211,238,0.15)] hover:text-[var(--color-accent)]"
              title={`Jump to ${kf.property} keyframe at ${(layer.start + kf.time).toFixed(2)}s`}
            >
              {kf.property} {(layer.start + kf.time).toFixed(1)}s
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
