import type { IconName } from '../types';
import { EventBus } from '../utils/EventBus';
import type { AudioManager } from './AudioManager';

export interface NotificationInput {
  title: string;
  message: string;
  icon?: IconName;
  /** Duração do aviso na tela, em ms. 0 mantém só no histórico. */
  timeout?: number;
  silent?: boolean;
}

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  icon: IconName;
  createdAt: Date;
  read: boolean;
  timeout: number;
}

const HISTORY_LIMIT = 30;

export class NotificationManager {
  readonly events = new EventBus<{ change: undefined; toast: NotificationItem }>();
  private items: NotificationItem[] = [];
  private nextId = 1;

  constructor(private readonly audio: AudioManager) {}

  notify(input: NotificationInput): NotificationItem {
    const item: NotificationItem = {
      id: this.nextId++,
      title: input.title,
      message: input.message,
      icon: input.icon ?? 'heart',
      createdAt: new Date(),
      read: false,
      timeout: input.timeout ?? 5000,
    };
    this.items = [item, ...this.items].slice(0, HISTORY_LIMIT);
    if (!input.silent) this.audio.play('notify');
    this.events.emit('change', undefined);
    if (item.timeout > 0) this.events.emit('toast', item);
    return item;
  }

  /** Mais recentes primeiro. */
  history(): readonly NotificationItem[] {
    return this.items;
  }

  unreadCount(): number {
    return this.items.filter((item) => !item.read).length;
  }

  markAllRead(): void {
    if (this.unreadCount() === 0) return;
    this.items = this.items.map((item) => ({ ...item, read: true }));
    this.events.emit('change', undefined);
  }

  clear(): void {
    this.items = [];
    this.events.emit('change', undefined);
  }
}
