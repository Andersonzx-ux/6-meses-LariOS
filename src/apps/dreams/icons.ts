import { MOTIFS } from '../../components/Icons/sprites';
import { PALETTE, pixelSvg, type PixelGrid, type PixelPalette } from '../../utils/pixel';
import type { DreamIcon } from './data';

/**
 * Pixel art 9x9 dos desenhos de cada sonho, na paleta do LariOS
 * (K preto, W branco, R vermelho, D vermelho escuro, L cinza claro, M cinza médio).
 */
export const DREAM_ICONS: Readonly<Record<DreamIcon, PixelGrid>> = {
  star: ['....K....', '...KRK...', '...KRK...', 'KKKKRKKKK', 'KRRRRRRRK', '.KRRRRRK.', '.KRRKRRK.', 'KRRK.KRRK', 'KKK...KKK'],
  moon: ['..KKKK...', '.KLLLK...', 'KLLLK....', 'KLLK.....', 'KLLK.....', 'KLLLK....', '.KLLLKK..', '..KKLLLK.', '....KKKK.'],
  heart: ['.KKK.KKK.', 'KRRRKRRRK', 'KRWRRRRRK', 'KRRRRRRRK', '.KRRRRRK.', '..KRRRK..', '...KRK...', '....K....', '.........'],
  sun: ['....K....', '.K..K..K.', '..KKKKK..', 'K.KRRRK.K', 'KKKRRRKKK', 'K.KRRRK.K', '..KKKKK..', '.K..K..K.', '....K....'],
  camera: ['.........', '...KKK...', 'KKKKKKKKK', 'KLLLLLLRK', 'KLKKKKKLK', 'KLKWLLKLK', 'KLKLLLKLK', 'KLKKKKKLK', 'KKKKKKKKK'],
  plane: ['....K....', '...KLK...', '...KLK...', 'KKKKLKKKK', 'KLLLLLLLK', '.KKKLKKK.', '...KLK...', '..KLLLK..', '..KKKKK..'],
  cake: ['....R....', '....K....', '.KKKKKKK.', '.KWWRWWK.', 'KKKKKKKKK', 'KLLLLLLLK', 'KRRRRRRRK', 'KLLLLLLLK', 'KKKKKKKKK'],
  film: ['.........', 'KKKKKKKKK', 'KRRKLLKRK', 'KKKKKKKKK', 'KLLLLLLLK', 'KLLLRLLLK', 'KLLRRRLLK', 'KLLLLLLLK', 'KKKKKKKKK'],
  mountain: ['.........', '...K.....', '..KWK.K..', '.KWLLKLK.', 'KWLLLLLLK', 'KLLMLLMLK', 'KLMMMLMMK', 'KMMMMMMMK', 'KKKKKKKKK'],
  house: ['....K....', '...KRK...', '..KRRRK..', '.KRRRRRK.', 'KKKKKKKKK', '.KWWWWWK.', '.KWWKLWK.', '.KWWKLWK.', '.KKKKKKK.'],
};

export const ICON_NAMES = Object.keys(DREAM_ICONS) as DreamIcon[];

export const dreamIconSvg = (name: DreamIcon, size: number, className = 'drm-pixel'): string =>
  pixelSvg(DREAM_ICONS[name], size, PALETTE, className);

/** Paleta para desenhos sobre o céu escuro: o "preto" some no fundo. */
export const SKY_PALETTE: PixelPalette = {
  K: '#10121c',
  W: '#ffffff',
  L: '#cfd3e4',
  M: '#8a90a8',
  R: '#e8525d',
  D: '#8f1420',
};

/** Estrela de um sonho que ainda é só desejo (branca) e de um já vivido (vermelha). */
export const skyStarSvg = (done: boolean, size: number, className = 'drm-pixel'): string =>
  pixelSvg(done ? DREAM_ICONS.star : MOTIFS.starLight, size, SKY_PALETTE, className);

export const skyHeartSvg = (size: number, className = 'drm-pixel'): string => pixelSvg(MOTIFS.heart, size, SKY_PALETTE, className);
export const skySparkleSvg = (size: number, className = 'drm-pixel'): string => pixelSvg(MOTIFS.sparkle, size, SKY_PALETTE, className);
