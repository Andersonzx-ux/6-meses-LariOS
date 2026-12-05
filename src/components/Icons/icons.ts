import type { IconName } from '../../types';
import { pixelSvg } from '../../utils/pixel';
import { SPRITES } from './sprites';

/**
 * Retorna o SVG do ícone. Use tamanhos múltiplos de 16 (16, 32, 48, 64)
 * para que os pixels fiquem nítidos.
 */
export function icon(name: IconName, size = 32): string {
  return pixelSvg(SPRITES[name], size);
}

export const ICON_NAMES = Object.keys(SPRITES) as IconName[];

/* Glifos dos botões de janela (10x10, herdam a cor do texto). */
const glyph = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10" width="10" height="10" ` +
  `fill="currentColor" shape-rendering="crispEdges" aria-hidden="true" focusable="false">${body}</svg>`;

export const WINDOW_GLYPHS = {
  minimize: glyph('<rect x="1" y="7" width="8" height="2"/>'),
  maximize: glyph('<path fill-rule="evenodd" d="M1 1h8v8H1z M2 4h6v4H2z"/>'),
  restore: glyph(
    '<path fill-rule="evenodd" d="M1 3h6v6H1z M2 5h4v3H2z"/><path d="M3 1h6v6H8V2H3z"/>',
  ),
  close: glyph(
    '<path d="M1.5 1.5l7 7M8.5 1.5l-7 7" stroke="currentColor" stroke-width="2" fill="none" shape-rendering="auto"/>',
  ),
} as const;
