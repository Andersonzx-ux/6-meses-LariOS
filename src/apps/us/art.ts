import { PALETTE, pixelSvg, type PixelGrid } from '../../utils/pixel';
import { DREAM_ICONS } from '../dreams/icons';
import type { DreamIcon } from '../dreams/data';

/**
 * Pixel art do Us (K preto, W branco, R vermelho, D vermelho escuro, L cinza claro, M cinza médio).
 * São ilustrações delicadas, nunca imagens que pareçam fotos reais do casal.
 */

type Canvas = string[][];

const blank = (width: number, height: number): Canvas => Array.from({ length: height }, () => Array<string>(width).fill('.'));

function put(canvas: Canvas, x: number, y: number, char: string): void {
  const row = canvas[y];
  if (row && x >= 0 && x < row.length) row[x] = char;
}

function blit(canvas: Canvas, grid: PixelGrid, x: number, y: number): void {
  grid.forEach((row, j) => [...row].forEach((char, i) => char !== '.' && put(canvas, x + i, y + j, char)));
}

function box(canvas: Canvas, x: number, y: number, width: number, height: number, fill: string, border = 'K'): void {
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) put(canvas, x + i, y + j, i === 0 || j === 0 || i === width - 1 || j === height - 1 ? border : fill);
  }
}

const toGrid = (canvas: Canvas): PixelGrid => canvas.map((row) => row.join(''));

const HEART_FILLED: PixelGrid = [
  '.RRR...RRR.',
  'RRRRR.RRRRR',
  'RRWWRRRRRRR',
  'RRWRRRRRRRR',
  'RRRRRRRRRRR',
  '.RRRRRRRRR.',
  '..RRRRRRR..',
  '...RRRRR...',
  '....RRR....',
  '.....R.....',
];

const HEART_OUTLINE: PixelGrid = [
  '.KKK...KKK.',
  'K...K.K...K',
  'K....K....K',
  'K.........K',
  'K.........K',
  '.K.......K.',
  '..K.....K..',
  '...K...K...',
  '....K.K....',
  '.....K.....',
];

export const COVER_SIZE = { width: 21, height: 14 } as const;

/** Dois corações, um cheio e um só de contorno, lado a lado: a "capa" quando ainda não há foto. */
export function coverGrid(): PixelGrid {
  const canvas = blank(COVER_SIZE.width, COVER_SIZE.height);
  blit(canvas, HEART_OUTLINE, 9, 3);
  blit(canvas, HEART_FILLED, 1, 2);
  blit(canvas, ['.M.', 'MWM', '.M.'], 2, 0);
  blit(canvas, ['.M.', 'MWM', '.M.'], 17, 11);
  return toGrid(canvas);
}

export const POLAROID_SIZE = { width: 14, height: 16 } as const;

/** Uma fotografia ainda por vir: moldura de polaroid com um coraçãozinho e brilhos. */
export function polaroidGrid(): PixelGrid {
  const canvas = blank(POLAROID_SIZE.width, POLAROID_SIZE.height);
  box(canvas, 0, 0, 14, 16, 'W');
  box(canvas, 2, 2, 10, 9, 'L');
  for (let y = 3; y <= 9; y++) for (let x = 3; x <= 10; x++) if ((x + y) % 2 === 0) put(canvas, x, y, 'W');
  blit(canvas, ['.R.R.', 'RRRRR', '.RRR.', '..R..'], 4, 4);
  blit(canvas, ['M', 'M'], 11, 3);
  for (let x = 4; x <= 9; x++) put(canvas, x, 13, 'L');
  return toGrid(canvas);
}

export const SHEET_SIZE = { width: 14, height: 16 } as const;

/** A próxima página, em branco. */
export function sheetGrid(): PixelGrid {
  const canvas = blank(SHEET_SIZE.width, SHEET_SIZE.height);
  box(canvas, 0, 0, 14, 16, 'W');
  for (const y of [3, 5, 7, 9]) for (let x = 2; x <= 11; x++) put(canvas, x, y, 'L');
  return toGrid(canvas);
}

export const PENCIL: PixelGrid = [
  '......KK.',
  '.....KRRK',
  '....KRRK.',
  '...KRRK..',
  '..KLLK...',
  '.KWKK....',
  'KKK......',
];

export const ornamentGrid = (icon: DreamIcon): PixelGrid => DREAM_ICONS[icon];

export const svg = (grid: PixelGrid, width: number, className: string): string => pixelSvg(grid, width, PALETTE, className);
