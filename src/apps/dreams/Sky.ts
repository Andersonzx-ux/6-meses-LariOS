import { el, svgToElement } from '../../utils/dom';
import { burstHearts, centerIn, motionReduced } from '../meu-lugar-favorito/effects';
import { chainEdges, treeEdges, type Edge, type Point } from './constellation';
import { categoryLabel, CATEGORIES, COPY, SURPRISES, type DreamCategory } from './data';
import { skyHeartSvg, skySparkleSvg, skyStarSvg } from './icons';
import type { DreamStatus, ResolvedDream } from './store';

export type SkyMode = 'ceu' | 'universo';
export type SkyFilter = DreamCategory | 'all';

export interface SkyDeps {
  dreams: readonly ResolvedDream[];
  mode: SkyMode;
  filter: SkyFilter;
  /** Estrela recém-acesa: ganha uma animação de nascimento. */
  newId?: string | null;
  onSelect: (id: string) => void;
}

export interface SkyHandle {
  element: HTMLElement;
  /** Foca a estrela de um sonho, se estiver visível. */
  focusDream(id: string): void;
  destroy(): void;
}

const SVG_NS = 'http://www.w3.org/2000/svg';
const STATUS_LABEL: Record<DreamStatus, string> = { dream: COPY.statusDream, waiting: COPY.statusWaiting, done: COPY.statusDone };

/** Pontinhos de fundo, sempre os mesmos (gerador congruente simples). */
function dust(count: number): HTMLElement[] {
  let seed = 7;
  const next = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  return Array.from({ length: count }, () => {
    const dot = el('span', { class: 'drm-dust', attrs: { 'aria-hidden': 'true' } });
    dot.style.left = `${(next() * 100).toFixed(1)}%`;
    dot.style.top = `${(next() * 100).toFixed(1)}%`;
    dot.style.setProperty('--d', `${(next() * 4).toFixed(2)}s`);
    if (next() > 0.8) dot.classList.add('is-big');
    return dot;
  });
}

function line(from: { x: number; y: number }, to: { x: number; y: number }, className: string): SVGLineElement {
  const node = document.createElementNS(SVG_NS, 'line');
  node.setAttribute('x1', String(from.x));
  node.setAttribute('y1', String(from.y));
  node.setAttribute('x2', String(to.x));
  node.setAttribute('y2', String(to.y));
  node.setAttribute('class', className);
  return node;
}

function edgesFor(mode: SkyMode, visible: readonly ResolvedDream[]): Edge[] {
  const point = (dream: ResolvedDream): Point => ({ id: dream.id, x: dream.x, y: dream.y });
  if (mode === 'universo') return treeEdges(visible.map(point));
  return CATEGORIES.flatMap((category) => chainEdges(visible.filter((dream) => dream.category === category.id).map(point)));
}

