import { MOTIFS } from '../../components/Icons/sprites';
import { type PixelGrid } from '../../utils/pixel';

/**
 * Pixel art do Mood, desenhada por código na paleta do LariOS
 * (K preto, W branco, R vermelho, D vermelho escuro, L cinza claro, M cinza médio).
 *
 * Uma "cena" é um personagem (a carinha e o corpinho) mais alguns adereços soltos,
 * que a animação move um a um (corações, nuvens, almofada, janela...).
 */

export type FaceId = 'happy' | 'love' | 'miss' | 'tired' | 'sad' | 'anxious' | 'needy' | 'quiet';
export type AnimationId = 'sunshine' | 'approach' | 'hug-heart' | 'rest' | 'comfort' | 'breathe' | 'heart-rain' | 'window';

export const FACE_IDS: readonly FaceId[] = ['happy', 'love', 'miss', 'tired', 'sad', 'anxious', 'needy', 'quiet'];
export const ANIMATION_IDS: readonly AnimationId[] = ['sunshine', 'approach', 'hug-heart', 'rest', 'comfort', 'breathe', 'heart-rain', 'window'];

/** Tamanho da cena, em "pixels de arte". */
export const SCENE = { width: 24, height: 20 } as const;
export const CHARACTER = { width: 12, height: 13 } as const;

/* ------------------------------- Personagem ------------------------------- */

const HEAD: PixelGrid = [
  '..KKKKKKKK..',
  '.KWWWWWWWWK.',
  'KWWWWWWWWWWK',
  'KWWWWWWWWWWK',
  'KWWWWWWWWWWK',
  'KWWWWWWWWWWK',
  'KWWWWWWWWWWK',
  '.KWWWWWWWWK.',
  '..KKKKKKKK..',
];

const BODY: PixelGrid = ['..KRRRRRRK..', '.KRRRRRRRRK.', '.KRRRRRRRRK.', '.KKKKKKKKKK.'];

type Dot = readonly [x: number, y: number, char: string];

const dots = (char: string, ...points: Array<readonly [number, number]>): Dot[] => points.map(([x, y]) => [x, y, char] as const);

const cheeks = (row: number): Dot[] => dots('R', [1, row], [2, row], [9, row], [10, row]);

/** Rosto de cada sentimento: pontos sobre a cabeça (x, y e letra da paleta). */
const FACES: Readonly<Record<FaceId, readonly Dot[]>> = {
  // olhos sorrindo e boca aberta
  happy: [
    ...dots('K', [2, 4], [3, 3], [4, 4], [7, 4], [8, 3], [9, 4], [4, 5], [7, 5], [5, 6], [6, 6]),
    ...dots('R', [5, 5], [6, 5]),
    ...cheeks(5),
  ],
  // olhos de coração
  love: [
    ...dots('R', [2, 3], [4, 3], [2, 4], [3, 4], [4, 4], [3, 5], [7, 3], [9, 3], [7, 4], [8, 4], [9, 4], [8, 5]),
    ...dots('K', [4, 6], [5, 7], [6, 7], [7, 6]),
    ...cheeks(6),
  ],
  // olhinhos para cima e um sorriso pequeno
  miss: [
    ...dots('K', [3, 3], [3, 4], [8, 3], [8, 4], [5, 6], [6, 6]),
    ...dots('W', [3, 3], [8, 3]),
    ...dots('K', [2, 2], [9, 2]),
    ...cheeks(5),
  ],
  // olhos fechados e boquinha
  tired: [...dots('K', [2, 4], [3, 4], [4, 4], [7, 4], [8, 4], [9, 4], [5, 6], [6, 6]), ...cheeks(5)],
  // olhos baixos, uma lágrima e a boca para baixo
  sad: [...dots('K', [3, 3], [3, 4], [8, 3], [8, 4], [4, 7], [5, 6], [6, 6], [7, 7]), ...dots('M', [3, 5], [3, 6])],
  // olhos arregalados e boca ondulada
  anxious: [
    ...dots('K', [2, 3], [3, 3], [2, 4], [3, 4], [8, 3], [9, 3], [8, 4], [9, 4], [4, 7], [5, 6], [6, 7], [7, 6]),
    ...dots('W', [2, 3], [8, 3]),
  ],
  // olhos brilhantes pedindo carinho
  needy: [
    ...dots('K', [2, 3], [3, 3], [2, 4], [3, 4], [8, 3], [9, 3], [8, 4], [9, 4], [5, 6], [6, 6], [5, 7], [6, 7]),
    ...dots('W', [3, 3], [9, 3]),
    ...cheeks(6),
  ],
  // olhos fechados em paz
  quiet: [...dots('K', [3, 4], [8, 4], [4, 5], [5, 6], [6, 6], [7, 5]), ...cheeks(5)],
};

