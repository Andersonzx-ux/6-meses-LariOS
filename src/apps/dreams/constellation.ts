/** Funções puras para posicionar estrelas e ligá-las em constelações. */

export interface Pos {
  x: number;
  y: number;
}

export interface Point extends Pos {
  id: string;
}

export type Edge = readonly [string, string];

const frac = (value: number): number => value - Math.floor(value);

export const distance = (a: Pos, b: Pos): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Limites do céu onde cabem estrelas novas (em %). */
const AREA = { x0: 8, x1: 92, y0: 10, y1: 88 } as const;

/**
 * Escolhe um lugar para uma estrela nova, longe das que já existem.
 * Usa uma sequência determinística (a mesma entrada dá a mesma posição),
 * então testar e reproduzir é simples.
 */
export function placeStar(existing: readonly Pos[], minGap = 15): Pos {
  let best: Pos = { x: 50, y: 50 };
  let bestGap = -1;
  for (let i = 1; i <= 240; i++) {
    const candidate: Pos = {
      x: Math.round((AREA.x0 + frac(0.5 + i * 0.7548776662466927) * (AREA.x1 - AREA.x0)) * 10) / 10,
      y: Math.round((AREA.y0 + frac(0.5 + i * 0.5698402909980532) * (AREA.y1 - AREA.y0)) * 10) / 10,
    };
    const gap = existing.length === 0 ? Infinity : Math.min(...existing.map((pos) => distance(pos, candidate)));
    if (gap >= minGap) return candidate;
    if (gap > bestGap) {
      best = candidate;
      bestGap = gap;
    }
  }
  return best;
}

/** Ordem de visita "sempre a mais próxima", começando pelo primeiro ponto. */
export function chainOrder(points: readonly Point[]): Point[] {
  const left = [...points];
  const first = left.shift();
  if (!first) return [];
  const order = [first];
  while (left.length > 0) {
    const last = order[order.length - 1]!;
    let nearest = 0;
    for (let i = 1; i < left.length; i++) {
      if (distance(left[i]!, last) < distance(left[nearest]!, last)) nearest = i;
    }
    order.push(left.splice(nearest, 1)[0]!);
  }
  return order;
}

/** Segmentos de uma constelação em cadeia (A-B, B-C, ...). */
export function chainEdges(points: readonly Point[]): Edge[] {
  const order = chainOrder(points);
  return order.slice(1).map((point, i) => [order[i]!.id, point.id] as const);
}

/** Árvore geradora mínima (Prim): liga todas as estrelas com o menor traço possível. */
export function treeEdges(points: readonly Point[]): Edge[] {
  const first = points[0];
  if (!first) return [];
  const inside = [first];
  const outside = points.slice(1);
  const edges: Edge[] = [];
  while (outside.length > 0) {
    let best: { from: Point; index: number; gap: number } | null = null;
    for (const from of inside) {
      outside.forEach((candidate, index) => {
        const gap = distance(from, candidate);
        if (!best || gap < best.gap) best = { from, index, gap };
      });
    }
    if (!best) break;
    const picked = best as { from: Point; index: number; gap: number };
    const next = outside.splice(picked.index, 1)[0]!;
    edges.push([picked.from.id, next.id]);
    inside.push(next);
  }
  return edges;
}
