import { el, svgToElement } from '../../utils/dom';
import { icon } from '../Icons/icons';

/** Tela exibida depois de "Desligar". Resolve quando a pessoa pede para ligar de novo. */
export function showShutdownScreen(parent: HTMLElement): Promise<void> {
  return new Promise((resolve) => {
    const button = el('button', {
      class: 'btn btn--primary',
      text: 'Ligar de novo',
      attrs: { type: 'button' },
    });
    const screen = el(
      'div',
      { class: 'shutdown', attrs: { role: 'alertdialog', 'aria-label': 'Sistema desligado' } },
      el(
        'div',
        { class: 'shutdown__box' },
        el('span', { class: 'shutdown__icon' }, svgToElement(icon('power', 48))),
        el('h2', { class: 'shutdown__title', text: 'O LariOS foi desligado' }),
        el('p', { class: 'shutdown__text', text: 'Você já pode fechar esta aba com tranquilidade. Até logo!' }),
        button,
      ),
    );
    button.addEventListener('click', () => {
      screen.remove();
      resolve();
    });
    parent.append(screen);
    button.focus();
  });
}
