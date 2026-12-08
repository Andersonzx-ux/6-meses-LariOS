import { el, svgToElement } from '../../utils/dom';
import { motionReduced } from '../meu-lugar-favorito/effects';
import { MOTIFS } from '../../components/Icons/sprites';
import { PALETTE, pixelSvg } from '../../utils/pixel';
import { COPY } from './data';

export interface IntroHandle {
  element: HTMLElement;
  destroy(): void;
}

/**
 * Abertura: as frases surgem uma a uma e a pessoa entra no álbum quando quiser
 * (não avança sozinho, porque o texto merece ser lido com calma).
 * Com movimento reduzido tudo aparece de uma vez.
 */
export function createIntro(seenBefore: boolean, onDone: () => void): IntroHandle {
  const reduced = motionReduced();
  const step = seenBefore ? 0.18 : 0.8;
  let finished = false;

  const finish = (): void => {
    if (finished) return;
    finished = true;
    onDone();
  };

  const lines = COPY.introLines.map((text, i) => {
    const p = el('p', { class: i === 0 ? 'us-intro__hello' : 'us-intro__line', text });
    if (!reduced) p.style.animationDelay = `${0.25 + i * step}s`;
    return p;
  });
  const open = el('button', { class: 'btn btn--primary us-intro__open', text: COPY.introOpen, attrs: { type: 'button' } });
  open.addEventListener('click', finish);
  if (!reduced) open.style.animationDelay = `${0.25 + lines.length * step}s`;

  const heart = (size: number, className: string) => el('span', { class: className, attrs: { 'aria-hidden': 'true' } }, svgToElement(pixelSvg(MOTIFS.heart, size, PALETTE, 'us-pixel')));

  const element = el(
    'section',
    { class: `us-intro${reduced ? '' : ' is-animated'}`, attrs: { 'aria-label': 'Introdução' } },
    heart(28, 'us-intro__heart us-intro__heart--a'),
    heart(18, 'us-intro__heart us-intro__heart--b'),
    el('div', { class: 'us-intro__text' }, ...lines),
    open,
  );

  return {
    element,
    destroy: () => {
      finished = true;
    },
  };
}
