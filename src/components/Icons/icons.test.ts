import { describe, expect, it } from 'vitest';
import { PALETTE } from '../../utils/pixel';
import { ICON_NAMES, icon } from './icons';
import { MOTIFS, SPRITES } from './sprites';

describe('sprites', () => {
  it.each(ICON_NAMES)('%s tem grade 16x16 com cores da paleta', (name) => {
    const grid = SPRITES[name];
    expect(grid).toHaveLength(16);
    for (const row of grid) {
      expect(row).toHaveLength(16);
      for (const char of row) expect(char === '.' || char in PALETTE).toBe(true);
    }
  });

  it('motivos têm linhas do mesmo tamanho', () => {
    for (const grid of Object.values(MOTIFS)) {
      for (const row of grid) expect(row).toHaveLength(grid[0]!.length);
    }
  });

  it('gera SVG com tamanho pedido', () => {
    const svg = icon('heart', 48);
    expect(svg).toContain('width="48"');
    expect(svg).toContain('crispEdges');
  });
});
