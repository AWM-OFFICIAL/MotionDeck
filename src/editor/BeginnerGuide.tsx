/**
 * Beginner guides — how to use MotionDeck without reading a manual.
 *
 * Three surfaces:
 *  1. Help dialog (accessible from Welcome, Home, Top Bar, and ?)
 *  2. Live 4-step progress strip under the top bar (dismissible)
 *  3. Empty-canvas coach when the scene has no layers yet
 */

import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { useEditor } from '../state/editorStore';
import { formatShortcut } from '../platform/env';
import { Button, Dialog, TextInput } from '../ui/primitives';
import {
  IconCheck,
  IconHelp,
  IconImport,
  IconRecord,
  IconSparkle,
  IconTemplates,
  IconText,
} from '../ui/icons';

const TIP_KEY = 'motiondeck.beginnerTipsDismissed';
const GUIDE_SEEN_KEY = 'motiondeck.beginnerGuideSeen';

export const WORKFLOW_STEPS = [
  {
    id: 'record',
    title: 'Record or import',
    body: 'Open Create on the left. Record your screen, or drop in an existing MP4, MOV, or WebM.',
  },
  {
    id: 'arrange',
    title: 'Select & style',
    body: 'Click your clip on the canvas and press Make It Beautiful for framing, shadows, and a calm stage.',
  },
  {
    id: 'animate',
    title: 'Animate in one click',
    body: 'Press A to open the Animate library. Pick Fade, Rise, or Smooth Zoom — no keyframes needed.',
  },
  {
    id: 'preview',
    title: 'Preview & export',
    body: 'Press Space to play or scrub right under the canvas. When ready, hit Export in the top right.',
  },
] as const;

const WORKSPACE_ZONES = [
  {
    title: 'Left Sidebar',
    body: 'Switch between Create (record/import), Templates (ready-made layouts), Elements (text, shapes, callouts & Layers), and Project (media bin & scenes).',
  },
  {
    title: 'Center Stage & Scrubber',
    body: 'Click to select, drag to move with snap guides, pull corners to resize, and drag the top circle to rotate. Play, loop, scrub, and zoom right below.',
  },
  {
    title: 'Right Inspector',
    body: 'Shows controls for whatever is selected — or scene background & transitions when nothing is selected. Start at the top with one-click actions.',
  },
  {
    title: 'Quick vs Advanced Mode',
    body: 'Quick Mode keeps the editor calm with a scrubber and preset controls. Switch to Advanced in the top bar for the full multi-track Timeline and keyframes.',
  },
] as const;

export const SHORTCUT_GROUPS: { title: string; items: { keys: string; action: string }[] }[] = [
  {
    title: 'Playback',
    items: [
      { keys: 'Space', action: 'Play / pause' },
      { keys: '← / →', action: 'Step 1 frame' },
      { keys: 'Shift + ← / →', action: 'Jump 1 second' },
      { keys: 'Home / End', action: 'Start / end of scene' },
    ],
  },
  {
    title: 'Editing',
    items: [
      { keys: 'Ctrl + Z', action: 'Undo' },
      { keys: 'Ctrl + Shift + Z', action: 'Redo' },
      { keys: 'F9', action: 'Easy Ease keyframes' },
      { keys: 'S', action: 'Split clip at playhead' },
      { keys: 'Ctrl + D', action: 'Duplicate layer' },
      { keys: 'G / Shift + G', action: 'Group / ungroup' },
      { keys: 'Delete', action: 'Delete unlocked selection' },
    ],
  },
  {
    title: 'Add Elements',
    items: [
      { keys: 'A', action: 'Open Animate library' },
      { keys: 'T', action: 'Add text headline' },
      { keys: 'R', action: 'Add rectangle shape' },
      { keys: 'Ctrl + Shift + R', action: 'Record screen' },
    ],
  },
  {
    title: 'View & Project',
    items: [
      { keys: 'V / Esc', action: 'Exit tool & return to Select' },
      { keys: '0', action: 'Fit canvas to window' },
      { keys: 'Ctrl + K', action: 'Open Command Palette' },
      { keys: 'Ctrl + S', action: 'Save project' },
      { keys: 'Ctrl + E', action: 'Export video' },
      { keys: '?', action: 'Open User Guide' },
    ],
  },
];

