import { MOTIFS } from '../../components/Icons/sprites';
import { el, svgToElement } from '../../utils/dom';
import { PALETTE, pixelSvg } from '../../utils/pixel';
import { COPY, PROVISIONAL, type Letter } from './data';
import { envelopeSvg } from './envelope';
import type { MailboxStore } from './store';

export type MailboxFilter = 'all' | 'favorites';

export interface MailboxDeps {
  letters: readonly Letter[];
  store: MailboxStore;
  onOpen: (id: string) => void;
}

export interface MailboxHandle {
  element: HTMLElement;
  /** Redesenha os envelopes (lida/favorita) sem perder o filtro. */
  refresh(): void;
  /** Devolve o foco ao envelope de uma carta, se ele estiver visível. */
  focusLetter(id: string): void;
}

const heart = (size: number, className = 'cor-pixel') => svgToElement(pixelSvg(MOTIFS.heart, size, PALETTE, className));

/** O cartão de um envelope na caixa de correspondências. */
function card(letter: Letter, read: boolean, favorite: boolean, onOpen: () => void): HTMLLIElement {
  const status = read ? COPY.read : COPY.unread;
  const label = [letter.title, letter.description, read ? 'Já lida' : 'Ainda não aberta', favorite ? 'Guardada no coração' : null]
    .filter(Boolean)
    .join('. ');

  const button = el(
    'button',
    { class: `cor-card${read ? ' is-read' : ' is-new'}${favorite ? ' is-favorite' : ''}`, attrs: { type: 'button', 'data-letter-id': letter.id, 'aria-label': label } },
    el('span', { class: 'cor-card__art', attrs: { 'aria-hidden': 'true' } }, svgToElement(envelopeSvg(read ? 'open' : 'closed', letter.stamp, 84))),
    el(
      'span',
      { class: 'cor-card__text' },
      el('strong', { class: 'cor-card__title', text: letter.title }),
      el('span', { class: 'cor-card__desc', text: letter.description }),
    ),
    el(
      'span',
      { class: 'cor-card__meta', attrs: { 'aria-hidden': 'true' } },
      el('span', { class: 'cor-chip', text: status }),
      favorite ? el('span', { class: 'cor-card__heart', attrs: { title: COPY.favoriteMark } }, heart(14)) : null,
    ),
  );
  button.addEventListener('click', onOpen);
  return el('li', { class: 'cor-grid__item' }, button);
}

/** A caixa de correspondências: apresentação, filtros e os envelopes. */
export function createMailbox(deps: MailboxDeps): MailboxHandle {
  const { letters, store } = deps;
  let filter: MailboxFilter = 'all';

  const progress = el('span', { class: 'cor-progress', attrs: { 'aria-live': 'polite' } });
  const grid = el('ul', { class: 'cor-grid', attrs: { 'aria-label': COPY.boxTitle } });

  const tab = (value: MailboxFilter, label: string): HTMLButtonElement => {
    const button = el('button', { class: 'cor-tab', attrs: { type: 'button', 'data-filter': value } });
    button.append(el('span', { text: label }), el('span', { class: 'cor-tab__count' }));
    button.addEventListener('click', () => {
      filter = value;
      render();
    });
    return button;
  };
  const tabAll = tab('all', COPY.filterAll);
  const tabFavorites = tab('favorites', COPY.filterFavorites);

  function render(): void {
    const shown = filter === 'favorites' ? letters.filter((letter) => store.isFavorite(letter.id)) : letters;
    const items = shown.map((letter) => card(letter, store.isRead(letter.id), store.isFavorite(letter.id), () => deps.onOpen(letter.id)));
    grid.replaceChildren(...items);
    if (shown.length === 0) {
      grid.replaceChildren(
        el(
          'li',
          { class: 'cor-empty' },
          el('span', { class: 'cor-empty__heart', attrs: { 'aria-hidden': 'true' } }, heart(28)),
          el('strong', { text: COPY.emptyFavoritesTitle }),
          el('span', { text: COPY.emptyFavoritesText }),
        ),
      );
    }
    for (const [button, value, count] of [
      [tabAll, 'all', letters.length],
      [tabFavorites, 'favorites', store.favoriteCount()],
    ] as const) {
      button.setAttribute('aria-pressed', String(filter === value));
      button.classList.toggle('is-active', filter === value);
      const counter = button.querySelector('.cor-tab__count');
      if (counter) counter.textContent = String(count);
    }
    progress.textContent = COPY.readCount(store.readCount(), letters.length);
  }

  const greeting = el(
    'section',
    { class: 'cor-greeting', attrs: { 'aria-label': 'Apresentação' } },
    el('p', { class: 'cor-greeting__hello', text: COPY.greeting }),
    ...COPY.intro.map((line) => el('p', { class: 'cor-greeting__line', text: line })),
  );

  const element = el(
    'section',
    { class: 'cor-box' },
    el(
      'header',
      { class: 'cor-header' },
      el(
        'div',
        { class: 'cor-header__main' },
        el('h2', { class: 'cor-title' }, el('span', { class: 'cor-title__heart', attrs: { 'aria-hidden': 'true' } }, heart(18)), el('span', { text: COPY.title })),
        el('p', { class: 'cor-subtitle', text: COPY.subtitle }),
      ),
      PROVISIONAL ? el('span', { class: 'cor-provisional', text: COPY.provisional, attrs: { title: COPY.provisionalHint } }) : null,
    ),
    greeting,
    el('div', { class: 'cor-toolbar' }, el('div', { class: 'cor-tabs', attrs: { role: 'group', 'aria-label': COPY.filtersLabel } }, tabAll, tabFavorites), progress),
    grid,
  );

  render();

  return {
    element,
    refresh: render,
    focusLetter: (id) => {
      [...element.querySelectorAll<HTMLElement>('.cor-card')].find((card) => card.dataset.letterId === id)?.focus();
    },
  };
}
