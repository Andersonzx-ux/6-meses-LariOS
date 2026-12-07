import { MOTIFS } from '../../components/Icons/sprites';
import { el, svgToElement } from '../../utils/dom';
import { PALETTE, pixelSvg } from '../../utils/pixel';
import { burstHearts, centerIn, motionReduced } from '../meu-lugar-favorito/effects';
import { objectGrid, objectSvg, OBJECT_PX } from './art';
import { COPY, PROVISIONAL, type Secret } from './data';

export interface RevealDeps {
  secret: Secret;
  /** É a primeira vez que este segredo é aberto? */
  firstTime: boolean;
  onBack: () => void;
  onAnother: () => void;
  onDesktop: () => void;
}

export interface RevealHandle {
  element: HTMLElement;
  focus(): void;
  destroy(): void;
}

/** Tempos da descoberta, em ms. */
const PICK_MS = 420;
const LINE_STEP = 0.5;
const SPECIAL_STEP = 1.0;

const imageUrl = (src: string): string => `${import.meta.env.BASE_URL}${src.replace(/^\/+/, '')}`;
const heroPx = (secret: Secret): number => OBJECT_PX[secret.kind] * 2;

/** Uma casinha reservada para algo que ainda vai ser colocado, ou para a surpresa. */
function slot(title: string, text: string): HTMLElement {
  return el('div', { class: 'sec-slot' }, el('strong', { class: 'sec-slot__title', text: title }), el('span', { class: 'sec-slot__text', text }));
}

function personalBlock(secret: Secret): HTMLElement | null {
  const personal = secret.personal;
  if (!personal) return null;
  const text = personal.text?.trim();
  if (text) {
    return el('blockquote', { class: 'sec-personal' }, el('span', { class: 'sec-personal__label', text: personal.label }), el('p', { text }));
  }
  return PROVISIONAL ? slot(personal.label, personal.hint) : null;
}

function surpriseBlock(secret: Secret): HTMLElement | null {
  if (!secret.surprise) return null;
  const photo = secret.image;
  if (!photo && secret.body.length > 0) return null;
  if (!photo) return slot(COPY.surpriseEmptyTitle, COPY.surpriseEmptyText);
  const figure = el('figure', { class: 'sec-photo' }, el('img', { class: 'sec-photo__img', attrs: { src: imageUrl(photo.src), alt: photo.alt, decoding: 'async', draggable: 'false' } }));
  // Se o arquivo ainda não existir, mostra o espaço reservado em vez de uma imagem quebrada.
  figure.querySelector('img')?.addEventListener('error', () => figure.replaceWith(slot(COPY.surpriseEmptyTitle, COPY.surpriseEmptyText)), { once: true });
  return figure;
}

/**
 * A descoberta de um segredo. A abertura tem três passos curtos: o objeto se destaca,
 * abre com corações e brilhos, e o conteúdo se revela. Com movimento reduzido, tudo aparece de uma vez.
 */
export function createReveal(deps: RevealDeps): RevealHandle {
  const { secret } = deps;
  const reduced = motionReduced();
  const timers: number[] = [];
  const later = (fn: () => void, ms: number): void => {
    timers.push(window.setTimeout(fn, ms));
  };

  const heroArt = el('span', { class: 'sec-hero__art' });
  const mount = (open: boolean): void => heroArt.replaceChildren(svgToElement(objectSvg(objectGrid(secret.kind, open), heroPx(secret), 'sec-pixel')));
  mount(reduced);
  const hero = el('div', { class: `sec-hero sec-hero--${secret.kind}`, attrs: { 'aria-hidden': 'true' } }, heroArt);

  const heading = el('h2', { class: 'sec-reveal__title', text: secret.title, attrs: { tabindex: '-1' } });
  const step = secret.special ? SPECIAL_STEP : LINE_STEP;
  const lines = secret.body.map((text, i) => {
    const p = el('p', { text });
    if (!reduced) p.style.animationDelay = `${0.5 + i * step}s`;
    return p;
  });

  const badge = deps.firstTime
    ? el('p', { class: 'sec-badge', attrs: { role: 'status' } }, el('span', { attrs: { 'aria-hidden': 'true' } }, svgToElement(pixelSvg(MOTIFS.sparkle, 14, PALETTE, 'sec-pixel'))), el('span', { text: COPY.newBadge }))
    : null;

  const paper = el(
    'article',
    { class: `sec-paper${secret.special ? ' is-special' : ''}`, attrs: { 'aria-labelledby': 'sec-reveal-title' } },
    el('span', { class: 'sec-paper__stripe', attrs: { 'aria-hidden': 'true' } }),
    heading,
    el('p', { class: 'sec-reveal__desc', text: secret.description }),
    el('div', { class: `sec-lines${reduced ? '' : ' is-revealing'}` }, ...lines),
    personalBlock(secret),
    surpriseBlock(secret),
  );
  heading.id = 'sec-reveal-title';

  const back = el('button', { class: 'btn btn--primary sec-back', text: COPY.back, attrs: { type: 'button' } });
  const another = el('button', { class: 'btn sec-another', text: COPY.another, attrs: { type: 'button' } });
  const desktop = el('button', { class: 'btn sec-desktop', text: COPY.toDesktop, attrs: { type: 'button' } });
  back.addEventListener('click', deps.onBack);
  another.addEventListener('click', deps.onAnother);
  desktop.addEventListener('click', deps.onDesktop);
  const actions = el('div', { class: 'sec-actions' }, back, another, desktop);

  const topBack = el('button', { class: 'btn btn--small sec-topback', text: `\u2190 ${COPY.back}`, attrs: { type: 'button' } });
  topBack.addEventListener('click', deps.onBack);

  const root = el('section', { class: `sec-reveal${reduced ? '' : ' is-opening'}`, attrs: { 'aria-label': secret.title } }, topBack, hero, badge, paper, actions);
  if (!reduced) {
    paper.classList.add('is-folded');
    actions.classList.add('is-waiting');
    hero.classList.add('is-picking');
    later(() => {
      hero.classList.remove('is-picking');
      mount(true);
      hero.classList.add('is-open');
      window.requestAnimationFrame(() => burstHearts(root, centerIn(root, hero), deps.firstTime ? 14 : 7));
      paper.classList.remove('is-folded');
      paper.classList.add('is-unfolding');
      badge?.classList.add('is-shown');
      const total = 0.5 + secret.body.length * step + 0.4;
      later(() => {
        paper.classList.remove('is-unfolding');
        actions.classList.remove('is-waiting');
      }, Math.min(total * 1000, 6000));
    }, PICK_MS);
  } else {
    badge?.classList.add('is-shown');
  }

  return {
    element: root,
    focus: () => heading.focus(),
    destroy: () => {
      for (const id of timers) window.clearTimeout(id);
    },
  };
}
