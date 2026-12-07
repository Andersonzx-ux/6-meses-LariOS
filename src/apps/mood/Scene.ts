import { el, svgToElement } from '../../utils/dom';
import { PALETTE, pixelSvg } from '../../utils/pixel';
import { CHARACTER, characterGrid, SCENE, sceneArt, type AnimationId, type FaceId, type Prop } from './art';

export interface SceneHandle {
  element: HTMLElement;
  /** Liga ou desliga o movimento da ilustração. */
  setLive(live: boolean): void;
}

function place(node: HTMLElement, x: number, y: number, width: number, motion: string, extra: Record<string, string> = {}): void {
  node.style.setProperty('--x', String(x));
  node.style.setProperty('--y', String(y));
  node.style.setProperty('--w', String(width));
  for (const [key, value] of Object.entries(extra)) node.style.setProperty(key, value);
  node.classList.add(motion);
}

function propElement(prop: Prop): HTMLElement {
  const width = prop.grid[0]?.length ?? 0;
  const node = el('span', { class: 'mood-prop' }, svgToElement(pixelSvg(prop.grid, width, PALETTE, 'mood-pixel')));
  place(node, prop.x, prop.y, width, prop.motion, {
    '--delay': `${prop.delay ?? 0}s`,
    '--from': String(prop.from ?? 0),
  });
  return node;
}

/**
 * Uma ilustração: o personagem com a carinha do sentimento e os adereços da animação.
 * O tamanho vem da variável CSS `--px` (tamanho de cada pixel de arte).
 */
export function createScene(face: FaceId, animation: AnimationId): SceneHandle {
  const art = sceneArt(animation);
  const character = el('span', { class: 'mood-char' }, svgToElement(pixelSvg(characterGrid(face), CHARACTER.width, PALETTE, 'mood-pixel')));
  place(character, art.characterX, art.characterY, CHARACTER.width, art.characterMotion);

  const behind = art.props.filter((prop) => prop.behind).map(propElement);
  const front = art.props.filter((prop) => !prop.behind).map(propElement);

  const element = el('div', { class: 'mood-scene', attrs: { 'aria-hidden': 'true', 'data-animation': animation, 'data-face': face } }, ...behind, character, ...front);
  element.style.setProperty('--cols', String(SCENE.width));
  element.style.setProperty('--rows', String(SCENE.height));

  return {
    element,
    setLive: (live) => element.classList.toggle('is-live', live),
  };
}
