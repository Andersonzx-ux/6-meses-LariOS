import { PALETTE, pixelSvg, type PixelGrid } from '../../utils/pixel';

/**
 * Pixel art dos envelopes, desenhada por código para manter a paleta do LariOS
 * (K preto, W branco, R vermelho, D vermelho escuro, L cinza claro, M cinza médio).
 * Cada carta tem o seu selo; o coração no fechamento é de todas.
 */

export type StampName = 'moon' | 'cloud' | 'heart' | 'smile' | 'sparkle' | 'star';

/** Motivos 5x5 que vão dentro do selo postal. */
const STAMP_MOTIFS: Readonly<Record<StampName, PixelGrid>> = {
  moon: ['..MM.', '.M...', 'M....', '.M...', '..MM.'],
  cloud: ['.MMM.', 'MMMMM', '.....', 'K.K.K', '.K.K.'],
  heart: ['.R.R.', 'RRRRR', 'RRRRR', '.RRR.', '..R..'],
  smile: ['.....', '.K.K.', '.....', 'K...K', '.KKK.'],
  sparkle: ['..K..', '.KRK.', 'KRRRK', '.KRK.', '..K..'],
  star: ['..R..', 'RRRRR', '.RRR.', '.R.R.', 'R...R'],
};

export const STAMP_NAMES = Object.keys(STAMP_MOTIFS) as StampName[];

/** Contorno de coração, para o botão "Guardar no coração" ainda vazio. */
export const HEART_OUTLINE: PixelGrid = ['.KK.KK.', 'K..K..K', 'K.....K', '.K...K.', '..K.K..', '...K...'];

type Canvas = string[][];

const blank = (width: number, height: number): Canvas => Array.from({ length: height }, () => Array<string>(width).fill('.'));

function put(canvas: Canvas, x: number, y: number, char: string): void {
  const row = canvas[y];
  if (row && x >= 0 && x < row.length) row[x] = char;
}

function box(canvas: Canvas, x: number, y: number, width: number, height: number, fill: string, border = 'K'): void {
  for (let j = 0; j < height; j++) {
    for (let i = 0; i < width; i++) {
      const edge = i === 0 || j === 0 || i === width - 1 || j === height - 1;
      put(canvas, x + i, y + j, edge ? border : fill);
    }
  }
}

/** Cola uma grade; "." é transparente. */
function blit(canvas: Canvas, grid: PixelGrid, x: number, y: number): void {
  grid.forEach((row, j) => {
    [...row].forEach((char, i) => {
      if (char !== '.') put(canvas, x + i, y + j, char);
    });
  });
}

const toGrid = (canvas: Canvas): PixelGrid => canvas.map((row) => row.join(''));

const SEAL: PixelGrid = ['.R.R.', 'RRRRR', 'RRRRR', '.RRR.', '..R..'];

/** Selo postal 7x7 com o motivo da carta. */
function stamp(canvas: Canvas, name: StampName, x: number, y: number): void {
  box(canvas, x, y, 7, 7, 'W');
  blit(canvas, STAMP_MOTIFS[name], x + 1, y + 1);
}

export const ENVELOPE_CLOSED = { width: 21, height: 15 } as const;
export const ENVELOPE_OPEN = { width: 21, height: 19 } as const;

/** Envelope fechado, visto por trás: aba em V, selo postal e coração no fechamento. */
export function closedEnvelope(name: StampName): PixelGrid {
  const { width, height } = ENVELOPE_CLOSED;
  const canvas = blank(width, height);
  box(canvas, 0, 0, width, height, 'W');
  // Aba: duas diagonais que se encontram no meio.
  for (let x = 1; x <= 10; x++) {
    const y = 1 + Math.round(((x - 1) * 7) / 9);
    put(canvas, x, y, 'M');
    put(canvas, width - 1 - x, y, 'M');
  }
  // Dobras de baixo.
  for (let x = 1; x <= 9; x++) {
    const y = 13 - Math.round(((x - 1) * 4) / 8);
    put(canvas, x, y, 'L');
    put(canvas, width - 1 - x, y, 'L');
  }
  stamp(canvas, name, 13, 1);
  blit(canvas, SEAL, 8, 6);
  put(canvas, 9, 7, 'W');
  return toGrid(canvas);
}

/** Envelope aberto: aba levantada e a carta aparecendo. */
export function openEnvelope(): PixelGrid {
  const { width, height } = ENVELOPE_OPEN;
  const canvas = blank(width, height);
  const mid = 10;
  // Aba levantada (triângulo).
  for (let y = 0; y <= 7; y++) {
    const half = Math.round((y * 10) / 7);
    for (let x = mid - half; x <= mid + half; x++) {
      const edge = x === mid - half || x === mid + half || y === 0;
      put(canvas, x, y, edge ? 'K' : 'L');
    }
  }
  // A carta, aparecendo.
  box(canvas, 6, 3, 9, 8, 'W');
  for (let x = 8; x <= 12; x++) put(canvas, x, 5, 'M');
  for (let x = 8; x <= 11; x++) put(canvas, x, 7, 'M');
  // Frente do envelope.
  box(canvas, 0, 7, width, height - 7, 'W');
  for (let x = 1; x <= 10; x++) {
    const y = 8 + Math.round(((x - 1) * 6) / 9);
    put(canvas, x, y, 'M');
    put(canvas, width - 1 - x, y, 'M');
  }
  blit(canvas, ['.R.R.', 'RRRRR', '.RRR.', '..R..'], 8, 13);
  return toGrid(canvas);
}

export type EnvelopeKind = 'closed' | 'open';

/** SVG do envelope. A largura é definida por `size`; a altura segue a proporção (CSS `height: auto`). */
export function envelopeSvg(kind: EnvelopeKind, name: StampName, size: number, className = 'cor-envelope'): string {
  const grid = kind === 'closed' ? closedEnvelope(name) : openEnvelope();
  return pixelSvg(grid, size, PALETTE, className);
}
