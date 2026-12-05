import type { NotificationManager } from '../../core/NotificationManager';
import type { WindowManager } from '../../core/WindowManager';
import type { WindowState } from '../../types';
import { formatDate, formatLongDate, formatTime, startClock } from '../../utils/clock';
import { el, svgToElement } from '../../utils/dom';
import { icon } from '../Icons/icons';

export interface TaskbarDeps {
  windows: WindowManager;
  notifications: NotificationManager;
  onToggleStart: (viaKeyboard: boolean) => void;
  onToggleNotifications: () => void;
}

export class Taskbar {
  readonly element: HTMLElement;
  readonly startButton: HTMLButtonElement;
  readonly notificationButton: HTMLButtonElement;
  private readonly tasks: HTMLElement;
  private readonly badge: HTMLElement;
  private readonly taskButtons = new Map<string, HTMLButtonElement>();

  constructor(private readonly deps: TaskbarDeps) {
    this.startButton = el(
      'button',
      {
        class: 'start-button',
        attrs: {
          type: 'button',
          'aria-haspopup': 'menu',
          'aria-expanded': 'false',
          'aria-label': 'Menu Iniciar do LariOS',
        },
      },
      el('span', { class: 'start-button__icon' }, svgToElement(icon('heart', 32))),
      el('span', { class: 'start-button__label', text: 'LariOS' }),
    );
    this.startButton.addEventListener('click', (event) => deps.onToggleStart(event.detail === 0));

    this.tasks = el('div', { class: 'taskbar__tasks', attrs: { role: 'group', 'aria-label': 'Janelas abertas' } });

    this.badge = el('span', { class: 'tray__badge', attrs: { 'aria-hidden': 'true' } });
    this.notificationButton = el(
      'button',
      {
        class: 'tray__button',
        attrs: { type: 'button', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' },
      },
      svgToElement(icon('bell', 16)),
      this.badge,
    );
    this.notificationButton.addEventListener('click', () => deps.onToggleNotifications());

    const time = el('time', { class: 'tray__time' });
    const date = el('span', { class: 'tray__date' });
    const clock = el('div', { class: 'tray__clock' }, time, date);
    startClock((now) => {
      time.textContent = formatTime(now);
      time.dateTime = now.toISOString();
      date.textContent = formatDate(now);
      clock.title = formatLongDate(now);
    });

    this.element = el(
      'footer',
      { class: 'taskbar', attrs: { role: 'toolbar', 'aria-label': 'Barra de tarefas' } },
      this.startButton,
      el('span', { class: 'taskbar__divider', attrs: { 'aria-hidden': 'true' } }),
      this.tasks,
      el('div', { class: 'tray' }, this.notificationButton, clock),
    );

    deps.windows.events.on('change', () => this.renderTasks());
    deps.notifications.events.on('change', () => this.renderBadge());
    this.renderTasks();
    this.renderBadge();
  }

  setStartOpen(open: boolean): void {
    this.startButton.setAttribute('aria-expanded', String(open));
    this.startButton.classList.toggle('is-pressed', open);
  }

  setNotificationsOpen(open: boolean): void {
    this.notificationButton.setAttribute('aria-expanded', String(open));
    this.notificationButton.classList.toggle('is-pressed', open);
  }

  /** Atualiza os botões sem recriá-los, para o foco do teclado não se perder. */
  private renderTasks(): void {
    const windows = this.deps.windows.list();
    const activeId = this.deps.windows.getActiveId();
    const ids = new Set(windows.map((state) => state.id));

    for (const [id, button] of this.taskButtons) {
      if (!ids.has(id)) {
        button.remove();
        this.taskButtons.delete(id);
      }
    }

    windows.forEach((state, index) => {
      let button = this.taskButtons.get(state.id);
      if (!button) {
        button = this.createTask(state);
        this.taskButtons.set(state.id, button);
      }
      this.updateTask(button, state, state.id === activeId);
      if (this.tasks.children[index] !== button) this.tasks.insertBefore(button, this.tasks.children[index] ?? null);
    });

    this.tasks.dataset.count = String(windows.length);
  }

  private createTask(state: WindowState): HTMLButtonElement {
    const button = el(
      'button',
      { class: 'task', attrs: { type: 'button' } },
      el('span', { class: 'task__icon' }, svgToElement(icon(state.icon, 16))),
      el('span', { class: 'task__label' }),
    );
    button.addEventListener('click', () => this.deps.windows.toggleFromTaskbar(state.id));
    return button;
  }

  private updateTask(button: HTMLButtonElement, state: WindowState, active: boolean): void {
    const label = button.querySelector('.task__label');
    if (label && label.textContent !== state.title) label.textContent = state.title;
    button.title = state.title;
    button.setAttribute('aria-pressed', String(active));
    button.dataset.state = state.minimized ? 'minimized' : active ? 'active' : 'open';
  }

  private renderBadge(): void {
    const unread = this.deps.notifications.unreadCount();
    this.badge.textContent = unread > 9 ? '9+' : String(unread);
    this.badge.hidden = unread === 0;
    this.notificationButton.setAttribute(
      'aria-label',
      unread > 0 ? `Notificações, ${unread} novas` : 'Notificações',
    );
  }
}
