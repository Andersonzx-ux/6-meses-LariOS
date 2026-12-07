import { MOTIFS } from '../../components/Icons/sprites';
import { el, svgToElement } from '../../utils/dom';
import { PALETTE, pixelSvg } from '../../utils/pixel';
import { burstHearts, centerIn } from '../meu-lugar-favorito/effects';

export interface NoteHandle {
  element: HTMLElement;
  /** Mostra (ou troca) a mensagem curta. Sempre é um único aviso: nunca empilha. */
  show(label: string, text: string): void;
  destroy(): void;
}

/** O pequeno bilhete de "mais carinho" e de "surpresinha". */
export function createNote(): NoteHandle {
  const icon = el('span', { class: 'mood-note__icon', attrs: { 'aria-hidden': 'true' } }, svgToElement(pixelSvg(MOTIFS.heart, 14, PALETTE, 'mood-pixel')));
  const label = el('span', { class: 'mood-note__label' });
  const text = el('p', { class: 'mood-note__text' });
  const element = el('div', { class: 'mood-note', attrs: { role: 'status' } }, el('div', { class: 'mood-note__head' }, icon, label), text);
  element.hidden = true;
  let timer: number | undefined;

  return {
    element,
    show(title, message) {
      window.clearTimeout(timer);
      label.textContent = title;
      text.textContent = message;
      element.hidden = false;
      element.classList.remove('is-shown');
      void element.offsetWidth; // reinicia a animação
      element.classList.add('is-shown');
      timer = window.setTimeout(() => burstHearts(element, centerIn(element, icon), 6), 60);
    },
    destroy: () => window.clearTimeout(timer),
  };
}
