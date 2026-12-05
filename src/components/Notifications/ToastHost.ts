import type { NotificationItem, NotificationManager } from '../../core/NotificationManager';
import { el, svgToElement } from '../../utils/dom';
import { icon } from '../Icons/icons';

const MAX_VISIBLE = 3;

/** Avisos temporários no canto da tela. */
export class ToastHost {
  readonly element: HTMLElement;

  constructor(notifications: NotificationManager) {
    this.element = el('div', {
      class: 'toasts',
      attrs: { role: 'region', 'aria-live': 'polite', 'aria-label': 'Avisos do sistema' },
    });
    notifications.events.on('toast', (item) => this.show(item));
  }

  private show(item: NotificationItem): void {
    const close = el('button', {
      class: 'toast__close',
      text: '×',
      attrs: { type: 'button', 'aria-label': 'Dispensar aviso' },
    });
    const toast = el(
      'article',
      { class: 'toast' },
      el('span', { class: 'toast__icon' }, svgToElement(icon(item.icon, 32))),
      el(
        'div',
        { class: 'toast__text' },
        el('strong', { class: 'toast__title', text: item.title }),
        el('p', { class: 'toast__message', text: item.message }),
      ),
      close,
    );

    const dismiss = () => {
      window.clearTimeout(timer);
      toast.remove();
    };
    const timer = window.setTimeout(dismiss, item.timeout);
    close.addEventListener('click', dismiss);

    this.element.append(toast);
    while (this.element.children.length > MAX_VISIBLE) this.element.firstElementChild?.remove();
  }
}
