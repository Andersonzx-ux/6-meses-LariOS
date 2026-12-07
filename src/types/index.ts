import type { AppManager } from '../core/AppManager';
import type { AudioManager } from '../core/AudioManager';
import type { NotificationManager } from '../core/NotificationManager';
import type { StorageManager } from '../core/StorageManager';
import type { WindowManager } from '../core/WindowManager';

export type IconName =
  | 'heart'
  | 'about'
  | 'settings'
  | 'power'
  | 'pin'
  | 'mail'
  | 'dreams'
  | 'mood'
  | 'lock'
  | 'us'
  | 'falls'
  | 'bell'
  | 'window';

export type WallpaperId = 'xadrez' | 'listras' | 'bolinhas' | 'noite';

export type MotionPreference = 'system' | 'reduce' | 'full';

/** Preferências básicas persistidas no LocalStorage. */
export interface Settings {
  schemaVersion: 1;
  wallpaper: WallpaperId;
  /** Volume dos sons do sistema, de 0 a 1. */
  volume: number;
  muted: boolean;
  motion: MotionPreference;
  /** Data (ISO) da primeira abertura do sistema neste navegador. */
  firstRunAt: string | null;
}

/* ------------------------------ Janelas ------------------------------ */

export interface WindowState {
  id: string;
  appId: string;
  title: string;
  icon: IconName;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  z: number;
  minimized: boolean;
  maximized: boolean;
}

/** Interface que o conteúdo de uma janela usa para falar com ela. */
export interface WindowHandle {
  readonly id: string;
  setTitle(title: string): void;
  focus(): void;
  close(): void;
}

/**
 * Opções para abrir uma janela. O WindowManager não conhece o conteúdo:
 * quem chama entrega uma função `mount` que preenche o elemento recebido.
 */
export interface WindowOptions {
  appId: string;
  title: string;
  icon: IconName;
  width: number;
  height: number;
  minWidth?: number;
  minHeight?: number;
  /** Retorna uma função de limpeza, chamada quando a janela fecha. */
  mount: (content: HTMLElement, handle: WindowHandle) => (() => void) | void;
}

/* ---------------------------- Aplicativos ---------------------------- */

export interface SystemServices {
  storage: StorageManager;
  audio: AudioManager;
  notifications: NotificationManager;
  windows: WindowManager;
  apps: AppManager;
}

export interface AppContext {
  appId: string;
  services: SystemServices;
  window: WindowHandle;
}

export interface AppInstance {
  destroy?: () => void;
}

export type AppStatus = 'available' | 'planned';

export interface AppDefinition {
  id: string;
  title: string;
  /** Texto curto exibido em dicas e no menu. */
  description: string;
  icon: IconName;
  status: AppStatus;
  /** Aparece como ícone na área de trabalho. */
  desktop?: boolean;
  /** Aparece no menu iniciar e em qual grupo. */
  menu?: 'apps' | 'system';
  /** Quando verdadeiro, abrir de novo apenas foca a janela existente. */
  singleInstance?: boolean;
  window?: { width: number; height: number; minWidth?: number; minHeight?: number };
  /** Atalho que abre um endereço externo em outra guia (sem janela e sem `mount`). */
  href?: string;
  /** Ids de aplicativos que precisam ter sido abertos antes de este liberar. */
  requires?: readonly string[];
  /** Ausente em aplicativos planejados. */
  mount?: (root: HTMLElement, ctx: AppContext) => AppInstance | void;
}
