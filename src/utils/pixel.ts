/**
 * Utilitários de pixel art: cada sprite é uma grade de caracteres e uma
 * paleta. A saída é SVG com `crispEdges`, que escala sem borrar.
 */
export type PixelGrid = readonly string[];
export type PixelPalette = Readonly<Record<string, string>>;

/** Paleta única do sistema: branco, vermelho, preto e cinzas. */
export const PALETTE: PixelPalette = {
  K: '#1b1b1b', // preto (contorno)
  W: '#ffffff', // branco
  R: '#d4202e', // vermelho
  D: '#8f1420', // vermelho escuro
  L: '#d9d9d9', // cinza claro
  M: '#8c8c8c', // cinza médio
};

/** Gera os `<rect>` de uma grade, juntando pixels vizinhos da mesma cor. */
export function pixelRects(
  grid: PixelGrid,
  palette: PixelPalette = PALETTE,
  offsetX = 0,
  offsetY = 0,
): string {
  const rects: string[] = [];
  grid.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const char = row[x]!;
      let end = x + 1;
      while (end < row.length && row[end] === char) end++;
      const fill = palette[char];
      if (fill) {
        rects.push(
          `<rect x="${x + offsetX}" y="${y + offsetY}" width="${end - x}" height="1" fill="${fill}"/>`,
        );
      }
      x = end;
    }
  });
  return rects.join('');
}

export function pixelSvg(
  grid: PixelGrid,
  size: number,
  palette: PixelPalette = PALETTE,
  className = 'pixel-icon',
): string {
  const width = grid[0]?.length ?? 0;
  const height = grid.length;
  return (
    `<svg class="${className}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" ` +
    `width="${size}" height="${size}" shape-rendering="crispEdges" aria-hidden="true" focusable="false">` +
    pixelRects(grid, palette) +
    `</svg>`
  );
}

export function svgDataUri(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
