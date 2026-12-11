import { MOTIFS } from '../../components/Icons/sprites';
import { el, svgToElement } from '../../utils/dom';
import { PALETTE, pixelSvg } from '../../utils/pixel';
import { burstHearts, centerIn, motionReduced } from '../meu-lugar-favorito/effects';
import { CATEGORY_LABEL, COPY, SENDER_NAME, type Letter } from './data';
import { envelopeSvg, HEART_OUTLINE } from './envelope';

export interface LetterViewDeps {
  letter: Letter;
  favorite: boolean;
  onBack: () => void;
  /** Alterna o coração e devolve o novo estado. */
  onToggleFavorite: () => boolean;
}

export interface LetterViewHandle {
  element: HTMLElement;
  /** Leva o foco para o título da carta (leitores de tela e teclado). */
  focus(): void;
  destroy(): void;
}

/** Tempos da abertura, em ms. */
const PICK_MS = 380;
const UNFOLD_MS = 950;

const heartFull = (size: number) => svgToElement(pixelSvg(MOTIFS.heart, size, PALETTE, 'cor-pixel'));
const heartEmpty = (size: number) => svgToElement(pixelSvg(HEART_OUTLINE, size, PALETTE, 'cor-pixel'));
const sparkle = (size: number) => svgToElement(pixelSvg(MOTIFS.sparkle, size, PALETTE, 'cor-pixel'));

/** Um parágrafo da carta. Trechos entre **asteriscos duplos** aparecem em destaque (negrito). */
export function paragraph(text: string): HTMLElement {
  const p = el('p');
  text.split(/\*\*(.+?)\*\*/).forEach((part, i) => {
    if (!part) return;
    p.append(i % 2 === 1 ? el('strong', { text: part }) : document.createTextNode(part));
  });
  return p;
}

/**
 * Uma carta aberta. A abertura tem três passos curtos: o envelope fechado se destaca,
 * abre com alguns brilhos e a carta se desdobra. Com movimento reduzido, tudo aparece de uma vez.
 */
export function createLetterView(deps: LetterViewDeps): LetterViewHandle {
  const { letter } = deps;
  const reduced = motionReduced();
  let favorite = deps.favorite;
  const timers: number[] = [];
  const later = (fn: () => void, ms: number): void => {
    timers.push(window.setTimeout(fn, ms));
  };

  /* -------------------------------- Envelope -------------------------------- */
  const closed = svgToElement(envelopeSvg('closed', letter.stamp, 150, 'cor-envelope'));
  const open = svgToElement(envelopeSvg('open', letter.stamp, 150, 'cor-envelope'));
  const stage = el('div', { class: 'cor-stage', attrs: { 'aria-hidden': 'true' } });
  stage.append(reduced ? open : closed);

  /* ---------------------------------- Carta ---------------------------------- */
  const heading = el('h2', { class: 'cor-letter__title', text: letter.title, attrs: { tabindex: '-1' } });
  const signature = el(
    'footer',
    { class: 'cor-signature' },
    el('p', { class: 'cor-signature__closing', text: letter.signature.closing }),
    SENDER_NAME ? el('p', { class: 'cor-signature__name', text: SENDER_NAME }) : null,
    el('span', { class: 'cor-signature__heart', attrs: { 'aria-hidden': 'true' } }, heartFull(16)),
  );

  const paper = el(
    'article',
    { class: 'cor-paper', attrs: { 'aria-labelledby': 'cor-letter-title' } },
    el('span', { class: 'cor-paper__stripe', attrs: { 'aria-hidden': 'true' } }),
    el(
      'header',
      { class: 'cor-letter__header' },
      el('span', { class: 'cor-letter__category', text: CATEGORY_LABEL[letter.category] }),
      heading,
      el('span', { class: 'cor-letter__sparkle', attrs: { 'aria-hidden': 'true' } }, sparkle(14)),
    ),
    el('div', { class: 'cor-letter__body' }, ...letter.body.map(paragraph)),
    signature,
  );
  heading.id = 'cor-letter-title';
  if (!reduced) paper.classList.add('is-folded');

  /* --------------------------------- Ações --------------------------------- */
  const status = el('p', { class: 'cor-status', attrs: { role: 'status' } });
  const bubble = el('p', { class: 'cor-bubble', text: COPY.favoriteMessage });
  bubble.hidden = true;

  const favIcon = el('span', { class: 'cor-fav__icon', attrs: { 'aria-hidden': 'true' } });
  const favLabel = el('span');
  const favButton = el('button', { class: 'btn cor-fav', attrs: { type: 'button' } }, favIcon, favLabel);
  const syncFavorite = (): void => {
    favButton.setAttribute('aria-pressed', String(favorite));
    favButton.classList.toggle('is-on', favorite);
    favIcon.replaceChildren(favorite ? heartFull(16) : heartEmpty(16));
    favLabel.textContent = favorite ? COPY.favorited : COPY.favorite;
  };
  syncFavorite();

  let bubbleTimer: number | undefined;
  favButton.addEventListener('click', () => {
    favorite = deps.onToggleFavorite();
    syncFavorite();
    window.clearTimeout(bubbleTimer);
    if (favorite) {
      status.textContent = COPY.favoriteMessage;
      bubble.hidden = false;
      bubble.classList.remove('is-shown');
      void bubble.offsetWidth; // reinicia a animação
      bubble.classList.add('is-shown');
      favIcon.classList.remove('is-pop');
      void favIcon.offsetWidth;
      favIcon.classList.add('is-pop');
      burstHearts(root, centerIn(root, favIcon), 7);
      bubbleTimer = window.setTimeout(() => bubble.classList.remove('is-shown'), 6000);
    } else {
      status.textContent = COPY.unfavoritedAnnounce;
      bubble.classList.remove('is-shown');
    }
  });

  const backTop = el('button', { class: 'btn cor-back', text: `\u2190 ${COPY.back}`, attrs: { type: 'button' } });
  const closeButton = el('button', { class: 'btn btn--primary cor-close', text: COPY.close, attrs: { type: 'button' } });
  backTop.addEventListener('click', deps.onBack);
  closeButton.addEventListener('click', deps.onBack);

  const actions = el('div', { class: 'cor-actions' }, favButton, closeButton, bubble, status);

  const root = el('section', { class: 'cor-letter', attrs: { 'aria-label': letter.title } }, backTop, stage, paper, actions);
  if (!reduced) actions.classList.add('is-waiting');

  /* ------------------------------- Abertura ------------------------------- */
  if (!reduced) {
    stage.classList.add('is-picked');
    later(() => {
      stage.classList.remove('is-picked');
      closed.replaceWith(open);
      stage.classList.add('is-open');
      // O envelope ainda não tem tamanho final aqui; espera um quadro para medir.
      window.requestAnimationFrame(() => burstHearts(root, centerIn(root, stage), 9));
      paper.classList.remove('is-folded');
      paper.classList.add('is-unfolding');
      later(() => {
        paper.classList.remove('is-unfolding');
        actions.classList.remove('is-waiting');
      }, UNFOLD_MS);
    }, PICK_MS);
  }

  return {
    element: root,
    focus: () => heading.focus({ preventScroll: false }),
    destroy: () => {
      for (const id of timers) window.clearTimeout(id);
      window.clearTimeout(bubbleTimer);
    },
  };
}