/** Grade 12x13 do personagem (cabeça com o rosto + corpinho vermelho). */
export function characterGrid(face: FaceId): PixelGrid {
  const rows = HEAD.map((row) => [...row]);
  for (const [x, y, char] of FACES[face]) {
    const row = rows[y];
    if (row && x >= 0 && x < row.length) row[x] = char;
  }
  return [...rows.map((row) => row.join('')), ...BODY];
}

/* --------------------------------- Adereços --------------------------------- */

export const HEART_SMALL: PixelGrid = MOTIFS.heart;

/** Coração pequenininho, para os que flutuam e caem. */
export const HEART_TINY: PixelGrid = ['.R.R.', 'RRRRR', 'RRRRR', '.RRR.', '..R..'];

export const HEART_MEDIUM: PixelGrid = [
  '.RRR.RRR.',
  'RRRRRRRRR',
  'RWRRRRRRR',
  'RRRRRRRRR',
  '.RRRRRRR.',
  '..RRRRR..',
  '...RRR...',
  '....R....',
];

export const CLOUD: PixelGrid = ['...LLL...', '.LLLLLLL.', 'LLLLLLLLL', '.MMMMMMM.'];

export const PILLOW: PixelGrid = ['.KKKKKKKKKKKK.', 'KLLLLLLLLLLLLK', 'KLLLLLLLLLLLLK', '.KKKKKKKKKKKK.'];

export const Z_LETTER: PixelGrid = ['MMMMM', '...M.', '..M..', '.M...', 'MMMMM'];

export const STAR_SMALL: PixelGrid = ['.W.', 'WWW', '.W.'];

export const WINDOW: PixelGrid = [
  'KKKKKKKKKKKKKKKK',
  'KLLLLLLLLLLLLLLK',
  'KLMMMMMLLMMMMMLK',
  'KLMMMMMLLMMMMMLK',
  'KLMMMMMLLMMMMMLK',
  'KLMMMMMLLMMMMMLK',
  'KLLLLLLLLLLLLLLK',
  'KLMMMMMLLMMMMMLK',
  'KLMMMMMLLMMMMMLK',
  'KLMMMMMLLMMMMMLK',
  'KLMMMMMLLMMMMMLK',
  'KLLLLLLLLLLLLLLK',
  'KKKKKKKKKKKKKKKK',
];

export const SPARKLE: PixelGrid = MOTIFS.sparkle;

export interface Prop {
  grid: PixelGrid;
  /** Posição na cena, em pixels de arte. */
  x: number;
  y: number;
  /** Classe CSS que dá o movimento (veja mood.css). */
  motion: string;
  /** Atraso do movimento, em segundos. */
  delay?: number;
  /** Deslocamento inicial, em pixels de arte (usado pelos movimentos de aproximação). */
  from?: number;
  /** Fica atrás do personagem. */
  behind?: boolean;
}

export interface SceneArt {
  characterX: number;
  characterY: number;
  /** Movimento do personagem. */
  characterMotion: string;
  props: readonly Prop[];
}