export const HOW_TO: { title: string; steps: string[] }[] = [
  {
    title: 'Showcase a website with click animations',
    steps: [
      'Record your browser window or import a site walkthrough (use Crop App Screen → 16:9 Website if needed).',
      'Open Templates → Website Showcases and pick Website Hero Tour, Light Studio, Click-Through, Launch Reel, or Laptop Site Scroll.',
      'Edit the Address bar URL in the Inspector to display your website name.',
      'Open Taps & Interactions → Website Clicks to add auto-detected click ripples, highlights, and zooms — or add Cursor Click / Click Ripple from Elements → Callouts.',
      'Under Cursor, choose Web Hand style and Spark Burst click effects.',
    ],
  },
  {
    title: 'Use After Effects-style tools without the complexity',
    steps: [
      'Turn on Auto-Key in Transform or the Timeline toolbar, scrub forward, and move/scale/rotate — MotionDeck writes keyframes automatically.',
      'Press F9 (or Easy Ease) to smooth selected keyframes, and drag yellow diamonds on the Timeline to retime them.',
      'Open Transform → 3D Tilt for Hero Left, Hero Right, Pitch Back, or Isometric perspective, or switch Blend mode (Screen, Multiply, Overlay).',
      'Open Effects & Looks for one-click Color Looks (Studio Vivid, Warm Film, Noir B&W), sliders, and Circle/Pill/Arch/Diamond masks.',
      'Select 2+ layers and click Stagger, Sequence, or Match End Times in the Inspector for instant cascading choreography.',
    ],
  },
  {
    title: 'Make a clip look great in one click',
    steps: [
      'Click your recording on the canvas to select it.',
      'In the right Inspector, click Make It Beautiful.',
      'MotionDeck frames the footage, rounds corners, adds a shadow, picks a calm background, and adds gentle motion.',
      'Try the Composition chips right below to switch between Floating App, Browser Showcase, Phone Showcase, or Split Screen.',
    ],
  },
  {
    title: 'Crop an Android emulator recording',
    steps: [
      'Record or import your emulator session.',
      'Select the recording, then click Crop App Screen in the Inspector.',
      'Review the detected phone display — drag handles if needed and toggle Original / App Screen to check.',
      'Click Apply Crop. The Android App Screen panel appears with Phone Frames, Auto Tap, Shadows, and App Motion.',
      'Your original file stays untouched — click Restore Original anytime.',
    ],
  },
  {
    title: 'Zoom the camera onto a UI button',
    steps: [
      'Select your screen recording and expand Taps & Interactions in the Inspector.',
      'Click Focus on Click to build automatic smooth zooms from captured or detected clicks.',
      'Or click Pick point, then click directly on the button inside the video to add a focus point at the playhead.',
      'Adjust Zoom and Smoothing inside the Camera section.',
    ],
  },
  {
    title: 'Detect & highlight taps on imported videos',
    steps: [
      'Imported MP4/MOV/WebM files do not include an OS cursor log.',
      'Select the clip and open Taps & Interactions in the Inspector.',
      'Click Detect Taps to scan for UI changes, then review and confirm the guesses in the dialog.',
      'Or use Mark path to drag your own cursor path, or Add Interaction to drop a tap ripple directly.',
    ],
  },
  {
    title: 'Animate without keyframes',
    steps: [
      'Select any layer on the canvas or in Elements → Layers.',
      'Click Animate (or press A).',
      'Browse Suggested, Entrance, Emphasis, Exit, or Premium.',
      'Hover any card to preview, then click to apply — or drag it directly onto a canvas element.',
    ],
  },
  {
    title: 'Move, resize & snap on the canvas',
    steps: [
      'Click any element to select it — cyan guides appear when aligned to center or other layers.',
      'Drag corners to resize. Drag the circle handle above to rotate.',
      'Hold Shift while dragging to lock horizontal/vertical movement or snap rotation to 15°.',
      `Hold ${formatShortcut('Ctrl')} while dragging to turn off snapping temporarily, or press 0 to fit the canvas.`,
    ],
  },
  {
    title: 'Use a template & build scenes',
    steps: [
      'Open Templates on the left and pick a look like Clean App Demo or Social Vertical.',
      'Your existing recording drops into the footage slot with motion already applied.',
      'Use + Scene in the bottom strip to add Intro or Call-to-Action scenes, and click a scene background to set transitions.',
    ],
  },
  {
    title: 'Export a crisp MP4, WebM, GIF, or still',
    steps: [
      `Click Export in the top right (or press ${formatShortcut('Ctrl + E')}).`,
      'Choose MP4 for sharing anywhere, WebM for web, GIF for short silent loops, or PNG/JPG for a frame at the playhead.',
      'Pick a size (Match Canvas, 720p, 1080p, Portrait, Square, or 4K) and click Export.',
    ],
  },
];

/* ------------------------------------------------------------------ dialog */

interface GuideDialogProps {
  open: boolean;
  onClose: () => void;
  onRecord?: () => void;
  onImport?: () => void;
  onTemplates?: () => void;
}

