import type { NotificationManager } from '../../core/NotificationManager';
import { formatTime } from '../../utils/clock';
import { el, onOutsidePress, svgToElement } from '../../utils/dom';
import { icon } from '../Icons/icons';

export interface NotificationCenterDeps {
  notifications: NotificationManager;
  anchors: () => Array<HTMLElement | null>;
  onOpenChange: (open: boolean) => void;
}

/** Painel com o histórico de notificações, aberto pela área de notificação. */
export class NotificationCenter {
  readonly element: HTMLElement;
  private readonly list: HTMLElement;
  private open = false;

  constructor(private readonly deps: NotificationCenterDeps) {
    const clear = el('button', { class: 'btn btn--small', text: 'Limpar tudo', attrs: { type: 'button' } });
    clear.addEventListener('click', () => deps.notifications.clear());

    this.list = el('ul', { class: 'notif-center__list' });
    this.element = el(
      'section',
      {
        class: 'notif-center',
        attrs: { role: 'dialog', 'aria-label': 'Central de notificações', id: 'notif-center' },
      },
      el('header', { class: 'notif-center__header' }, el('h2', { text: 'Notificações' }), clear),
      this.list,
    );
    this.element.hidden = true;
    this.element.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.close();
        (deps.anchors()[0] as HTMLElement | null)?.focus();
      }
    });
    onOutsidePress(() => [this.element, ...deps.anchors()], () => this.close());
    deps.notifications.events.on('change', () => {
      if (this.open) deps.notifications.markAllRead();
      this.render();
    });
    this.render();
  }

  toggle(): void {
    if (this.open) this.close();
    else this.show();
  }

  show(): void {
    this.open = true;
    this.element.hidden = false;
    this.deps.notifications.markAllRead();
    this.render();
    this.deps.onOpenChange(true);
  }

  close(): void {
    if (!this.open) return;
    this.open = false;
    this.element.hidden = true;
    this.deps.onOpenChange(false);
  }

  private render(): void {
    const items = this.deps.notifications.history();
    if (items.length === 0) {
      this.list.replaceChildren(
        el('li', { class: 'notif-center__empty', text: 'Nenhuma notificação por enquanto.' }),
      );
      return;
    }
    this.list.replaceChildren(
      ...items.map((item) =>
        el(
          'li',
          { class: 'notif-item' },
          el('span', { class: 'notif-item__icon' }, svgToElement(icon(item.icon, 32))),
          el(
            'div',
            { class: 'notif-item__text' },
            el('strong', { text: item.title }),
            el('p', { text: item.message }),
            el('time', { text: formatTime(item.createdAt) }),
          ),
        ),
      ),
    );
  }
}