/** Os adereços e o movimento de cada animação. */
export function sceneArt(animation: AnimationId): SceneArt {
  switch (animation) {
    case 'sunshine':
      return {
        characterX: 6,
        characterY: 5,
        characterMotion: 'm-bob',
        props: [
          { grid: HEART_TINY, x: 0, y: 9, motion: 'm-floatup', delay: 0 },
          { grid: HEART_TINY, x: 19, y: 10, motion: 'm-floatup', delay: 1.1 },
          { grid: HEART_TINY, x: 18, y: 3, motion: 'm-floatup', delay: 2.1 },
          { grid: SPARKLE, x: 1, y: 2, motion: 'm-twinkle', delay: 0.4 },
        ],
      };
    case 'approach':
      return {
        characterX: 6,
        characterY: 7,
        characterMotion: 'm-bob',
        props: [
          { grid: HEART_SMALL, x: 6, y: 1, motion: 'm-approach', from: -6 },
          { grid: HEART_SMALL, x: 11, y: 1, motion: 'm-approach', from: 6 },
        ],
      };
    case 'hug-heart':
      return {
        characterX: 6,
        characterY: 3,
        characterMotion: 'm-sway',
        props: [{ grid: HEART_MEDIUM, x: 8, y: 12, motion: 'm-pulse' }],
      };
    case 'rest':
      return {
        characterX: 6,
        characterY: 4,
        characterMotion: 'm-rest',
        props: [
          { grid: PILLOW, x: 5, y: 15, motion: 'm-still', behind: true },
          { grid: Z_LETTER, x: 19, y: 4, motion: 'm-floatup', delay: 0 },
          { grid: Z_LETTER, x: 18, y: 1, motion: 'm-floatup', delay: 1.4 },
        ],
      };
    case 'comfort':
      return {
        characterX: 4,
        characterY: 4,
        characterMotion: 'm-sway',
        props: [{ grid: HEART_SMALL, x: 14, y: 10, motion: 'm-hug', from: 6 }],
      };
    case 'breathe':
      return {
        characterX: 6,
        characterY: 5,
        characterMotion: 'm-breathe',
        props: [
          { grid: CLOUD, x: 0, y: 2, motion: 'm-drift', behind: true },
          { grid: CLOUD, x: 15, y: 4, motion: 'm-drift', delay: 1.5, behind: true },
          { grid: SPARKLE, x: 2, y: 12, motion: 'm-twinkle', delay: 0.6 },
          { grid: SPARKLE, x: 17, y: 12, motion: 'm-twinkle', delay: 1.2 },
        ],
      };
    case 'heart-rain':
      return {
        characterX: 6,
        characterY: 3,
        characterMotion: 'm-bob',
        props: [
          { grid: HEART_MEDIUM, x: 8, y: 12, motion: 'm-pulse' },
          { grid: HEART_TINY, x: 1, y: 0, motion: 'm-rain', delay: 0 },
          { grid: HEART_TINY, x: 5, y: 0, motion: 'm-rain', delay: 0.7 },
          { grid: HEART_TINY, x: 16, y: 0, motion: 'm-rain', delay: 0.3 },
          { grid: HEART_TINY, x: 19, y: 0, motion: 'm-rain', delay: 1.1 },
          { grid: HEART_TINY, x: 10, y: 0, motion: 'm-rain', delay: 1.6 },
        ],
      };
    case 'window':
      return {
        characterX: 11,
        characterY: 5,
        characterMotion: 'm-sway',
        props: [
          { grid: WINDOW, x: 0, y: 3, motion: 'm-still', behind: true },
          { grid: STAR_SMALL, x: 3, y: 6, motion: 'm-twinkle', behind: true },
          { grid: STAR_SMALL, x: 10, y: 10, motion: 'm-twinkle', delay: 1, behind: true },
        ],
      };
  }
}