export function BeginnerGuideDialog({
  open,
  onClose,
  onRecord,
  onImport,
  onTemplates,
}: GuideDialogProps) {
  const [tab, setTab] = useState<'flow' | 'workspace' | 'howto' | 'keys'>('flow');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) {
      try {
        localStorage.setItem(GUIDE_SEEN_KEY, '1');
      } catch {
        /* ignore */
      }
    } else {
      setQuery('');
    }
  }, [open]);

  const filteredRecipes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return HOW_TO;
    return HOW_TO.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.steps.some((step) => step.toLowerCase().includes(q)),
    );
  }, [query]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="MotionDeck User Guide"
      description="Record. Arrange. Animate. Done."
      width={640}
      footer={<Button variant="primary" onClick={onClose}>Got it</Button>}
    >
      <div className="mb-4 flex gap-1 rounded-[8px] border border-white/8 bg-white/[0.03] p-0.5">
        {(
          [
            ['flow', 'Quick Start'],
            ['workspace', 'Workspace'],
            ['howto', 'Recipes'],
            ['keys', 'Shortcuts'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={clsx(
              'flex-1 rounded-[6px] py-1.5 text-[12px] font-medium transition-colors',
              tab === id
                ? 'bg-[var(--color-accent)] text-[#04222b]'
                : 'text-[var(--color-ink-300)] hover:text-white',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'flow' && (
        <div className="space-y-4">
          <ol className="space-y-3">
            {WORKFLOW_STEPS.map((step, i) => (
              <li
                key={step.id}
                className="flex gap-3 rounded-[10px] border border-white/[0.06] bg-white/[0.02] p-3"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[rgba(34,211,238,0.15)] text-[12px] font-semibold text-[var(--color-accent)]">
                  {i + 1}
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-[var(--color-ink-50)]">{step.title}</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed text-[var(--color-ink-300)]">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>

          {(onRecord || onImport || onTemplates) && (
            <div className="border-t border-white/8 pt-3.5">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-ink-400)]">
                Jump right in
              </p>
              <div className="flex flex-wrap gap-2">
                {onRecord && (
                  <Button
                    size="sm"
                    variant="primary"
                    icon={<IconRecord size={14} />}
                    onClick={() => {
                      onClose();
                      onRecord();
                    }}
                  >
                    Record screen
                  </Button>
                )}
                {onImport && (
                  <Button
                    size="sm"
                    icon={<IconImport size={14} />}
                    onClick={() => {
                      onClose();
                      onImport();
                    }}
                  >
                    Import video
                  </Button>
                )}
                {onTemplates && (
                  <Button
                    size="sm"
                    icon={<IconTemplates size={14} />}
                    onClick={() => {
                      onClose();
                      onTemplates();
                    }}
                  >
                    Browse templates
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'workspace' && (
        <div className="space-y-3">
          {WORKSPACE_ZONES.map((zone) => (
            <div
              key={zone.title}
              className="rounded-[10px] border border-white/[0.06] bg-white/[0.02] p-3.5"
            >
              <p className="text-[13px] font-semibold text-[var(--color-ink-50)]">{zone.title}</p>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--color-ink-300)]">{zone.body}</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'howto' && (
        <div className="space-y-4">
          <TextInput
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guides…"
            aria-label="Search guides"
          />
          {filteredRecipes.length === 0 ? (
            <p className="py-6 text-center text-[12.5px] text-[var(--color-ink-400)]">
              No guides match &ldquo;{query}&rdquo;. Try searching for crop, tap, camera, or export.
            </p>
          ) : (
            filteredRecipes.map((item) => (
              <div
                key={item.title}
                className="rounded-[10px] border border-white/[0.06] bg-white/[0.02] p-3.5"
              >
                <p className="mb-1.5 text-[12.5px] font-semibold text-[var(--color-ink-50)]">
                  {item.title}
                </p>
                <ol className="list-decimal space-y-1 pl-4 text-[12px] leading-relaxed text-[var(--color-ink-300)]">
                  {item.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'keys' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-[var(--color-ink-400)]">
                {group.title}
              </p>
              <ul className="space-y-1.5">
                {group.items.map((row) => (
                  <li
                    key={row.keys}
                    className="flex items-center justify-between gap-2 rounded-[7px] bg-white/[0.03] px-2.5 py-1.5"
                  >
                    <kbd className="shrink-0 rounded-[5px] border border-white/10 bg-[var(--color-ink-900)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--color-ink-100)]">
                      {formatShortcut(row.keys)}
                    </kbd>
                    <span className="text-right text-[11.5px] text-[var(--color-ink-300)]">
                      {row.action}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Dialog>
  );
}

/* --------------------------------------------------------------- tip strip */

interface TipStripProps {
  onOpenGuide: () => void;
}

export function BeginnerTipStrip({ onOpenGuide }: TipStripProps) {
  const [visible, setVisible] = useState(false);
  const scene = useEditor((s) => s.project.scenes[s.activeSceneIndex]);
  const selected = useEditor((s) => s.selectedLayerIds.length);

  useEffect(() => {
    try {
      if (localStorage.getItem(TIP_KEY) === '1') return;
    } catch {
      /* ignore */
    }
    setVisible(true);
  }, []);

  if (!visible || !scene) return null;

  const hasFootage = scene.layers.length > 0;
  const hasStyled =
    selected > 0 ||
    scene.layers.some(
      (l) =>
        (l.type === 'video' && (l.appScreen?.enabled || l.frame.kind !== 'none' || l.shadow.blur > 80)) ||
        l.type === 'frame',
    );
  const hasMotion = scene.layers.some(
    (l) =>
      l.motion.entrance !== 'none' ||
      l.motion.idle !== 'none' ||
      l.motion.exit !== 'none' ||
      (l.type === 'video' && l.camera.focusPoints.length > 0),
  );

  const steps = [
    { label: 'Add footage', done: hasFootage },
    { label: 'Select & style', done: hasFootage && hasStyled },
    { label: 'Animate', done: hasFootage && hasMotion },
    { label: 'Export', done: false },
  ];
  const nextIdx = steps.findIndex((s) => !s.done);

  return (
    <div className="hairline-b flex items-center gap-3 overflow-x-auto bg-[rgba(34,211,238,0.05)] px-3 py-1.5">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        {steps.map((step, i) => {
          const active = i === nextIdx;
          return (
            <div key={step.label} className="flex shrink-0 items-center gap-2">
              {i > 0 && <span className="h-px w-3 bg-white/10" aria-hidden />}
              <span
                className={clsx(
                  'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px]',
                  step.done
                    ? 'bg-[rgba(52,211,153,0.12)] text-[var(--color-ok)]'
                    : active
                      ? 'bg-[rgba(34,211,238,0.14)] font-medium text-[var(--color-accent)]'
                      : 'text-[var(--color-ink-400)]',
                )}
              >
                {step.done ? (
                  <IconCheck size={11} />
                ) : (
                  <span className="text-[10px] opacity-80">{i + 1}</span>
                )}
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={onOpenGuide}
        className="shrink-0 inline-flex items-center gap-1 text-[11.5px] font-medium text-[var(--color-accent)] hover:opacity-80"
      >
        <IconHelp size={13} />
        User Guide
      </button>
      <button
        type="button"
        aria-label="Dismiss guide strip"
        onClick={() => {
          try {
            localStorage.setItem(TIP_KEY, '1');
          } catch {
            /* ignore */
          }
          setVisible(false);
        }}
        className="shrink-0 rounded-[5px] px-1.5 py-0.5 text-[11px] text-[var(--color-ink-400)] hover:bg-white/5 hover:text-white"
      >
        Dismiss
      </button>
    </div>
  );
}

/* ---------------------------------------------------------- empty canvas */

interface EmptyGuideProps {
  onRecord: () => void;
  onImport: () => void;
  onOpenGuide: () => void;
}

export function CanvasEmptyGuide({ onRecord, onImport, onOpenGuide }: EmptyGuideProps) {
  const layerCount = useEditor((s) => s.project.scenes[s.activeSceneIndex]?.layers.length ?? 0);
  if (layerCount > 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6">
      <div className="pointer-events-auto w-full max-w-[420px] rounded-[14px] border border-white/10 bg-[var(--color-ink-850)]/95 p-5 shadow-[0_24px_60px_rgba(0,0,0,0.45)] backdrop-blur-md">
        <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--color-accent)]">
          Getting started
        </p>
        <h3 className="mt-1.5 text-[17px] font-semibold tracking-tight text-[var(--color-ink-50)]">
          Record. Arrange. Animate. Done.
        </h3>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[var(--color-ink-300)]">
          This canvas is empty. Add a screen recording, then drag and animate it — no keyframes
          required.
        </p>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Button variant="primary" fullWidth icon={<IconRecord size={15} />} onClick={onRecord}>
            Record screen
          </Button>
          <Button fullWidth icon={<IconImport size={15} />} onClick={onImport}>
            Import video
          </Button>
        </div>

        <ul className="mt-4 space-y-2 border-t border-white/8 pt-3">
          {[
            { icon: IconText, text: 'Press T to add a headline anytime.' },
            { icon: IconSparkle, text: 'Select something → press A for Fade, Rise, Zoom…' },
            { icon: IconHelp, text: 'Click Guide in the top bar (or ?) for step-by-step recipes.' },
          ].map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-2 text-[11.5px] text-[var(--color-ink-300)]">
              <Icon size={14} className="mt-0.5 shrink-0 text-[var(--color-ink-400)]" />
              {text}
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onOpenGuide}
          className="mt-3 text-[12px] font-medium text-[var(--color-accent)] hover:opacity-80"
        >
          Open the User Guide →
        </button>
      </div>
    </div>
  );
}
