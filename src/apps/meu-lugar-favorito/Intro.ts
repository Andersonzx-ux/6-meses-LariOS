import { icon } from '../../components/Icons/icons';
import { el, svgToElement } from '../../utils/dom';
import { COPY } from './data';
import { motionReduced } from './effects';

export interface IntroHandle {
  element: HTMLElement;
  /** Cancela temporizadores (ao fechar a janela). */
  destroy(): void;
}

/**
 * Introdução poética: as frases aparecem uma a uma e, em seguida, o álbum se abre.
 * Dá para pular a qualquer momento (toque, clique ou Enter). Com movimento reduzido
 * não há animação nem avanço automático: a pessoa abre quando quiser.
 */
export function createIntro(lines: readonly string[], seenBefore: boolean, onDone: () => void): IntroHandle {
  const reduced = motionReduced();
  const step = seenBefore ? 0.14 : 0.6;
  let finished = false;
  let timer: number | undefined;

  const finish = () => {
    if (finished) return;
    finished = true;
    window.clearTimeout(timer);
    onDone();
  };

  const open = el('button', { class: 'btn btn--primary mlf-intro__open', text: COPY.open, attrs: { type: 'button' } });
  open.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });

  const text = el(
    'div',
    { class: 'mlf-intro__text' },
    ...lines.map((line, i) => {
      const p = el('p', { class: 'mlf-intro__line', text: line });
      if (!reduced) p.style.animationDelay = `${0.25 + i * step}s`;
      return p;
    }),
  );

  const element = el(
    'section',
    { class: 'mlf-intro', attrs: { 'aria-label': 'Introdução' } },
    el('span', { class: 'mlf-intro__heart' }, svgToElement(icon('heart', 48))),
    text,
    open,
  );
  if (!reduced) element.classList.add('is-animated');
  // Clicar em qualquer ponto também continua.
  element.addEventListener('click', finish);

  if (!reduced) {
    const readTime = 0.25 + lines.length * step + (seenBefore ? 0.7 : 2.2);
    timer = window.setTimeout(finish, readTime * 1000);
  }

  return {
    element,
    destroy: () => {
      finished = true;
      window.clearTimeout(timer);
    },
  };
}
