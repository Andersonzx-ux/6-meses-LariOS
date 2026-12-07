import { el, svgToElement } from '../../utils/dom';
import { motionReduced } from '../meu-lugar-favorito/effects';
import { COPY } from './data';
import { skyStarSvg } from './icons';

export interface IntroHandle {
  element: HTMLElement;
  destroy(): void;
}

/**
 * Abertura curta: as duas frases surgem uma a uma sobre um céu escuro e o universo se abre.
 * Toque, clique, Enter ou o botão pulam. Com movimento reduzido não há animação nem avanço
 * automático: a pessoa entra quando quiser.
 */
export function createIntro(seenBefore: boolean, onDone: () => void): IntroHandle {
  const reduced = motionReduced();
  const step = seenBefore ? 0.15 : 1.1;
  let finished = false;
  let timer: number | undefined;

  const finish = (): void => {
    if (finished) return;
    finished = true;
    window.clearTimeout(timer);
    onDone();
  };

  const open = el('button', { class: 'btn btn--primary drm-intro__open', text: COPY.introOpen, attrs: { type: 'button' } });
  open.addEventListener('click', (event) => {
    event.stopPropagation();
    finish();
  });

  const lines = COPY.introLines.map((text, i) => {
    const p = el('p', { class: 'drm-intro__line', text });
    if (!reduced) p.style.animationDelay = `${0.3 + i * step}s`;
    return p;
  });

  const element = el(
    'section',
    { class: `drm-intro${reduced ? '' : ' is-animated'}`, attrs: { 'aria-label': 'Introdução' } },
    el('span', { class: 'drm-intro__star', attrs: { 'aria-hidden': 'true' } }, svgToElement(skyStarSvg(false, 40))),
    el('div', { class: 'drm-intro__text' }, ...lines),
    open,
  );
  element.addEventListener('click', finish);

  if (!reduced) {
    const readTime = 0.3 + lines.length * step + (seenBefore ? 0.9 : 4.2);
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
