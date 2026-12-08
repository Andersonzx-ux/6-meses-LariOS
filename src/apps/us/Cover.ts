import { el, svgToElement } from '../../utils/dom';
import { COVER_SIZE, coverGrid, svg } from './art';
import { createBar } from './Bar';
import { COPY, COVER_PHOTO, PROVISIONAL, type Photo } from './data';
import { createPhotoBlock } from './Photos';

export interface CoverDeps {
  photo?: Photo | undefined;
  onOpen: () => void;
  onIndex: () => void;
  onRandom: () => void;
  canRandom: boolean;
}

export interface CoverHandle {
  element: HTMLElement;
  focus(): void;
  destroy(): void;
}

/** A capa do álbum: título, a foto especial (ou uma ilustração em pixel art) e a abertura. */
export function createCover(deps: CoverDeps): CoverHandle {
  const photo = deps.photo ?? COVER_PHOTO;
  const art = photo
    ? createPhotoBlock([photo])
    : { element: el('figure', { class: 'us-cover__art' }, el('span', { attrs: { 'aria-hidden': 'true' } }, svgToElement(svg(coverGrid(), COVER_SIZE.width * 8, 'us-pixel'))), el('figcaption', { text: COPY.coverPlaceholder })), destroy: () => undefined };

  const title = el('h2', { class: 'us-cover__title', text: COPY.coverTitle, attrs: { tabindex: '-1' } });
  const element = el(
    'section',
    { class: 'us-cover', attrs: { 'aria-label': 'Capa do álbum' } },
    PROVISIONAL ? el('span', { class: 'us-provisional', text: COPY.provisional, attrs: { title: COPY.provisionalHint } }) : null,
    el('span', { class: 'us-cover__spine', attrs: { 'aria-hidden': 'true' } }),
    el('div', { class: 'us-cover__head' }, title, el('p', { class: 'us-cover__subtitle', text: COPY.coverSubtitle }), el('p', { class: 'us-cover__tagline', text: COPY.coverTagline })),
    art.element,
    el('p', { class: 'us-cover__quote', text: COPY.coverQuote }),
    createBar({ onNext: deps.onOpen, nextLabel: COPY.coverOpen, onIndex: deps.onIndex, ...(deps.canRandom ? { onRandom: deps.onRandom } : {}) }),
  );

  return { element, focus: () => title.focus(), destroy: () => art.destroy() };
}
