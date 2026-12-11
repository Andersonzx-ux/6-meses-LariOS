import { icon } from '../../components/Icons/icons';
import { MOTIFS } from '../../components/Icons/sprites';
import { el, svgToElement } from '../../utils/dom';
import { PALETTE, pixelSvg } from '../../utils/pixel';
import { COPY, MEMORY, photoUrl, SAVE_MESSAGE, type MemoryContent } from './data';
import { burstHearts, centerIn, flyTo, motionReduced } from './effects';
import { shortDate, type SavedMemory } from './store';

const heart = (size: number) => svgToElement(pixelSvg(MOTIFS.heart, size, PALETTE, 'mlf-pixel'));
const sparkle = (size: number) => svgToElement(pixelSvg(MOTIFS.sparkle, size, PALETTE, 'mlf-pixel'));

/** Quantos espaços a estante mostra de uma vez. */
const SHELF_SLOTS = 8;

export interface AlbumDeps {
  content?: MemoryContent;
  saved: SavedMemory[];
  /** Chamado ao guardar uma lembrança; retorna a lista atualizada. */
  onSave: () => SavedMemory[];
}

export interface AlbumHandle {
  element: HTMLElement;
  destroy(): void;
}

/** Estado vazio: aparece no lugar da foto enquanto ela não foi cadastrada. */
function emptyPhoto(): HTMLElement {
  return el(
    'div',
    { class: 'mlf-empty', attrs: { role: 'img', 'aria-label': COPY.emptyTitle } },
    el('span', { class: 'mlf-empty__sparkle mlf-empty__sparkle--a' }, sparkle(14)),
    el('span', { class: 'mlf-empty__sparkle mlf-empty__sparkle--b' }, sparkle(10)),
    el('span', { class: 'mlf-empty__pin' }, svgToElement(icon('pin', 64))),
    el('strong', { class: 'mlf-empty__title', text: COPY.emptyTitle }),
    el('span', { class: 'mlf-empty__text', text: COPY.emptyText }),
  );
}

const photoCorners = (): HTMLElement[] =>
  ['tl', 'tr', 'bl', 'br'].map((corner) => el('span', { class: `mlf-corner mlf-corner--${corner}`, attrs: { 'aria-hidden': 'true' } }));

/** Foto pronta para exibir: endereço público e texto alternativo. */
interface ShownPhoto {
  url: string;
  alt: string;
}

type OpenPhoto = (photo: ShownPhoto) => void;

/** Janela de ampliação compartilhada pela foto principal e pelas fotos da estante. */
function createLightbox(): { dialog: HTMLDialogElement; open: OpenPhoto } {
  const dialog = el('dialog', { class: 'mlf-lightbox', attrs: { 'aria-label': COPY.zoom } });
  const big = el('img', { class: 'mlf-lightbox__img', attrs: { alt: '' } });
  const close = el('button', { class: 'btn btn--primary mlf-lightbox__close', text: COPY.close, attrs: { type: 'button' } });
  close.addEventListener('click', () => dialog.close());
  dialog.append(big, close);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close(); // clicar fora da imagem fecha
  });
  const open: OpenPhoto = ({ url, alt }) => {
    big.setAttribute('src', url);
    big.setAttribute('alt', alt);
    if (dialog.open) return;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  };
  return { dialog, open };
}

/** Uma lembrança guardada: mini polaroid com a data. Com foto, um toque amplia. Sem `memory`, é um espaço vazio. */
function shelfSlot(memory: SavedMemory | null, photo: ShownPhoto | null, onOpen: OpenPhoto): HTMLElement {
  const slot = el('li', { class: `mlf-slot${memory ? ' is-filled' : ''}` });
  if (!memory) return slot;
  const date = el('span', { class: 'mlf-slot__date', text: shortDate(memory.savedAt) });
  if (!photo) {
    slot.append(el('span', { class: 'mlf-slot__heart' }, heart(14)), date);
    slot.setAttribute('aria-label', `Guardada em ${shortDate(memory.savedAt)}`);
    return slot;
  }
  const img = el('img', { class: 'mlf-slot__img', attrs: { src: photo.url, alt: '', loading: 'lazy', decoding: 'async', draggable: 'false' } });
  const button = el('button', { class: 'mlf-slot__open', attrs: { type: 'button', 'aria-label': `${COPY.zoomSaved} ${shortDate(memory.savedAt)}` } }, img, date);
  button.addEventListener('click', () => onOpen(photo));
  slot.append(button);
  return slot;
}

