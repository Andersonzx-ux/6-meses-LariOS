import { MOTIFS } from '../../components/Icons/sprites';
import { el, svgToElement } from '../../utils/dom';
import { PALETTE, pixelSvg } from '../../utils/pixel';
import { motionReduced } from '../meu-lugar-favorito/effects';
import { COPY, type Feeling } from './data';
import { createNote, type NoteHandle } from './Note';
import { createScene, type SceneHandle } from './Scene';

export interface ChooseDeps {
  feelings: readonly Feeling[];
  /** Chamado depois da animação do cartão escolhido. */
  onPick: (id: string) => void;
  /** Próxima mensagem de "Uma surpresinha?". */
  nextSurprise: () => string;
}

export interface ChooseHandle {
  element: HTMLElement;
  focusFeeling(id: string): void;
  destroy(): void;
}

/** Tempo da animação do cartão antes de abrir a resposta (ms). */
const PICK_MS = 800;

/** A abertura do Mood e os cartões de sentimentos. */
export function createChoose(deps: ChooseDeps): ChooseHandle {
  const scenes = new Map<string, SceneHandle>();
  const cards = new Map<string, HTMLButtonElement>();
  let timer: number | undefined;
  let choosing = false;

  const items = deps.feelings.map((feeling) => {
    const scene = createScene(feeling.face, feeling.animation);
    scenes.set(feeling.id, scene);
    const card = el(
      'button',
      { class: 'mood-card', attrs: { type: 'button', 'data-feeling-id': feeling.id, 'aria-label': `${feeling.name}. ${feeling.description}` } },
      el('span', { class: 'mood-card__art' }, scene.element),
      el('strong', { class: 'mood-card__name', text: feeling.name, attrs: { 'aria-hidden': 'true' } }),
      el('span', { class: 'mood-card__desc', text: feeling.description, attrs: { 'aria-hidden': 'true' } }),
    );
    cards.set(feeling.id, card);
    card.addEventListener('click', () => pick(feeling.id));
    return el('li', { class: 'mood-grid__item' }, card);
  });

  function pick(id: string): void {
    if (choosing) return;
    choosing = true;
    const chosen = cards.get(id);
    if (motionReduced()) {
      deps.onPick(id);
      return;
    }
    element.classList.add('is-choosing');
    for (const [otherId, card] of cards) {
      card.disabled = true;
      card.classList.toggle('is-picked', otherId === id);
    }
    scenes.get(id)?.setLive(true);
    chosen?.setAttribute('aria-pressed', 'true');
    timer = window.setTimeout(() => deps.onPick(id), PICK_MS);
  }

  const note: NoteHandle = createNote();
  const surprise = el(
    'button',
    { class: 'btn btn--small mood-surprise', attrs: { type: 'button' } },
    el('span', { class: 'mood-surprise__heart', attrs: { 'aria-hidden': 'true' } }, svgToElement(pixelSvg(MOTIFS.heart, 12, PALETTE, 'mood-pixel'))),
    el('span', { text: COPY.surprise }),
  );
  surprise.addEventListener('click', () => note.show(COPY.noteSurprise, deps.nextSurprise()));

  const element = el(
    'section',
    { class: 'mood-choose' },
    el(
      'header',
      { class: 'mood-header' },
      el('h2', { class: 'mood-title' }, el('span', { class: 'mood-title__heart', attrs: { 'aria-hidden': 'true' } }, svgToElement(pixelSvg(MOTIFS.heart, 18, PALETTE, 'mood-pixel'))), el('span', { text: COPY.title })),
      el('p', { class: 'mood-subtitle', text: COPY.subtitle }),
    ),
    el('section', { class: 'mood-intro', attrs: { 'aria-label': 'Apresentação' } }, el('p', { class: 'mood-intro__hello', text: COPY.greeting }), ...COPY.intro.map((line) => el('p', { class: 'mood-intro__line', text: line }))),
    el('ul', { class: 'mood-grid', attrs: { 'aria-label': COPY.gridLabel } }, ...items),
    el('footer', { class: 'mood-footer' }, el('p', { class: 'mood-closing', text: COPY.closing }), surprise),
    note.element,
  );

  return {
    element,
    focusFeeling: (id) => cards.get(id)?.focus(),
    destroy: () => {
      window.clearTimeout(timer);
      note.destroy();
    },
  };
}
