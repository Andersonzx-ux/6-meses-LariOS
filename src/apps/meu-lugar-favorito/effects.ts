import { MOTIFS } from '../../components/Icons/sprites';
import { svgToElement } from '../../utils/dom';
import { PALETTE, pixelSvg } from '../../utils/pixel';

/** O sistema pediu menos movimento (ou o usuário escolheu isso nas Configurações)? */
export function motionReduced(): boolean {
  return document.documentElement.dataset.motion === 'reduce';
}

/** Ponto central de um elemento, em coordenadas do `host`. */
export function centerIn(host: HTMLElement, element: Element): { x: number; y: number } {
  const h = host.getBoundingClientRect();
  const r = element.getBoundingClientRect();
  return { x: r.left - h.left + r.width / 2, y: r.top - h.top + r.height / 2 };
}

/** Corações e brilhos que sobem a partir de um ponto. Não faz nada com movimento reduzido. */
export function burstHearts(host: HTMLElement, at: { x: number; y: number }, count = 9): void {
  if (motionReduced()) return;
  for (let i = 0; i < count; i++) {
    const sparkle = i % 3 === 2;
    const piece = svgToElement(pixelSvg(sparkle ? MOTIFS.sparkle : MOTIFS.heart, sparkle ? 14 : 14, PALETTE, 'mlf-piece'));
    piece.style.left = `${at.x - 7}px`;
    piece.style.top = `${at.y - 7}px`;
    host.append(piece);
    const angle = (-Math.PI / 2) + ((i / count) - 0.5) * Math.PI * 1.3;
    const distance = 38 + (i % 4) * 14;
    const animation = piece.animate(
      [
        { transform: 'translate(0, 0) scale(0.4)', opacity: 0 },
        { transform: `translate(${Math.cos(angle) * distance * 0.5}px, ${Math.sin(angle) * distance * 0.5}px) scale(1)`, opacity: 1, offset: 0.35 },
        { transform: `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance - 18}px) scale(0.8)`, opacity: 0 },
      ],
      { duration: 900 + (i % 3) * 120, easing: 'steps(8, end)', delay: i * 30 },
    );
    animation.onfinish = () => piece.remove();
  }
}

/**
 * Faz `flyer` sair da posição de `from` e pousar na de `to`, encolhendo e girando
 * um pouco, como uma fotografia sendo guardada. Resolve quando termina.
 */
export function flyTo(host: HTMLElement, flyer: HTMLElement, from: Element, to: Element): Promise<void> {
  if (motionReduced()) return Promise.resolve();
  const h = host.getBoundingClientRect();
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  flyer.style.cssText += `position:absolute;left:${a.left - h.left}px;top:${a.top - h.top}px;width:${a.width}px;height:${a.height}px;z-index:5;pointer-events:none;`;
  host.append(flyer);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const scale = Math.max(0.12, b.width / a.width);
  const animation = flyer.animate(
    [
      { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx * 0.25}px, ${dy * 0.25 - 26}px) scale(0.86) rotate(-5deg)`, opacity: 1, offset: 0.3 },
      { transform: `translate(${dx}px, ${dy}px) scale(${scale}) rotate(6deg)`, opacity: 1 },
    ],
    { duration: 800, easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' },
  );
  return new Promise((resolve) => {
    animation.onfinish = () => {
      flyer.remove();
      resolve();
    };
    animation.oncancel = () => {
      flyer.remove();
      resolve();
    };
  });
}
