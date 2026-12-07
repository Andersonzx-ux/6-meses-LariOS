import { MOTIFS } from '../../components/Icons/sprites';
import { el, svgToElement } from '../../utils/dom';
import { PALETTE, pixelSvg } from '../../utils/pixel';
import { motionReduced } from '../meu-lugar-favorito/effects';
import { COPY, type Block, type Feeling } from './data';
import { createNote, type NoteHandle } from './Note';
import { createScene } from './Scene';

export interface ResponseDeps {
  feeling: Feeling;
  /** Próxima mensagem de "Preciso de mais carinho." */
  nextComfort: () => string;
  /** Próxima mensagem de "Uma surpresinha?" */
  nextSurprise: () => string;
  onBack: () => void;
  onDesktop: () => void;
}

export interface ResponseHandle {
  element: HTMLElement;
  focus(): void;
  destroy(): void;
}

/** Intervalo entre um parágrafo e o seguinte (s). */
const STEP = 0.75;

function blockElement(block: Block): HTMLElement {
  if (typeof block === 'string') return el('p', { class: 'mood-message__p', text: block });
  return el('ul', { class: 'mood-message__list' }, ...block.list.map((item) => el('li', { text: item })));
}

/** A área de acolhimento: nome do sentimento, ilustração, mensagem e as duas interações especiais. */
export function createResponse(deps: ResponseDeps): ResponseHandle {
  const { feeling } = deps;
  const reduced = motionReduced();

  const heading = el('h2', { class: 'mood-response__name', text: feeling.name, attrs: { tabindex: '-1' } });
  const scene = createScene(feeling.face, feeling.animation);
  scene.setLive(!reduced);

  const blocks = feeling.message.map(blockElement);
  blocks.forEach((block, i) => {
    if (!reduced) block.style.animationDelay = `${0.35 + i * STEP}s`;
  });
  const message = el('div', { class: `mood-message${reduced ? '' : ' is-revealing'}` }, ...blocks);

  const note: NoteHandle = createNote();
  const moreLove = el('button', { class: 'btn btn--primary mood-more', attrs: { type: 'button' } }, el('span', { class: 'mood-more__heart', attrs: { 'aria-hidden': 'true' } }, svgToElement(pixelSvg(MOTIFS.heart, 14, PALETTE, 'mood-pixel'))), el('span', { text: COPY.moreLove }));
  moreLove.addEventListener('click', () => note.show(COPY.noteMoreLove, deps.nextComfort()));
  const surprise = el('button', { class: 'btn btn--small mood-surprise', attrs: { type: 'button' } }, el('span', { class: 'mood-surprise__heart', attrs: { 'aria-hidden': 'true' } }, svgToElement(pixelSvg(MOTIFS.heart, 12, PALETTE, 'mood-pixel'))), el('span', { text: COPY.surprise }));
  surprise.addEventListener('click', () => note.show(COPY.noteSurprise, deps.nextSurprise()));

  const actions = el('div', { class: 'mood-actions' }, moreLove, surprise);
  const after = el('div', { class: 'mood-after' }, actions, note.element);

  const another = el('button', { class: 'btn mood-another', text: COPY.another, attrs: { type: 'button' } });
  const toDesktop = el('button', { class: 'btn mood-desktop', text: COPY.toDesktop, attrs: { type: 'button' } });
  another.addEventListener('click', deps.onBack);
  toDesktop.addEventListener('click', deps.onDesktop);

  const back = el('button', { class: 'btn btn--small mood-back', text: `\u2190 ${COPY.backTop}`, attrs: { type: 'button' } });
  back.addEventListener('click', deps.onBack);

  const element = el(
    'article',
    { class: `mood-response${reduced ? '' : ' is-entering'}`, attrs: { 'aria-labelledby': 'mood-response-name' } },
    back,
    el('header', { class: 'mood-response__header' }, el('div', { class: 'mood-response__art' }, scene.element), el('div', { class: 'mood-response__title' }, heading, el('p', { class: 'mood-response__desc', text: feeling.description }))),
    message,
    after,
    el('div', { class: 'mood-nav' }, another, toDesktop),
    el('p', { class: 'mood-main-message', text: COPY.mainMessage }),
  );
  heading.id = 'mood-response-name';
  // Os botões surgem depois que a mensagem terminou de aparecer.
  element.style.setProperty('--after', `${0.35 + feeling.message.length * STEP}s`);

  return {
    element,
    focus: () => heading.focus(),
    destroy: () => note.destroy(),
  };
}
