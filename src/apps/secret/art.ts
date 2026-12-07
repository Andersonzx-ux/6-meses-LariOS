import { MOTIFS } from '../../components/Icons/sprites';
import { PALETTE, pixelSvg, type PixelGrid } from '../../utils/pixel';
import { closedEnvelope, openEnvelope } from '../correio/envelope';
import type { HiddenKind, SecretKind } from './data';

/**
 * Pixel art do Secret na paleta do LariOS
 * (K preto, W branco, R vermelho, D vermelho escuro, L cinza claro, M cinza médio).
 * Cada objeto tem uma versão fechada e uma aberta.
 */

const swap = (grid: PixelGrid, from: string, to: string): PixelGrid => grid.map((row) => row.replaceAll(from, to));

/* ------------------------------- Os objetos ------------------------------- */

const PADLOCK_BODY: PixelGrid = [
  '.KKKKKKKKKK.',
  '.KRWRRRRRRK.',
  '.KRRRRRRRRK.',
  '.KRRRKKRRRK.',
  '.KRRRKKRRRK.',
  '.KRRRRKRRRK.',
  '.KRRRRRRRRK.',
  '.KRRRRRRRRK.',
  '.KKKKKKKKKK.',
];

const PADLOCK_CLOSED: PixelGrid = ['...KKKKKK...', '..KK....KK..', '..K......K..', '..K......K..', ...PADLOCK_BODY];
const PADLOCK_OPEN: PixelGrid = ['....KKKKKK..', '...KK....KK.', '...K......K.', '...K........', ...PADLOCK_BODY];

const GIFT_CLOSED: PixelGrid = [
  '....RR..RR....',
  '...RRRKKRRR...',
  '.KKKKKRRKKKKK.',
  '.KWWWWRRWWWWK.',
  '.KKKKKRRKKKKK.',
  '..KWWWRRWWWK..',
  '..KWWWRRWWWK..',
  '..KWWWRRWWWK..',
  '..KWWWRRWWWK..',
  '..KWWWRRWWWK..',
  '..KKKKKKKKKK..',
];

const GIFT_OPEN: PixelGrid = [
  '....RR..RR....',
  '...RRRKKRRR...',
  '.KKKKKRRKKKKK.',
  '.KWWWWRRWWWWK.',
  '.KKKKKRRKKKKK.',
  '..............',
  '..KKKKKKKKKK..',
  '..KDDRRRRDDK..',
  '..KWWWRRWWWK..',
  '..KWWWRRWWWK..',
  '..KWWWRRWWWK..',
  '..KKKKKKKKKK..',
];

const POLAROID_TOP: PixelGrid = ['.KKKKKKKKKK.', 'KWWWWWWWWWWK', 'KWKKKKKKKKWK'];
const POLAROID_BOTTOM: PixelGrid = ['KWKKKKKKKKWK', 'KWWWWWWWWWWK', 'KWWWMMMWWWWK', 'KWWWWWWWWWWK', 'KWWWWWWWWWWK', '.KKKKKKKKKK.'];
const PHOTO_CLOSED: PixelGrid = [
  ...POLAROID_TOP,
  'KWKMMMMMMKWK',
  'KWKMMMMMMKWK',
  'KWKMRMRMMKWK',
  'KWKMRRRMMKWK',
  'KWKMMRMMMKWK',
  'KWKMMMMMMKWK',
  ...POLAROID_BOTTOM,
];
const PHOTO_OPEN: PixelGrid = [
  ...POLAROID_TOP,
  'KWKLLLLLLKWK',
  'KWKLLLLRLKWK',
  'KWKLLLRRRKWK',
  'KWKLMMLRLKWK',
  'KWKMMMMMMKWK',
  'KWKMMMMMMKWK',
  ...POLAROID_BOTTOM,
];

const HEART_TOP: PixelGrid = ['.RRR...RRR.', 'RRRRR.RRRRR', 'RRWWRRRRRRR', 'RRWRRRRRRRR'];
const HEART_BOTTOM: PixelGrid = ['..RRRRRRR..', '...RRRRR...', '....RRR....', '.....R.....'];
const HEART_CLOSED: PixelGrid = [...HEART_TOP, 'RRRRRKRRRRR', '.RRRRKRRRR.', ...HEART_BOTTOM];
const HEART_OPEN: PixelGrid = [...HEART_TOP, 'RRRRRRRRRRR', '.RRRRRRRRR.', ...HEART_BOTTOM];

const STAR_OPEN: PixelGrid = [
  '.....K.....',
  '....KRK....',
  '....KRK....',
  'KKKKKRKKKKK',
  'KRRWRRRRRRK',
  '.KRRRRRRRK.',
  '..KRRRRRK..',
  '..KRRKRRK..',
  '.KRRK.KRRK.',
  '.KKK...KKK.',
];
const STAR_CLOSED: PixelGrid = swap(swap(STAR_OPEN, 'R', 'L'), 'W', 'L');

