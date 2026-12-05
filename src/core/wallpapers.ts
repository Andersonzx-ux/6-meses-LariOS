import { MOTIFS } from '../components/Icons/sprites';
import type { WallpaperId } from '../types';
import { PALETTE, pixelRects, svgDataUri } from '../utils/pixel';

export interface WallpaperDefinition {
  id: WallpaperId;
  name: string;
  /** Tom do papel de parede, usado para escolher a cor dos textos. */
  tone: 'light' | 'dark';
  /** Valor da propriedade CSS `background`. */
  background: string;
}

/** Monta uma tile SVG com motivos pixelados espalhados. */
function motifTile(
  size: number,
  items: Array<{ grid: readonly string[]; x: number; y: number }>,
  scale: number,
  opacity: number,
): string {
  const body = items
    .map(
      ({ grid, x, y }) =>
        `<g transform="translate(${x} ${y}) scale(${scale})">${pixelRects(grid, PALETTE)}</g>`,
    )
    .join('');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" ` +
    `viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">` +
    `<g opacity="${opacity}">${body}</g></svg>`;
  return svgDataUri(svg);
}

const heartsAndSparkles = motifTile(
  320,
  [
    { grid: MOTIFS.heart, x: 40, y: 48 },
    { grid: MOTIFS.sparkle, x: 210, y: 90 },
    { grid: MOTIFS.heart, x: 140, y: 210 },
    { grid: MOTIFS.sparkle, x: 30, y: 250 },
    { grid: MOTIFS.sparkle, x: 270, y: 260 },
  ],
  3,
  1,
);

const stars = motifTile(
  200,
  [
    { grid: MOTIFS.starLight, x: 30, y: 40 },
    { grid: MOTIFS.starLight, x: 140, y: 100 },
    { grid: MOTIFS.starLight, x: 70, y: 160 },
    { grid: MOTIFS.heart, x: 160, y: 20 },
  ],
  2,
  0.45,
);

const checker =
  'conic-gradient(#e4e4e4 25%, transparent 0 50%, #e4e4e4 0 75%, transparent 0) 0 0 / 56px 56px';

export const WALLPAPERS: readonly WallpaperDefinition[] = [
  {
    id: 'xadrez',
    name: 'Xadrez',
    tone: 'light',
    background: `${heartsAndSparkles} 0 0 / 320px 320px, ${checker}, #f6f6f6`,
  },
  {
    id: 'listras',
    name: 'Listras',
    tone: 'light',
    background: `${heartsAndSparkles} 0 0 / 320px 320px, repeating-linear-gradient(135deg, #ffffff 0 18px, #e9e9e9 18px 36px)`,
  },
  {
    id: 'bolinhas',
    name: 'Bolinhas',
    tone: 'light',
    background:
      `${heartsAndSparkles} 0 0 / 320px 320px, ` +
      'radial-gradient(circle, #d6d6d6 0 5px, transparent 5.5px) 0 0 / 32px 32px, ' +
      'radial-gradient(circle, #d6d6d6 0 5px, transparent 5.5px) 16px 16px / 32px 32px, #fafafa',
  },
  {
    id: 'noite',
    name: 'Noite',
    tone: 'dark',
    background: `${stars} 0 0 / 200px 200px, radial-gradient(ellipse at 50% 30%, #2c2c33, #17171b 70%)`,
  },
];

export function wallpaperById(id: WallpaperId): WallpaperDefinition {
  return WALLPAPERS.find((item) => item.id === id) ?? WALLPAPERS[0]!;
}
