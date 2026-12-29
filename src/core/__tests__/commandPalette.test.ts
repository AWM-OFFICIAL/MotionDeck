import { describe, expect, it } from 'vitest';
import { filterPaletteCommands, type PaletteCommand } from '../../editor/CommandPalette';

const SAMPLE_COMMANDS: PaletteCommand[] = [
  { id: 'rec', label: 'Record Screen', category: 'Create', keywords: 'capture video desktop', run: () => {} },
  { id: 'exp', label: 'Export Video / GIF / Image', category: 'Project', keywords: 'render mp4 webm', run: () => {} },
  { id: 'rip', label: 'Add Click Ripple Callout', category: 'Create', keywords: 'website tap ring', run: () => {} },
  { id: 'ease', label: 'Easy Ease Keyframes', category: 'Selected Layer', keywords: 'smooth curve f9', run: () => {} },
];

describe('filterPaletteCommands', () => {
  it('returns all commands for empty or whitespace queries', () => {
    expect(filterPaletteCommands(SAMPLE_COMMANDS, '')).toHaveLength(SAMPLE_COMMANDS.length);
    expect(filterPaletteCommands(SAMPLE_COMMANDS, '   ')).toHaveLength(SAMPLE_COMMANDS.length);
  });

  it('matches by label, category, and keywords case-insensitively', () => {
    expect(filterPaletteCommands(SAMPLE_COMMANDS, 'record').map((c) => c.id)).toEqual(['rec']);
    expect(filterPaletteCommands(SAMPLE_COMMANDS, 'MP4').map((c) => c.id)).toEqual(['exp']);
    expect(filterPaletteCommands(SAMPLE_COMMANDS, 'selected').map((c) => c.id)).toEqual(['ease']);
  });

  it('supports multi-token matching across fields', () => {
    expect(filterPaletteCommands(SAMPLE_COMMANDS, 'website ripple').map((c) => c.id)).toEqual(['rip']);
    expect(filterPaletteCommands(SAMPLE_COMMANDS, 'create click').map((c) => c.id)).toEqual(['rip']);
  });

  it('returns an empty list when nothing matches', () => {
    expect(filterPaletteCommands(SAMPLE_COMMANDS, 'nonexistent-xyz')).toEqual([]);
  });
});
