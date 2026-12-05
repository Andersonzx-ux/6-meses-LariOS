import type { AppDefinition } from '../../types';
import { el, svgToElement } from '../../utils/dom';
import { icon } from '../Icons/icons';

/** Atalho da área de trabalho (um botão, para funcionar com teclado). */
export function createDesktopIcon(app: AppDefinition): HTMLButtonElement {
  const button = el(
    'button',
    {
      class: 'desk-icon',
      attrs: { type: 'button', 'data-app-id': app.id, title: app.description },
    },
    el('span', { class: 'desk-icon__art' }, svgToElement(icon(app.icon, 48))),
    el('span', { class: 'desk-icon__label', text: app.title }),
  );
  return button;
}
