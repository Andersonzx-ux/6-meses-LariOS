import { el, svgToElement } from '../../utils/dom';
import { CATEGORIES, categoryLabel, COPY, PROVISIONAL, type DreamCategory } from './data';
import { dreamIconSvg, skyHeartSvg, skyStarSvg } from './icons';
import { createSky, type SkyFilter, type SkyHandle } from './Sky';
import { formatDate, type DreamStore, type ResolvedDream } from './store';

export type HomeTab = 'ceu' | 'cartoes' | 'universo';

export interface HomeView {
  tab: HomeTab;
  filter: SkyFilter;
}

export interface HomeDeps {
  store: DreamStore;
  view: HomeView;
  /** Estrela recém-cadastrada, para a animação de nascimento. */
  newId?: string | null;
  onView: (view: HomeView) => void;
  onOpen: (id: string) => void;
  onAdd: () => void;
}

export interface HomeHandle {
  element: HTMLElement;
  focusDream(id: string): void;
  destroy(): void;
}

const STATUS_TEXT = { dream: COPY.statusDream, waiting: COPY.statusWaiting, done: COPY.statusDone } as const;

/** Um cartão ilustrado de um sonho. */
function dreamCard(dream: ResolvedDream, onOpen: () => void): HTMLLIElement {
  const note = dream.status === 'done' && dream.realized?.date ? formatDate(dream.realized.date) : STATUS_TEXT[dream.status];
  const button = el(
    'button',
    {
      class: `drm-card is-${dream.status}`,
      attrs: { type: 'button', 'data-dream-id': dream.id, 'aria-label': `${dream.name}. ${categoryLabel(dream.category)}. ${STATUS_TEXT[dream.status]}` },
    },
    el('span', { class: 'drm-card__art', attrs: { 'aria-hidden': 'true' } }, svgToElement(dreamIconSvg(dream.icon, 54))),
    el('span', { class: 'drm-card__text' }, el('strong', { class: 'drm-card__title', text: dream.name }), el('span', { class: 'drm-chip', text: note })),
  );
  button.addEventListener('click', onOpen);
  return el('li', { class: 'drm-cards__item' }, button);
}

/** Tela principal: cabeçalho, abas (Céu, Cartões, Nosso Universo) e o conteúdo da aba. */
export function createHome(deps: HomeDeps): HomeHandle {
  const { store, view } = deps;
  const dreams = store.all();
  let sky: SkyHandle | null = null;
  const cardButtons = new Map<string, HTMLElement>();

  const tab = (value: HomeTab, label: string): HTMLButtonElement => {
    const button = el('button', { class: `drm-tab${view.tab === value ? ' is-active' : ''}`, text: label, attrs: { type: 'button', 'aria-pressed': String(view.tab === value), 'data-tab': value } });
    button.addEventListener('click', () => deps.onView({ ...view, tab: value }));
    return button;
  };

  const chip = (value: SkyFilter, label: string): HTMLButtonElement => {
    const button = el('button', { class: `drm-filter${view.filter === value ? ' is-active' : ''}`, text: label, attrs: { type: 'button', 'aria-pressed': String(view.filter === value), 'data-filter': value } });
    button.addEventListener('click', () => deps.onView({ ...view, filter: value }));
    return button;
  };

  const add = el('button', { class: 'btn btn--primary drm-add', attrs: { type: 'button' } }, el('span', { text: '+' , attrs: { 'aria-hidden': 'true' } }), el('span', { text: COPY.addDream }));
  add.addEventListener('click', deps.onAdd);

  const header = el(
    'header',
    { class: 'drm-header' },
    el(
      'div',
      { class: 'drm-header__main' },
      el('h2', { class: 'drm-title' }, el('span', { class: 'drm-title__star', attrs: { 'aria-hidden': 'true' } }, svgToElement(skyStarSvg(true, 20, 'drm-pixel is-title'))), el('span', { text: COPY.title })),
      el('p', { class: 'drm-subtitle', text: COPY.subtitle }),
    ),
    el('div', { class: 'drm-header__side' }, PROVISIONAL ? el('span', { class: 'drm-provisional', text: COPY.provisional, attrs: { title: COPY.provisionalHint } }) : null, add),
  );

  const tabs = el('div', { class: 'drm-tabs', attrs: { role: 'group', 'aria-label': COPY.tabsLabel } }, tab('ceu', COPY.tabSky), tab('cartoes', COPY.tabCards), tab('universo', COPY.tabUniverse));
  const summary = el('p', { class: 'drm-summary', text: COPY.summary(dreams.length, store.doneCount()), attrs: { 'aria-live': 'polite' } });

  const body = el('div', { class: 'drm-body' });

  const filters = (): HTMLElement =>
    el('div', { class: 'drm-filters', attrs: { role: 'group', 'aria-label': COPY.filtersLabel } }, chip('all', COPY.filterAll), ...CATEGORIES.map((category) => chip(category.id, category.label)));

  const showSky = (mode: 'ceu' | 'universo'): void => {
    const filter: SkyFilter = mode === 'ceu' ? view.filter : 'all';
    sky = createSky({ dreams, mode, filter, newId: deps.newId ?? null, onSelect: deps.onOpen });
    body.append(...(mode === 'ceu' ? [filters()] : []), sky.element);
    if (mode === 'ceu') {
      body.append(el('p', { class: 'drm-hint', text: deps.newId ? COPY.newStar : COPY.skyHint, attrs: { role: 'status' } }));
    } else {
      body.append(
        el(
          'figure',
          { class: 'drm-universe-note' },
          el('span', { class: 'drm-universe-note__heart', attrs: { 'aria-hidden': 'true' } }, svgToElement(skyHeartSvg(12))),
          el('blockquote', { class: 'drm-universe-note__phrase', text: COPY.universePhrase }),
          el('figcaption', { class: 'drm-universe-note__tagline', text: COPY.tagline }),
        ),
      );
    }
  };

  const showCards = (): void => {
    for (const category of CATEGORIES) {
      const group = dreams.filter((dream) => dream.category === category.id);
      if (group.length === 0) continue;
      const list = el('ul', { class: 'drm-cards' });
      for (const dream of group) {
        const card = dreamCard(dream, () => deps.onOpen(dream.id));
        cardButtons.set(dream.id, card.firstElementChild as HTMLElement);
        list.append(card);
      }
      body.append(
        el(
          'section',
          { class: 'drm-group', attrs: { 'aria-label': category.label } },
          el('header', { class: 'drm-group__header' }, el('h3', { text: category.label }), el('span', { text: category.hint })),
          list,
        ),
      );
    }
  };

  if (view.tab === 'cartoes') showCards();
  else showSky(view.tab === 'universo' ? 'universo' : 'ceu');

  const element = el('section', { class: 'drm-home' }, header, el('div', { class: 'drm-tabbar' }, tabs, summary), body);

  return {
    element,
    focusDream: (id) => {
      if (view.tab === 'cartoes') cardButtons.get(id)?.focus();
      else sky?.focusDream(id);
    },
    destroy: () => sky?.destroy(),
  };
}

export type { DreamCategory };
