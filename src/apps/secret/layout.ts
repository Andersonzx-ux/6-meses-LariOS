/**
 * Onde cada objeto fica no baú, em % da área (centro do objeto).
 * "wide" vale para janelas largas (área 16:10) e "tall" para celulares (área em pé, 3:4).
 */
export interface Spot {
  wide: readonly [x: number, y: number];
  tall: readonly [x: number, y: number];
}

export const CHEST_SPOT: Spot = { wide: [50, 47], tall: [50, 46] };

export const SPOTS: Readonly<Record<string, Spot>> = {
  // Segredos
  admiro: { wide: [15, 20], tall: [20, 11] },
  memoria: { wide: [50, 13], tall: [50, 21] },
  futuro: { wide: [85, 20], tall: [80, 11] },
  promessa: { wide: [13, 55], tall: [15, 46] },
  surpresa: { wide: [87, 55], tall: [85, 46] },
  'so-porque-sim': { wide: [29, 82], tall: [25, 80] },
  // O último
  'mais-uma': { wide: [71, 82], tall: [75, 80] },
  // Escondidinhos
  'escondido-coracao': { wide: [4, 94], tall: [6, 95] },
  'escondido-estrela': { wide: [96, 5], tall: [95, 4] },
  'escondido-chave': { wide: [60, 62], tall: [59, 58] },
};
