export interface ElOptions {
  class?: string;
  text?: string;
  attrs?: Record<string, string>;
}

/** Cria um elemento com classe, texto e atributos. Nunca interpreta HTML. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options: ElOptions = {},
  ...children: Array<Node | null | undefined>
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (options.class) node.className = options.class;
  if (options.text !== undefined) node.textContent = options.text;
  if (options.attrs) {
    for (const [key, value] of Object.entries(options.attrs)) node.setAttribute(key, value);
  }
  for (const child of children) if (child) node.append(child);
  return node;
}

/** Converte uma string SVG confiável (gerada internamente) em elemento. */
export function svgToElement(svg: string): SVGElement {
  const template = document.createElement('template');
  template.innerHTML = svg.trim();
  return template.content.firstElementChild as SVGElement;
}

/** Chama `onOutside` quando o usuário pressiona fora de todos os elementos. */
export function onOutsidePress(
  inside: () => Array<HTMLElement | null>,
  onOutside: () => void,
): () => void {
  const listener = (event: PointerEvent) => {
    const target = event.target as Node | null;
    if (!target) return;
    if (inside().some((node) => node?.contains(target))) return;
    onOutside();
  };
  document.addEventListener('pointerdown', listener, true);
  return () => document.removeEventListener('pointerdown', listener, true);
}

export const COMPACT_QUERY = '(max-width: 720px)';

export function isCompactViewport(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia(COMPACT_QUERY).matches;
}

export function prefersCoarsePointer(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
}