const SPECIAL_CLOSED: PixelGrid = [
  '..KKKKKKKKKKKK..',
  '.KMMMMMMMMMMMMK.',
  'KMMLLLLLLLLLLMMK',
  'KKKKKKKKKKKKKKKK',
  'KMMMMMMRRMMMMMMK',
  'KMMLLLLRRLLLLMMK',
  'KMMLLLLRRLLLLMMK',
  'KMMLLLLLLLLLLMMK',
  'KMMMMMMMMMMMMMMK',
  'KKKKKKKKKKKKKKKK',
];
const SPECIAL_OPEN: PixelGrid = [
  '......R..R......',
  '..KKKKKKKKKKKK..',
  '.KMMMMMMMMMMMMK.',
  'KMMLLLLLLLLLLMMK',
  'KKKKKKKKKKKKKKKK',
  '................',
  'KKKKKKKKKKKKKKKK',
  'KDDRRDDRRDDRRDDK',
  'KMMLLLLRRLLLLMMK',
  'KMMLLLLLLLLLLMMK',
  'KMMMMMMMMMMMMMMK',
  'KKKKKKKKKKKKKKKK',
];

const OBJECTS: Readonly<Record<Exclude<SecretKind, 'envelope'>, { closed: PixelGrid; open: PixelGrid }>> = {
  photo: { closed: PHOTO_CLOSED, open: PHOTO_OPEN },
  padlock: { closed: PADLOCK_CLOSED, open: PADLOCK_OPEN },
  gift: { closed: GIFT_CLOSED, open: GIFT_OPEN },
  heart: { closed: HEART_CLOSED, open: HEART_OPEN },
  star: { closed: STAR_CLOSED, open: STAR_OPEN },
  special: { closed: SPECIAL_CLOSED, open: SPECIAL_OPEN },
};

/** Desenho de um objeto secreto, fechado ou aberto. */
export function objectGrid(kind: SecretKind, open: boolean): PixelGrid {
  if (kind === 'envelope') return open ? openEnvelope() : closedEnvelope('heart');
  return open ? OBJECTS[kind].open : OBJECTS[kind].closed;
}

/** Tamanho de cada pixel de arte (em px) para cada objeto aparecer com um tamanho parecido no baú. */
export const OBJECT_PX: Readonly<Record<SecretKind, number>> = {
  envelope: 4,
  photo: 5,
  padlock: 5,
  gift: 5,
  heart: 6,
  star: 6,
  special: 5,
};

/* ------------------------------ O baú central ------------------------------ */

type Canvas = string[][];

function put(canvas: Canvas, x: number, y: number, char: string): void {
  const row = canvas[y];
  if (row && x >= 0 && x < row.length) row[x] = char;
}

function fillRect(canvas: Canvas, x: number, y: number, width: number, height: number, char: string): void {
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) put(canvas, x + i, y + j, char);
}

export const CHEST = { width: 24, height: 19 } as const;

/** Baú fechado, com tiras de ferro e um coração no fecho. */
export function chestGrid(): PixelGrid {
  const canvas: Canvas = Array.from({ length: CHEST.height }, () => Array<string>(CHEST.width).fill('.'));
  // Tampa arredondada.
  const lid = [
    { y: 0, x: 5, w: 14 },
    { y: 1, x: 3, w: 18 },
    { y: 2, x: 2, w: 20 },
    { y: 3, x: 1, w: 22 },
    { y: 4, x: 1, w: 22 },
    { y: 5, x: 1, w: 22 },
    { y: 6, x: 1, w: 22 },
  ];
  for (const row of lid) {
    fillRect(canvas, row.x, row.y, row.w, 1, 'M');
    put(canvas, row.x, row.y, 'K');
    put(canvas, row.x + row.w - 1, row.y, 'K');
  }
  fillRect(canvas, 6, 0, 12, 1, 'K');
  fillRect(canvas, 4, 2, 16, 1, 'L');
  fillRect(canvas, 3, 3, 18, 1, 'L');
  // Corpo.
  fillRect(canvas, 1, 7, 22, 11, 'M');
  for (let y = 7; y <= 17; y++) {
    put(canvas, 1, y, 'K');
    put(canvas, 22, y, 'K');
  }
  fillRect(canvas, 1, 7, 22, 1, 'K'); // fresta entre tampa e corpo
  fillRect(canvas, 1, 18, 22, 1, 'K');
  fillRect(canvas, 3, 9, 18, 1, 'L');
  fillRect(canvas, 3, 13, 18, 1, 'L');
  // Tiras de ferro.
  for (const x of [5, 17]) {
    fillRect(canvas, x, 1, 2, 17, 'K');
  }
  // Fecho em coração.
  const lock = ['.R.R.', 'RRRRR', 'RRWRR', '.RRR.', '..R..'];
  lock.forEach((row, j) => [...row].forEach((char, i) => char !== '.' && put(canvas, 9 + i, 5 + j, char)));
  fillRect(canvas, 9, 10, 6, 1, 'D');
  return canvas.map((row) => row.join(''));
}

/* ------------------------------ Escondidinhos ------------------------------ */

const KEY_GRID: PixelGrid = ['.KKK.......', 'K...K......', 'K...KKKKKKK', 'K...K..K.K.', '.KKK.......'];

export const HIDDEN_GRIDS: Readonly<Record<HiddenKind, PixelGrid>> = {
  heart: MOTIFS.heart,
  star: MOTIFS.sparkle,
  key: KEY_GRID,
};

export const HIDDEN_PX: Readonly<Record<HiddenKind, number>> = { heart: 3, star: 3, key: 4 };

export const objectSvg = (grid: PixelGrid, px: number, className: string): string => pixelSvg(grid, (grid[0]?.length ?? 0) * px, PALETTE, className);