interface MainPhoto {
  frame: HTMLElement;
  /** Troca a foto em destaque (com um pequeno efeito, se a pessoa não pediu menos movimento). */
  show(photo: ShownPhoto): void;
}

/** A foto em moldura, ou o estado vazio. Com foto, um toque abre a janela de ampliação. */
function buildPhoto(initial: ShownPhoto | null, onOpen: OpenPhoto): MainPhoto {
  if (!initial) return { frame: el('div', { class: 'mlf-photo is-empty' }, emptyPhoto(), ...photoCorners()), show: () => undefined };

  let current = initial;
  const img = el('img', { class: 'mlf-photo__img', attrs: { src: current.url, alt: current.alt, decoding: 'async', draggable: 'false' } });
  const zoom = el('button', { class: 'mlf-photo', attrs: { type: 'button', 'aria-label': COPY.zoom } }, img, ...photoCorners());
  zoom.addEventListener('click', () => {
    if (!zoom.classList.contains('is-empty')) onOpen(current);
  });

  // Se o arquivo não existir, mostra o estado vazio em vez de uma imagem quebrada.
  img.addEventListener('error', () => {
    zoom.classList.add('is-empty');
    zoom.disabled = true;
    zoom.replaceChildren(emptyPhoto(), ...photoCorners());
  });

  const show = (photo: ShownPhoto): void => {
    current = photo;
    if (zoom.classList.contains('is-empty')) {
      zoom.classList.remove('is-empty');
      zoom.disabled = false;
      zoom.replaceChildren(img, ...photoCorners());
    }
    img.setAttribute('src', photo.url);
    img.setAttribute('alt', photo.alt);
    if (motionReduced()) return;
    img.classList.remove('is-changing');
    void img.offsetWidth; // reinicia a animação
    img.classList.add('is-changing');
  };
  return { frame: zoom, show };
}

