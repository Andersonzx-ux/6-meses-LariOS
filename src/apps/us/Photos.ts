import { el, svgToElement } from '../../utils/dom';
import { COPY, PROVISIONAL, type Photo } from './data';
import { formatLong } from './dates';
import { polaroidGrid, POLAROID_SIZE, svg } from './art';

export const photoUrl = (src: string): string => `${import.meta.env.BASE_URL}${src.replace(/^\/+/, '')}`;

/** Fecha a janela de ampliação mesmo em navegadores sem <dialog> completo. */
function closeDialog(dialog: HTMLDialogElement): void {
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

export interface PhotoBlock {
  element: HTMLElement;
  destroy(): void;
}

const corners = (): HTMLElement[] => ['tl', 'tr', 'bl', 'br'].map((corner) => el('span', { class: `us-corner us-corner--${corner}`, attrs: { 'aria-hidden': 'true' } }));

/** A fotografia que ainda vai chegar: uma polaroid em pixel art no lugar da imagem (nunca uma imagem quebrada). */
export function photoPlaceholder(text: string = COPY.photoPlaceholder, hint: boolean = true): HTMLElement {
  return el(
    'div',
    { class: 'us-empty', attrs: { role: 'img', 'aria-label': text } },
    el('span', { class: 'us-empty__art', attrs: { 'aria-hidden': 'true' } }, svgToElement(svg(polaroidGrid(), POLAROID_SIZE.width * 6, 'us-pixel'))),
    el('strong', { class: 'us-empty__title', text }),
    hint && PROVISIONAL ? el('span', { class: 'us-empty__hint', text: COPY.photoPlaceholderHint }) : null,
  );
}

/** Janela para ampliar as fotos de um registro, com setas entre elas. O álbum fica por trás. */
function createLightbox(photos: readonly Photo[]): { dialog: HTMLDialogElement; open: (index: number) => void } {
  let current = 0;
  const img = el('img', { class: 'us-lightbox__img', attrs: { alt: '', draggable: 'false' } });
  const caption = el('p', { class: 'us-lightbox__caption' });
  const prev = el('button', { class: 'btn us-lightbox__prev', text: `\u2190 ${COPY.photoPrev}`, attrs: { type: 'button' } });
  const next = el('button', { class: 'btn us-lightbox__next', text: `${COPY.photoNext} \u2192`, attrs: { type: 'button' } });
  const close = el('button', { class: 'btn btn--primary us-lightbox__close', text: COPY.closeZoom, attrs: { type: 'button' } });
  const dialog = el('dialog', { class: 'us-lightbox', attrs: { 'aria-label': COPY.zoom } }, img, caption, el('div', { class: 'us-lightbox__bar' }, prev, close, next));

  const show = (index: number): void => {
    current = (index + photos.length) % photos.length;
    const photo = photos[current]!;
    img.src = photoUrl(photo.src);
    img.alt = photo.alt;
    caption.textContent = [photo.caption, formatLong(photo.date)].filter(Boolean).join(' · ');
    const many = photos.length > 1;
    prev.hidden = !many;
    next.hidden = !many;
  };
  prev.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  close.addEventListener('click', () => closeDialog(dialog));
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog(dialog); // clicar fora da imagem fecha
  });
  return {
    dialog,
    open: (index) => {
      show(index);
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    },
  };
}

/** As fotos de um registro em moldura de álbum antigo, com miniaturas quando houver mais de uma. */
export function createPhotoBlock(photos: readonly Photo[], options: { empty?: boolean } = {}): PhotoBlock {
  if (photos.length === 0) {
    if (options.empty === false) return { element: el('span'), destroy: () => undefined };
    return { element: el('figure', { class: 'us-photo is-empty' }, photoPlaceholder()), destroy: () => undefined };
  }

  const lightbox = createLightbox(photos);
  let current = 0;
  const frame = el('div', { class: 'us-photo__frame' });
  const caption = el('figcaption', { class: 'us-photo__caption' });
  const figure = el('figure', { class: 'us-photo' }, frame, caption);

  const thumbs = photos.length > 1 ? el('ul', { class: 'us-thumbs', attrs: { 'aria-label': 'Fotos deste momento' } }) : null;
  const thumbButtons: HTMLButtonElement[] = [];
  if (thumbs) {
    photos.forEach((photo, index) => {
      const button = el('button', { class: 'us-thumb', attrs: { type: 'button', 'aria-label': photo.caption ?? photo.alt, 'data-index': String(index) } }, el('img', { attrs: { src: photoUrl(photo.src), alt: '', loading: 'lazy', draggable: 'false' } }));
      const thumbImg = button.querySelector('img');
      // Miniatura de uma foto que ainda não existe: fica um quadradinho liso, sem ícone de imagem quebrada.
      thumbImg?.addEventListener('error', () => {
        thumbImg.remove();
        button.classList.add('is-broken');
      }, { once: true });
      button.addEventListener('click', () => select(index));
      thumbButtons.push(button);
      thumbs.append(el('li', {}, button));
    });
  }

  function select(index: number): void {
    current = index;
    const photo = photos[index]!;
    const img = el('img', { class: 'us-photo__img', attrs: { src: photoUrl(photo.src), alt: photo.alt, decoding: 'async', draggable: 'false' } });
    const zoom = el('button', { class: 'us-photo__zoom', attrs: { type: 'button', 'aria-label': `${COPY.zoom}: ${photo.alt}` } }, img, ...corners());
    zoom.addEventListener('click', () => lightbox.open(current));
    // Se o arquivo ainda não existir, volta ao desenho em vez de mostrar uma imagem quebrada.
    img.addEventListener('error', () => frame.replaceChildren(photoPlaceholder(COPY.photoPlaceholder, false)), { once: true });
    frame.replaceChildren(zoom);
    caption.replaceChildren(
      ...[photo.caption ? el('span', { class: 'us-photo__text', text: photo.caption }) : null, photo.date ? el('span', { class: 'us-photo__date', text: formatLong(photo.date) }) : null, photo.note ? el('span', { class: 'us-photo__note', text: photo.note }) : null].filter((node): node is HTMLElement => node !== null),
    );
    thumbButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }
  select(0);
  if (thumbs) figure.append(thumbs);
  figure.append(lightbox.dialog);

  return {
    element: figure,
    destroy: () => {
      if (lightbox.dialog.open) closeDialog(lightbox.dialog);
    },
  };
}
