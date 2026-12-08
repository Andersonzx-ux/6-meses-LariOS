import { el, svgToElement } from '../../utils/dom';
import { motionReduced } from '../meu-lugar-favorito/effects';
import { PENCIL, SHEET_SIZE, sheetGrid, svg } from './art';
import { createBar } from './Bar';
import { COPY } from './data';

export interface ContinuesDeps {
  onPrev: () => void;
  onCover: () => void;
  onDesktop: () => void;
  onIndex: () => void;
  onRandom?: () => void;
}

export interface ContinuesHandle {
  element: HTMLElement;
  focus(): void;
}

/** "A história continua...": o final aberto, com uma próxima página em branco esperando. */
export function createContinues(deps: ContinuesDeps): ContinuesHandle {
  const reduced = motionReduced();
  const heading = el('h2', { class: 'us-end__title', text: COPY.continuesTitle, attrs: { tabindex: '-1' } });
  const lines = COPY.continuesLines.map((text, i) => {
    const p = el('p', { text });
    if (!reduced) p.style.animationDelay = `${0.3 + i * 0.7}s`;
    return p;
  });

  const sheet = el(
    'figure',
    { class: 'us-sheet' },
    el('span', { class: 'us-sheet__paper', attrs: { 'aria-hidden': 'true' } }, svgToElement(svg(sheetGrid(), SHEET_SIZE.width * 6, 'us-pixel')), el('span', { class: 'us-sheet__pencil' }, svgToElement(svg(PENCIL, 9 * 4, 'us-pixel')))),
    el('figcaption', { text: COPY.continuesBlank }),
  );

  const cover = el('button', { class: 'btn us-end__cover', text: COPY.backToStart, attrs: { type: 'button' } });
  const desktop = el('button', { class: 'btn us-end__desktop', text: COPY.toDesktop, attrs: { type: 'button' } });
  cover.addEventListener('click', deps.onCover);
  desktop.addEventListener('click', deps.onDesktop);

  const element = el(
    'section',
    { class: `us-end${reduced ? '' : ' is-animated'}`, attrs: { 'aria-label': COPY.continuesTitle } },
    heading,
    el('div', { class: 'us-end__lines' }, ...lines),
    sheet,
    el('p', { class: 'us-end__final', text: COPY.finalLine }),
    el('div', { class: 'us-end__actions' }, cover, desktop),
    createBar({ onPrev: deps.onPrev, onIndex: deps.onIndex, ...(deps.onRandom ? { onRandom: deps.onRandom } : {}) }),
  );

  return { element, focus: () => heading.focus() };
}