/** O céu: estrelas, constelações, pequenas surpresas e, de vez em quando, um coração passando. */
export function createSky(deps: SkyDeps): SkyHandle {
  const { mode } = deps;
  const reduced = motionReduced();
  const visible = mode === 'universo' || deps.filter === 'all' ? deps.dreams : deps.dreams.filter((dream) => dream.category === deps.filter);
  const timers: number[] = [];

  const sky = el('div', { class: `drm-sky drm-sky--${mode}${reduced ? '' : ' is-entering'}`, attrs: { role: 'group', 'aria-label': mode === 'universo' ? COPY.tabUniverse : COPY.tabSky } });
  sky.append(...dust(46));

  /* ------------------------------ Constelações ------------------------------ */
  const lines = document.createElementNS(SVG_NS, 'svg');
  lines.setAttribute('class', 'drm-lines');
  lines.setAttribute('viewBox', '0 0 100 100');
  lines.setAttribute('preserveAspectRatio', 'none');
  lines.setAttribute('aria-hidden', 'true');
  const byId = new Map(visible.map((dream) => [dream.id, dream]));
  for (const [a, b] of edgesFor(mode, visible)) {
    const from = byId.get(a);
    const to = byId.get(b);
    if (from && to) lines.append(line(from, to, `drm-line${from.status === 'done' && to.status === 'done' ? ' is-done' : ''}`));
  }
  if (mode === 'universo') {
    const [p, q, r] = SURPRISES.constellation.points;
    lines.append(line(p, q, 'drm-line drm-line--secret'), line(q, r, 'drm-line drm-line--secret'));
  }
  sky.append(lines);

  /* ---------------------------------- Estrelas ---------------------------------- */
  const buttons = new Map<string, HTMLButtonElement>();
  visible.forEach((dream, index) => {
    const label = `${dream.name}. ${categoryLabel(dream.category)}. ${STATUS_LABEL[dream.status]}`;
    const star = el(
      'button',
      { class: `drm-star is-${dream.status}${dream.id === deps.newId ? ' is-born' : ''}`, attrs: { type: 'button', 'data-dream-id': dream.id, 'aria-label': label } },
      el('span', { class: 'drm-star__art', attrs: { 'aria-hidden': 'true' } }, svgToElement(skyStarSvg(dream.status === 'done', dream.status === 'waiting' ? 30 : 24))),
      el('span', { class: 'drm-star__label', text: dream.name, attrs: { 'aria-hidden': 'true' } }),
    );
    star.style.left = `${dream.x}%`;
    star.style.top = `${dream.y}%`;
    star.style.setProperty('--d', `${((index * 0.37) % 3).toFixed(2)}s`);
    star.style.setProperty('--enter', `${(0.15 + index * 0.06).toFixed(2)}s`);
    star.addEventListener('click', () => deps.onSelect(dream.id));
    buttons.set(dream.id, star);
    sky.append(star);
  });

  /* ------------------------------ Pequenas surpresas ------------------------------ */
  const whisper = el('p', { class: 'drm-whisper', attrs: { role: 'status' } });
  whisper.hidden = true;
  let whisperTimer: number | undefined;
  const reveal = (message: string, at: HTMLElement): void => {
    window.clearTimeout(whisperTimer);
    whisper.textContent = message;
    whisper.hidden = false;
    whisper.classList.remove('is-shown');
    void whisper.offsetWidth; // reinicia a animação
    whisper.classList.add('is-shown');
    burstHearts(sky, centerIn(sky, at), 6);
    whisperTimer = window.setTimeout(() => whisper.classList.remove('is-shown'), 8000);
  };

  if (mode === 'ceu') {
    const secret = el('button', { class: 'drm-secret', attrs: { type: 'button', 'aria-label': 'Uma estrelinha escondida' } }, el('span', { attrs: { 'aria-hidden': 'true' } }, svgToElement(skySparkleSvg(14))));
    secret.style.left = `${SURPRISES.star.x}%`;
    secret.style.top = `${SURPRISES.star.y}%`;
    secret.addEventListener('click', () => reveal(SURPRISES.star.message, secret));
    sky.append(secret);
  } else {
    const points = SURPRISES.constellation.points;
    for (const p of points) {
      const dot = el('span', { class: 'drm-secret-dot', attrs: { 'aria-hidden': 'true' } }, svgToElement(skySparkleSvg(10)));
      dot.style.left = `${p.x}%`;
      dot.style.top = `${p.y}%`;
      sky.append(dot);
    }
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const hit = el('button', { class: 'drm-secret-hit', attrs: { type: 'button', 'aria-label': 'Uma constelaçãozinha escondida' } });
    hit.style.left = `${Math.min(...xs) - 4}%`;
    hit.style.top = `${Math.min(...ys) - 5}%`;
    hit.style.width = `${Math.max(...xs) - Math.min(...xs) + 8}%`;
    hit.style.height = `${Math.max(...ys) - Math.min(...ys) + 10}%`;
    hit.addEventListener('click', () => reveal(SURPRISES.constellation.message, hit));
    sky.append(hit);
  }
  sky.append(whisper);

  /* Um coraçãozinho que passa de vez em quando. */
  const floatHeart = (): void => {
    const heart = el('span', { class: 'drm-floater', attrs: { 'aria-hidden': 'true' } }, svgToElement(skyHeartSvg(12)));
    heart.style.left = `${12 + Math.random() * 76}%`;
    sky.append(heart);
    timers.push(window.setTimeout(() => heart.remove(), 7000));
    schedule(14000 + Math.random() * 10000);
  };
  const schedule = (delay: number): void => {
    timers.push(window.setTimeout(floatHeart, delay));
  };
  if (!reduced) schedule(7000 + Math.random() * 5000);

  return {
    element: sky,
    focusDream: (id) => buttons.get(id)?.focus(),
    destroy: () => {
      for (const id of timers) window.clearTimeout(id);
      window.clearTimeout(whisperTimer);
    },
  };
}
