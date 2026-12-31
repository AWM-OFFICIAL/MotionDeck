/**
 * Command Palette (`Cmd+K` / `Ctrl+K`): fast keyboard-driven access to every
 * core MotionDeck studio action without hunting through menus.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { useEditor } from '../state/editorStore';
import {
  createAdjustmentLayer,
  createCalloutLayer,
  createNullLayer,
  createShapeLayer,
  createTextLayer,
} from '../core/defaults';
import { autoDesign } from '../library/autoDesign';
import { formatShortcut } from '../platform/env';
import { IconSearch } from '../ui/icons';

export interface PaletteCommand {
  id: string;
  label: string;
  category: 'Create' | 'Selected Layer' | 'View & Mode' | 'Project';
  shortcut?: string;
  keywords?: string;
  run: () => void;
}

export function filterPaletteCommands(commands: PaletteCommand[], query: string): PaletteCommand[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return commands;
  const tokens = normalized.split(/\s+/).filter(Boolean);
  return commands.filter((cmd) => {
    const haystack = `${cmd.label} ${cmd.category} ${cmd.keywords ?? ''}`.toLowerCase();
    return tokens.every((tok) => haystack.includes(tok));
  });
}

interface Props {
  open: boolean;
  onClose: () => void;
  onRecord: () => void;
  onImport: () => void;
  onExport: () => void;
  onOpenAnimate: () => void;
  onOpenGuide: () => void;
  onOpenCrop: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onRecord,
  onImport,
  onExport,
  onOpenAnimate,
  onOpenGuide,
  onOpenCrop,
}: Props) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selectedIds = useEditor((s) => s.selectedLayerIds);
  const mode = useEditor((s) => s.mode);
  const autoKey = useEditor((s) => s.autoKey);
  const isPlaying = useEditor((s) => s.isPlaying);
  const primaryLayer = useEditor((s) => {
    const id = s.selectedLayerIds[0];
    return id ? s.findLayer(id) ?? null : null;
  });

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      const id = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(id);
    }
  }, [open]);

  const commands = useMemo<PaletteCommand[]>(() => {
    const store = useEditor.getState();
    const list: PaletteCommand[] = [
      // Create
      {
        id: 'record',
        label: 'Record Screen',
        category: 'Create',
        shortcut: 'Ctrl+Shift+R',
        keywords: 'capture video desktop microphone camera',
        run: onRecord,
      },
      {
        id: 'import',
        label: 'Import Video / Image / Audio',
        category: 'Create',
        keywords: 'open file upload mp4 mov webm mkv png jpg',
        run: onImport,
      },
      {
        id: 'add-text',
        label: 'Add Headline Text',
        category: 'Create',
        shortcut: 'T',
        keywords: 'title caption overlay typography',
        run: () => {
          const st = useEditor.getState();
          st.addLayer(createTextLayer('Your headline', st.playhead), 'Add text');
        },
      },
      {
        id: 'add-shape',
        label: 'Add Shape (Rectangle)',
        category: 'Create',
        shortcut: 'R',
        keywords: 'box card rect backdrop',
        run: () => {
          const st = useEditor.getState();
          st.addLayer({ ...createShapeLayer('rect'), start: st.playhead }, 'Add shape');
        },
      },
      {
        id: 'add-badge',
        label: 'Add Badge Pill',
        category: 'Create',
        keywords: 'essential graphics label tag pill text',
        run: () => {
          const st = useEditor.getState();
          const layer = createTextLayer('NEW FEATURE', st.playhead);
          layer.name = 'Badge Pill';
          layer.fontSize = 24;
          layer.fontWeight = 700;
          layer.letterSpacing = 2;
          layer.color = '#04222B';
          layer.background = { color: '#22D3EE', padding: 14, radius: 999 };
          st.addLayer(layer, 'Add badge pill');
        },
      },
      {
        id: 'add-lower-third',
        label: 'Add Lower Third',
        category: 'Create',
        keywords: 'essential graphics name title speaker overlay',
        run: () => {
          const st = useEditor.getState();
          const layer = createTextLayer('Alex Rivera\nProduct Designer', st.playhead);
          layer.name = 'Lower Third';
          layer.fontSize = 30;
          layer.fontWeight = 600;
          layer.align = 'left';
          layer.position = { x: -st.project.canvas.width * 0.25, y: st.project.canvas.height * 0.3 };
          layer.background = { color: 'rgba(12,13,16,0.86)', padding: 18, radius: 14 };
          st.addLayer(layer, 'Add lower third');
        },
      },
      {
        id: 'add-click-ripple',
        label: 'Add Click Ripple Callout',
        category: 'Create',
        keywords: 'website tap ring animation click',
        run: () => {
          const st = useEditor.getState();
          st.addLayer(
            { ...createCalloutLayer('clickRipple'), start: st.playhead },
            'Add click ripple',
          );
        },
      },
      {
        id: 'add-cursor-click',
        label: 'Add Cursor Click Callout',
        category: 'Create',
        keywords: 'website pointer hand click animation badge',
        run: () => {
          const st = useEditor.getState();
          st.addLayer(
            { ...createCalloutLayer('cursorClick'), start: st.playhead },
            'Add cursor click',
          );
        },
      },
      {
        id: 'add-scene',
        label: 'Add Scene',
        category: 'Create',
        keywords: 'new slide storyboard section',
        run: () => useEditor.getState().addScene(),
      },
      {
        id: 'add-null',
        label: 'Add Null Object',
        category: 'Create',
        keywords: 'null rig parent controller compositing after effects',
        run: () => {
          const st = useEditor.getState();
          st.addLayer(createNullLayer(st.playhead), 'Add null object');
        },
      },
      {
        id: 'add-adjustment',
        label: 'Add Adjustment Layer',
        category: 'Create',
        keywords: 'adjustment grade color look filter blur mask compositing after effects',
        run: () => {
          const st = useEditor.getState();
          st.addLayer(createAdjustmentLayer(st.playhead), 'Add adjustment layer');
        },
      },
    ];

    // Selected Layer actions
    if (primaryLayer) {
      if (primaryLayer.type === 'video') {
        list.push({
          id: 'beautify',
          label: 'Make It Beautiful',
          category: 'Selected Layer',
          keywords: 'auto design polish frame shadow background motion',
          run: () => {
            const st = useEditor.getState();
            const target = st.findLayer(primaryLayer.id);
            if (target?.type !== 'video') return;
            const asset = st.project.assets.find((a) => a.id === target.assetId);
            const design = autoDesign(target, asset, st.project.canvas);
            st.updateLayer(target.id, design.layer, 'Make It Beautiful');
            st.setSceneBackground(design.background);
            st.showToast('Styled with framing, shadow, and motion.', 'success');
          },
        });
        list.push({
          id: 'crop-app-screen',
          label: 'Crop App Screen',
          category: 'Selected Layer',
          keywords: 'android emulator phone trim crop website 16:9',
          run: onOpenCrop,
        });
      }

      list.push(
        {
          id: 'animate-layer',
          label: 'Animate Layer',
          category: 'Selected Layer',
          shortcut: 'A',
          keywords: 'motion preset entrance exit fade rise zoom 3d tilt',
          run: onOpenAnimate,
        },
        {
          id: 'duplicate-layer',
          label: 'Duplicate Layer',
          category: 'Selected Layer',
          shortcut: 'Ctrl+D',
          keywords: 'clone copy',
          run: () => useEditor.getState().duplicateLayer(primaryLayer.id),
        },
        {
          id: 'split-layer',
          label: 'Split at Playhead',
          category: 'Selected Layer',
          shortcut: 'S',
          keywords: 'cut trim divide slice',
          run: () => useEditor.getState().splitLayerAtPlayhead(),
        },
        {
          id: 'easy-ease',
          label: 'Easy Ease Keyframes',
          category: 'Selected Layer',
          shortcut: 'F9',
          keywords: 'smooth curve bezier after effects',
          run: () => useEditor.getState().easyEaseSelected(),
        },
        {
          id: 'toggle-solo',
          label: primaryLayer.solo ? 'Unsolo Layer' : 'Solo Layer',
          category: 'Selected Layer',
          keywords: 'isolate audio visual timeline after effects',
          run: () => useEditor.getState().toggleLayerSolo(primaryLayer.id),
        },
      );

      if (selectedIds.length >= 2) {
        list.push({
          id: 'stagger-layers',
          label: 'Stagger Selected Layers (+0.18s)',
          category: 'Selected Layer',
          keywords: 'sequence cascade choreography timing after effects',
          run: () => useEditor.getState().staggerSelectedLayers(0.18),
        });
      }

      list.push({
        id: 'delete-layer',
        label: 'Delete Selected',
        category: 'Selected Layer',
        shortcut: 'Del',
        keywords: 'remove trash',
        run: () => {
          const st = useEditor.getState();
          const unlocked = st.selectedLayerIds.filter((id) => {
            const l = st.findLayer(id);
            return l && !l.locked;
          });
          if (unlocked.length > 0) st.removeLayers(unlocked);
        },
      });
    }

    // View & Mode
    list.push(
      {
        id: 'toggle-mode',
        label: mode === 'quick' ? 'Switch to Advanced Mode (Timeline)' : 'Switch to Quick Mode',
        category: 'View & Mode',
        keywords: 'timeline keyframes studio editor mode',
        run: () => useEditor.getState().setMode(mode === 'quick' ? 'advanced' : 'quick'),
      },
      {
        id: 'toggle-autokey',
        label: autoKey ? 'Turn Off Auto-Key' : 'Turn On Auto-Key',
        category: 'View & Mode',
        keywords: 'stopwatch record keyframes animation',
        run: () => useEditor.getState().setAutoKey(!autoKey),
      },
      {
        id: 'fit-canvas',
        label: 'Fit Canvas to Window',
        category: 'View & Mode',
        shortcut: '0',
        keywords: 'zoom reset center view',
        run: () => useEditor.getState().setCanvasFit(true),
      },
      {
        id: 'work-area-start',
        label: 'Set Work Area Start',
        category: 'View & Mode',
        shortcut: 'B',
        keywords: 'loop range in point begin after effects',
        run: () => {
          const st = useEditor.getState();
          st.setWorkArea(st.playhead, undefined);
        },
      },
      {
        id: 'work-area-end',
        label: 'Set Work Area End',
        category: 'View & Mode',
        shortcut: 'N',
        keywords: 'loop range out point end after effects',
        run: () => {
          const st = useEditor.getState();
          st.setWorkArea(undefined, st.playhead);
        },
      },
      {
        id: 'clear-work-area',
        label: 'Clear Work Area',
        category: 'View & Mode',
        keywords: 'reset loop range timeline',
        run: () => useEditor.getState().clearWorkArea(),
      },
      {
        id: 'prev-keyframe',
        label: 'Jump to Previous Keyframe',
        category: 'View & Mode',
        shortcut: 'J',
        keywords: 'navigate animation timeline after effects',
        run: () => useEditor.getState().jumpToKeyframe('prev'),
      },
      {
        id: 'next-keyframe',
        label: 'Jump to Next Keyframe',
        category: 'View & Mode',
        shortcut: 'K',
        keywords: 'navigate animation timeline after effects',
        run: () => useEditor.getState().jumpToKeyframe('next'),
      },
      {
        id: 'play-pause',
        label: isPlaying ? 'Pause Playback' : 'Play Scene',
        category: 'View & Mode',
        shortcut: 'Space',
        keywords: 'preview start stop',
        run: () => useEditor.getState().togglePlay(),
      },
      {
        id: 'open-templates',
        label: 'Open Templates',
        category: 'View & Mode',
        keywords: 'website showcase layouts presets',
        run: () => useEditor.getState().setSidebarSection('templates'),
      },
      {
        id: 'open-elements',
        label: 'Open Elements & Layers',
        category: 'View & Mode',
        keywords: 'text shapes callouts arrows',
        run: () => useEditor.getState().setSidebarSection('elements'),
      },
      {
        id: 'open-project',
        label: 'Open Project Media',
        category: 'View & Mode',
        keywords: 'assets bin files scenes',
        run: () => useEditor.getState().setSidebarSection('project'),
      },
    );

    // Project
    list.push(
      {
        id: 'save',
        label: 'Save Project',
        category: 'Project',
        shortcut: 'Ctrl+S',
        keywords: 'store local',
        run: () => void useEditor.getState().save(),
      },
      {
        id: 'export',
        label: 'Export Video / GIF / Image',
        category: 'Project',
        shortcut: 'Ctrl+E',
        keywords: 'render mp4 webm gif png jpg download share',
        run: onExport,
      },
      ...(store.canUndo()
        ? [
            {
              id: 'undo',
              label: 'Undo',
              category: 'Project' as const,
              shortcut: 'Ctrl+Z',
              keywords: 'revert back history',
              run: () => useEditor.getState().undo(),
            },
          ]
        : []),
      ...(store.canRedo()
        ? [
            {
              id: 'redo',
              label: 'Redo',
              category: 'Project' as const,
              shortcut: 'Ctrl+Shift+Z',
              keywords: 'forward history',
              run: () => useEditor.getState().redo(),
            },
          ]
        : []),
      {
        id: 'guide',
        label: 'Open User Guide',
        category: 'Project',
        shortcut: '?',
        keywords: 'help docs shortcuts tutorial beginner',
        run: onOpenGuide,
      },
    );

    return list;
  }, [
    primaryLayer,
    selectedIds.length,
    mode,
    autoKey,
    isPlaying,
    onRecord,
    onImport,
    onExport,
    onOpenAnimate,
    onOpenGuide,
    onOpenCrop,
  ]);

  const filtered = useMemo(() => filterPaletteCommands(commands, query), [commands, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    const activeEl = listRef.current?.children[activeIndex] as HTMLElement | undefined;
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  if (!open) return null;

  const execute = (cmd: PaletteCommand | undefined) => {
    if (!cmd) return;
    onClose();
    cmd.run();
  };

  return (
    <div className="fixed inset-0 z-[180] flex items-start justify-center px-4 pt-[12vh]">
      <div
        className="animate-in absolute inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        className="animate-rise relative flex w-full max-w-[540px] flex-col overflow-hidden rounded-[14px] border border-[var(--color-ink-600)] bg-[var(--color-ink-850)] shadow-[0_30px_80px_rgba(0,0,0,0.65)]"
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIndex((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIndex((i) =>
              filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0,
            );
          } else if (e.key === 'Enter') {
            e.preventDefault();
            execute(filtered[activeIndex]);
          }
        }}
      >
        <div className="hairline-b flex items-center gap-2.5 px-4 py-3">
          <IconSearch size={16} className="shrink-0 text-[var(--color-ink-400)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search…"
            aria-label="Search commands"
            className="flex-1 bg-transparent text-[14px] text-[var(--color-ink-50)] placeholder:text-[var(--color-ink-400)] focus:outline-none"
          />
          <kbd className="rounded-[5px] border border-[var(--color-ink-600)] bg-[var(--color-ink-900)] px-1.5 py-0.5 text-[10.5px] text-[var(--color-ink-400)]">
            Esc
          </kbd>
        </div>

        <ul
          ref={listRef}
          role="listbox"
          className="max-h-[52vh] overflow-y-auto p-1.5"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-8 text-center text-[12.5px] text-[var(--color-ink-400)]">
              No commands match &ldquo;{query}&rdquo;. Try &ldquo;export&rdquo;, &ldquo;text&rdquo;, or &ldquo;ripple&rdquo;.
            </li>
          ) : (
            filtered.map((cmd, idx) => {
              const active = idx === activeIndex;
              return (
                <li key={cmd.id} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => execute(cmd)}
                    className={clsx(
                      'flex w-full items-center gap-3 rounded-[8px] px-3 py-2 text-left transition-colors',
                      active
                        ? 'bg-[rgba(34,211,238,0.12)] text-[var(--color-ink-50)]'
                        : 'text-[var(--color-ink-200)] hover:bg-[var(--color-ink-750)]',
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
                      {cmd.label}
                    </span>
                    <span className="shrink-0 text-[10.5px] text-[var(--color-ink-500)]">
                      {cmd.category}
                    </span>
                    {cmd.shortcut && (
                      <kbd className="shrink-0 rounded-[5px] border border-white/10 bg-[var(--color-ink-900)] px-1.5 py-0.5 text-[10.5px] text-[var(--color-ink-300)]">
                        {formatShortcut(cmd.shortcut)}
                      </kbd>
                    )}
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <footer className="hairline-t flex items-center justify-between px-4 py-2 text-[10.5px] text-[var(--color-ink-500)]">
          <span>↑↓ Navigate · Enter Run</span>
          <span>{filtered.length} command{filtered.length === 1 ? '' : 's'}</span>
        </footer>
      </div>
    </div>
  );
}
