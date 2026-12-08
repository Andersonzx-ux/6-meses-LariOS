import { el, svgToElement } from '../../utils/dom';
import { ornamentGrid, svg } from './art';
import { COPY, MOMENT_CATEGORIES, PROVISIONAL, type Entry } from './data';
import { formatShort } from './dates';
import { entryDate, type Album } from './model';

export interface IndexDeps {
  album: Album;
  onOpen: (id: string) => void;
  onClose: () => void;
}

export interface IndexHandle {
  element: HTMLElement;
  focus(): void;
}

function row(entry: Entry, album: Album, label: string, onOpen: () => void): HTMLLIElement {
  const date = formatShort(entryDate(entry, album.start));
  const button = el(
    'button',
    { class: 'us-index__item', attrs: { type: 'button', 'data-entry-id': entry.id } },
    el('span', { class: 'us-index__icon', attrs: { 'aria-hidden': 'true' } }, svgToElement(svg(ornamentGrid(entry.icon ?? 'heart'), 9 * 4, 'us-pixel'))),
    el('span', { class: 'us-index__text' }, el('span', { class: 'us-index__label', text: label }), el('strong', { class: 'us-index__title', text: entry.title })),
    date ? el('span', { class: 'us-index__date', text: date }) : null,
  );
  button.addEventListener('click', onOpen);
  return el('li', {}, button);
}

/** O índice do álbum: capítulos em ordem e, abaixo, os momentos especiais por categoria. */
export function createIndex(deps: IndexDeps): IndexHandle {
  const { album } = deps;
  const heading = el('h2', { class: 'us-index__heading', text: COPY.indexTitle, attrs: { tabindex: '-1' } });

  const chapters = el('ul', { class: 'us-index__list' }, ...album.chapters.map((chapter) => row(chapter, album, COPY.chapterOf(chapter.chapter, album.chapters.length), () => deps.onOpen(chapter.id))));

  const groups = MOMENT_CATEGORIES.map((category) => ({ category, items: album.moments.filter((moment) => moment.category === category.id) })).filter((group) => group.items.length > 0);
  const moments =
    groups.length > 0
      ? el(
          'div',
          { class: 'us-index__groups' },
          ...groups.map((group) =>
            el('section', { class: 'us-index__group', attrs: { 'aria-label': group.category.label } }, el('h4', { class: 'us-index__group-title', text: group.category.label }), el('ul', { class: 'us-index__list' }, ...group.items.map((moment) => row(moment, album, group.category.label, () => deps.onOpen(moment.id))))),
          ),
        )
      : el('div', { class: 'us-index__empty' }, el('p', { text: COPY.indexEmpty }), PROVISIONAL ? el('p', { class: 'us-index__empty-hint', text: COPY.indexEmptyHint }) : null);

  const close = el('button', { class: 'btn btn--primary us-index__close', text: COPY.indexClose, attrs: { type: 'button' } });
  close.addEventListener('click', deps.onClose);

  const element = el(
    'section',
    { class: 'us-index', attrs: { 'aria-label': COPY.indexTitle } },
    heading,
    el('section', { class: 'us-index__section' }, el('h3', { text: COPY.indexChapters }), chapters),
    el('section', { class: 'us-index__section' }, el('h3', { text: COPY.indexMoments }), moments),
    el('div', { class: 'us-index__actions' }, close),
  );

  return { element, focus: () => heading.focus() };
}
