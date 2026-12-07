import type { AppDefinition } from '../../types';
import { el, svgToElement } from '../../utils/dom';
import { icon } from '../Icons/icons';

/** Atalho da área de trabalho (um botão, para funcionar com teclado). */
export function createDesktopIcon(app: AppDefinition, locked = false): HTMLButtonElement {
  const button = el(
    'button',
    {
      class: 'desk-icon',
      attrs: { type: 'button', 'data-app-id': app.id, title: app.description },
    },
    el('span', { class: 'desk-icon__art' }, svgToElement(icon(app.icon, 48))),
    el('span', { class: 'desk-icon__label', text: app.title }),
  );
  applyLock(button, app, locked);
  return button;
}

/** Mostra ou esconde o cadeado de um atalho que depende de outros aplicativos. */
export function applyLock(button: HTMLElement, app: AppDefinition, locked: boolean): void {
  button.classList.toggle('is-locked', locked);
  button.title = locked ? 'Ainda não... falta conhecer os outros cantinhos.' : app.description;
  const art = button.querySelector('.desk-icon__art');
  const badge = art?.querySelector('.desk-icon__lock');
  if (locked && art && !badge) {
    art.append(el('span', { class: 'desk-icon__lock', attrs: { 'aria-hidden': 'true' } }, svgToElement(icon('lock', 20))));
  } else if (!locked) {
    badge?.remove();
  }
  if (locked) button.setAttribute('aria-description', 'Bloqueado por enquanto');
  else button.removeAttribute('aria-description');
}
