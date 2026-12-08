import { MOTIFS } from '../../components/Icons/sprites';
import { icon } from '../../components/Icons/icons';
import { el, svgToElement } from '../../utils/dom';
import { PALETTE, pixelSvg } from '../../utils/pixel';
import { burstHearts, centerIn, motionReduced } from '../meu-lugar-favorito/effects';
import { ornamentGrid, svg } from './art';
import { createBar, type BarDeps } from './Bar';
import { APP_ICONS, COPY, MOMENT_CATEGORIES, PROVISIONAL, type Chapter, type Entry, type Link } from './data';
import { formatLong } from './dates';
import { entryDate, type Album } from './model';
import { createPhotoBlock, type PhotoBlock } from './Photos';

export interface PageDeps {
  entry: Entry;
  album: Album;
  /** Mostra a faixa "Olha só o que nossa história resolveu lembrar hoje." */
  banner?: boolean;
  bar: Omit<BarDeps, 'label' | 'dots'>;
  /** Abre um capítulo (usado na retrospectiva do capítulo especial). */
  onJump: (id: string) => void;
  /** Abre outro aplicativo do LariOS (ligações opcionais). */
  onOpenApp: (app: Link['app']) => void;
  /** O aplicativo existe e está disponível? */
  canOpenApp: (app: Link['app']) => boolean;
}

export interface PageHandle {
  element: HTMLElement;
  focus(): void;
  destroy(): void;
}

const categoryLabel = (id: string): string => MOMENT_CATEGORIES.find((item) => item.id === id)?.label ?? id;

function ornament(entry: Entry, size: number): HTMLElement {
  const name = entry.icon ?? 'heart';
  return el('span', { class: 'us-ornament', attrs: { 'aria-hidden': 'true' } }, svgToElement(svg(ornamentGrid(name), 9 * size, 'us-pixel')));
}

/** A retrospectiva do capítulo dos seis meses: os capítulos anteriores, para rever com um toque. */
function retrospective(deps: PageDeps): HTMLElement | null {
  const earlier = deps.album.chapters.filter((chapter) => chapter.id !== deps.entry.id && (deps.entry.kind === 'chapter' ? chapter.chapter < deps.entry.chapter : true));
  if (earlier.length === 0) return null;
  const list = el('ul', { class: 'us-retro__list' });
  for (const chapter of earlier) {
    const first = chapter.photos?.[0];
    const button = el(
      'button',
      { class: 'us-retro__item', attrs: { type: 'button', 'data-entry-id': chapter.id, 'aria-label': `${COPY.chapterOf(chapter.chapter, deps.album.chapters.length)}: ${chapter.title}` } },
      first ? el('img', { class: 'us-retro__img', attrs: { src: `${import.meta.env.BASE_URL}${first.src.replace(/^\/+/, '')}`, alt: '', loading: 'lazy', draggable: 'false' } }) : ornament(chapter, 3),
      el('span', { class: 'us-retro__n', text: String(chapter.chapter) }),
      el('span', { class: 'us-retro__t', text: chapter.title }),
    );
    button.addEventListener('click', () => deps.onJump(chapter.id));
    list.append(el('li', {}, button));
  }
  return el('section', { class: 'us-retro', attrs: { 'aria-label': COPY.retrospectiveTitle } }, el('h3', { class: 'us-retro__title', text: COPY.retrospectiveTitle }), el('p', { class: 'us-retro__hint', text: COPY.retrospectiveHint }), list);
}

