import { el } from '../../utils/dom';
import { COPY } from './data';

export interface BarDeps {
  /** Texto de progresso, ex.: "Capítulo 3 de 7". */
  label?: string;
  /** Posição atual entre os pontinhos (começa em 0) e quantos existem. */
  dots?: { current: number; total: number };
  onPrev?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  onIndex?: () => void;
  onRandom?: () => void;
  /** Botão extra à esquerda (ex.: "Voltar ao índice"). */
  extra?: { label: string; onClick: () => void };
}

/** A barra de folhear: progresso, anterior e próximo, índice e lembrança aleatória. */
export function createBar(deps: BarDeps): HTMLElement {
  const button = (className: string, text: string, onClick: () => void, primary = false): HTMLButtonElement => {
    const node = el('button', { class: `btn${primary ? ' btn--primary' : ''} ${className}`, text, attrs: { type: 'button' } });
    node.addEventListener('click', onClick);
    return node;
  };

  const progress = el(
    'div',
    { class: 'us-progress' },
    deps.label ? el('span', { class: 'us-progress__label', text: deps.label, attrs: { 'aria-live': 'polite' } }) : null,
    deps.dots
      ? el('span', { class: 'us-dots', attrs: { 'aria-hidden': 'true' } }, ...Array.from({ length: deps.dots.total }, (_, i) => el('span', { class: `us-dot${i === deps.dots!.current ? ' is-current' : i < deps.dots!.current ? ' is-past' : ''}` })))
      : null,
  );

  const turn = el(
    'div',
    { class: 'us-turn' },
    deps.onPrev ? button('us-prev', `\u2190 ${COPY.prev}`, deps.onPrev) : null,
    deps.extra ? button('us-extra', deps.extra.label, deps.extra.onClick) : null,
    deps.onNext ? button('us-next', `${deps.nextLabel ?? COPY.next} \u2192`, deps.onNext, true) : null,
  );

  const tools = el(
    'div',
    { class: 'us-tools' },
    deps.onIndex ? button('btn--small us-index-btn', COPY.index, deps.onIndex) : null,
    deps.onRandom ? button('btn--small us-random', COPY.random, deps.onRandom) : null,
  );

  return el('nav', { class: 'us-bar', attrs: { 'aria-label': 'Folhear o álbum' } }, progress, turn, tools);
}