/** A página principal: fotografia, informações, estante de lembranças e o botão de guardar. */
export function createAlbum(deps: AlbumDeps): AlbumHandle {
  const content = deps.content ?? MEMORY;
  let saved = deps.saved;
  let busy = false;
  let bubbleTimer: number | undefined;

  // A n-ésima lembrança guardada (a partir de 0) usa a n-ésima foto do álbum, recomeçando no fim.
  const album = content.album ?? [];
  const photoFor = (n: number): ShownPhoto | null => {
    const entry = album.length > 0 ? album[n % album.length] : content.photo;
    const url = photoUrl(entry);
    return url ? { url, alt: entry?.alt ?? content.place } : null;
  };

  const { dialog, open: openPhoto } = createLightbox();
  // Em destaque fica a próxima foto a ser guardada: ao guardar, ela vai para a estante e a seguinte aparece.
  const { frame, show: showMain } = buildPhoto(photoFor(saved.length), openPhoto);

  /* ------------------------------ Texto e dados ------------------------------ */
  const figure = el(
    'figure',
    { class: 'mlf-figure' },
    frame,
    el('figcaption', { class: 'mlf-caption' }, el('span', { text: content.place }), el('span', { class: 'mlf-caption__dot', text: '·', attrs: { 'aria-hidden': 'true' } }), el('span', { text: content.date })),
  );

  const info = el(
    'section',
    { class: 'mlf-info' },
    el('dl', { class: 'mlf-facts' }, el('dt', { text: COPY.place }), el('dd', { text: content.place }), el('dt', { text: COPY.date }), el('dd', { text: content.date })),
    el('p', { class: 'mlf-description', text: content.description }),
    el('blockquote', { class: 'mlf-note' }, el('span', { class: 'mlf-note__label', text: COPY.messageLabel }), el('p', { text: content.message })),
  );

  /* --------------------------------- Estante --------------------------------- */
  const shelf = el('ul', { class: 'mlf-shelf__slots', attrs: { 'aria-label': COPY.shelfTitle } });
  const count = el('span', { class: 'mlf-shelf__count', attrs: { 'aria-live': 'polite' } });
  const renderShelf = (): void => {
    const visible = saved.slice(-SHELF_SLOTS);
    const offset = saved.length - visible.length;
    shelf.replaceChildren(...Array.from({ length: SHELF_SLOTS }, (_, i) => shelfSlot(visible[i] ?? null, visible[i] ? photoFor(offset + i) : null, openPhoto)));
    count.textContent = saved.length > 0 ? COPY.shelfCount(saved.length) : COPY.shelfEmpty;
  };
  renderShelf();

  /* ---------------------------- Guardar uma lembrança ---------------------------- */
  const bubble = el('p', { class: 'mlf-bubble', text: SAVE_MESSAGE, attrs: { role: 'status' } });
  bubble.hidden = true;
  const saveLabel = el('span', { text: COPY.save });
  const saveButton = el('button', { class: 'btn btn--primary mlf-save', attrs: { type: 'button' } }, el('span', { class: 'mlf-save__heart' }, heart(14)), saveLabel);
  saveButton.addEventListener('click', () => void save());

  async function save(): Promise<void> {
    if (busy) return;
    busy = true;
    saveButton.disabled = true;
    saveLabel.textContent = COPY.saving;
    window.clearTimeout(bubbleTimer);
    bubble.hidden = true;

    saved = deps.onSave();
    renderShelf();
    // O espaço novo é o último preenchido; fica escondido até a foto chegar nele.
    const landing = [...shelf.querySelectorAll<HTMLElement>('.mlf-slot.is-filled')].pop();
    landing?.classList.add('is-arriving');

    if (landing && !motionReduced()) {
      const flyer = el('div', { class: 'mlf-flyer' });
      const flying = photoFor(saved.length - 1);
      if (flying) flyer.append(el('img', { attrs: { src: flying.url, alt: '', draggable: 'false' } }));
      else flyer.append(el('span', { class: 'mlf-flyer__heart' }, heart(28)));
      landing.scrollIntoView({ block: 'nearest' });
      await flyTo(root, flyer, frame, landing);
    }
    landing?.classList.remove('is-arriving');
    landing?.classList.add('is-landed');
    if (landing) burstHearts(root, centerIn(root, landing));
    // A foto guardada já está na estante; a próxima toma o lugar dela.
    const next = photoFor(saved.length);
    if (next) showMain(next);

    bubble.hidden = false;
    bubble.classList.remove('is-shown');
    void bubble.offsetWidth; // reinicia a animação do balão
    bubble.classList.add('is-shown');
    bubbleTimer = window.setTimeout(() => bubble.classList.remove('is-shown'), 7000);

    saveLabel.textContent = COPY.save;
    saveButton.disabled = false;
    busy = false;
  }

  /* --------------------------------- Montagem --------------------------------- */
  const page = el(
    'article',
    { class: 'mlf-page' },
    content.provisional ? el('span', { class: 'mlf-provisional', text: COPY.provisional, attrs: { title: COPY.provisionalHint } }) : null,
    el(
      'header',
      { class: 'mlf-header' },
      el('span', { class: 'mlf-tag', text: content.tag }),
      el('h2', { class: 'mlf-title' }, el('span', { class: 'mlf-title__heart' }, heart(18)), el('span', { text: content.title })),
      el('p', { class: 'mlf-subtitle', text: content.subtitle }),
    ),
    el('div', { class: 'mlf-body' }, figure, info),
    el('section', { class: 'mlf-shelf' }, el('header', { class: 'mlf-shelf__header' }, el('h3', { text: COPY.shelfTitle }), count), shelf),
    el('footer', { class: 'mlf-actions' }, saveButton, bubble),
  );

  const root = el('div', { class: 'mlf-album' }, page);
  root.append(dialog);

  return {
    element: root,
    destroy: () => {
      window.clearTimeout(bubbleTimer);
      if (dialog.open) dialog.close();
    },
  };
}