/** Uma página do álbum: um capítulo (ou, com `highlight`, a página especial dos seis meses) ou um momento avulso. */
export function createEntryPage(deps: PageDeps): PageHandle {
  const { entry, album } = deps;
  const reduced = motionReduced();
  const special = entry.kind === 'chapter' && entry.highlight === true;
  const date = entryDate(entry, album.start);
  const total = album.chapters.length;
  const photos: PhotoBlock[] = [];

  /* ------------------------------- Cabeçalho ------------------------------- */
  const label = entry.kind === 'chapter' ? COPY.chapterOf(entry.chapter, total) : `${COPY.momentOf} · ${categoryLabel(entry.category)}`;
  const dateText = [formatLong(date), entry.kind === 'chapter' && entry.dateLabel ? `(${entry.dateLabel})` : ''].filter(Boolean).join(' ');
  const heading = el('h2', { class: 'us-entry__title', text: entry.title, attrs: { tabindex: '-1', id: `us-entry-${entry.id}` } });
  const header = el(
    'header',
    { class: 'us-entry__header' },
    ornament(entry, special ? 6 : 5),
    el('div', { class: 'us-entry__heading' }, el('span', { class: 'us-entry__label', text: label }), heading, dateText ? el('time', { class: 'us-entry__date', text: dateText, attrs: date ? { datetime: date } : {} }) : null),
  );

  const banner = deps.banner
    ? el('p', { class: 'us-banner', attrs: { role: 'status' } }, el('span', { attrs: { 'aria-hidden': 'true' } }, svgToElement(pixelSvg(MOTIFS.sparkle, 14, PALETTE, 'us-pixel'))), el('span', { text: COPY.randomBanner }))
    : null;

  /* --------------------------------- Corpo --------------------------------- */
  const photoBlock = createPhotoBlock(entry.photos ?? []);
  photos.push(photoBlock);

  const description = entry.description?.trim();
  const slots = entry.kind === 'chapter' ? entry.slots : [];
  const about = description
    ? el('section', { class: 'us-about' }, el('h3', { class: 'us-about__title', text: COPY.descriptionLabel }), el('p', { text: description }))
    : PROVISIONAL && slots.length > 0
      ? el('section', { class: 'us-slots' }, el('strong', { class: 'us-slots__title', text: COPY.slotsTitle }), el('ul', {}, ...slots.map((text) => el('li', { text }))))
      : null;

  const message = entry.message.length > 0 ? el('blockquote', { class: 'us-message' }, ...entry.message.map((text) => el('p', { text }))) : null;
  const personalText = entry.personal?.trim();
  const personal = personalText ? el('aside', { class: 'us-personal' }, el('span', { class: 'us-personal__label', text: COPY.personalLabel }), el('p', { text: personalText })) : null;

  const links = (entry.links ?? []).filter((link) => deps.canOpenApp(link.app));
  const linkList = links.length
    ? el(
        'section',
        { class: 'us-links', attrs: { 'aria-label': COPY.linksLabel } },
        ...links.map((link) => {
          const open = el('button', { class: 'btn btn--small us-link__open', text: COPY.linkOpen, attrs: { type: 'button' } });
          open.addEventListener('click', () => deps.onOpenApp(link.app));
          return el('p', { class: 'us-link' }, el('span', { class: 'us-link__icon', attrs: { 'aria-hidden': 'true' } }, svgToElement(icon(APP_ICONS[link.app], 28))), el('span', { class: 'us-link__text', text: link.text }), open);
        }),
      )
    : null;

  const retro = special ? retrospective(deps) : null;

  const bar = createBar({
    ...(entry.kind === 'chapter' ? { label, dots: { current: entry.chapter - 1, total } } : {}),
    ...deps.bar,
  });

  const page = el('article', { class: `us-entry${special ? ' us-entry--special' : ''}`, attrs: { 'aria-labelledby': `us-entry-${entry.id}` } }, banner, header, photoBlock.element, el('div', { class: 'us-entry__text' }, about, message, personal), linkList, retro, bar);

  if (special && !reduced) {
    page.classList.add('is-celebrating');
    window.requestAnimationFrame(() => burstHearts(page, centerIn(page, header), 12));
  }

  return {
    element: page,
    focus: () => heading.focus(),
    destroy: () => photos.forEach((block) => block.destroy()),
  };
}

export type { Chapter };
