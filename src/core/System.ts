import { registerBuiltInApps } from '../apps';
import { BootScreen } from '../components/Boot/BootScreen';
import { showShutdownScreen } from '../components/Boot/ShutdownScreen';
import { NotificationCenter } from '../components/Notifications/NotificationCenter';
import { ToastHost } from '../components/Notifications/ToastHost';
import { StartMenu } from '../components/Taskbar/StartMenu';
import { Taskbar } from '../components/Taskbar/Taskbar';
import type { SystemServices } from '../types';
import { el } from '../utils/dom';
import { AppManager } from './AppManager';
import { AudioManager } from './AudioManager';
import { DesktopManager } from './DesktopManager';
import { NotificationManager } from './NotificationManager';
import { StorageManager } from './StorageManager';
import { WindowManager } from './WindowManager';

/** Raiz de composição: cria os gerenciadores, monta a interface e controla o ciclo de energia. */
export class System {
  readonly storage: StorageManager;
  readonly audio: AudioManager;
  readonly notifications: NotificationManager;
  readonly desktop: DesktopManager;
  readonly windows: WindowManager;
  readonly apps: AppManager;

  private readonly shell: HTMLElement;
  private readonly taskbar: Taskbar;
  private readonly startMenu: StartMenu;
  private readonly notificationCenter: NotificationCenter;
  private readonly motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor(private readonly root: HTMLElement) {
    this.storage = new StorageManager();
    this.audio = new AudioManager(this.storage);
    this.notifications = new NotificationManager(this.audio);

    // Os gerenciadores dependem uns dos outros apenas por interfaces estreitas.
    const services = (): SystemServices => ({
      storage: this.storage,
      audio: this.audio,
      notifications: this.notifications,
      windows: this.windows,
      apps: this.apps,
    });
    this.desktop = new DesktopManager(this.audio, (appId) => this.apps.open(appId));
    this.windows = new WindowManager(this.desktop.windowLayer, this.audio);
    this.apps = new AppManager(this.windows, services);
    registerBuiltInApps(this.apps);
    this.desktop.renderIcons(this.apps.list(), (app) => this.apps.isLocked(app));
    this.apps.events.on('change', () =>
      this.desktop.updateLocks(this.apps.list(), (app) => this.apps.isLocked(app)),
    );
    this.taskbar = new Taskbar({
      windows: this.windows,
      notifications: this.notifications,
      onToggleStart: (viaKeyboard) => {
        this.notificationCenter.close();
        this.startMenu.toggle(viaKeyboard);
        this.audio.play('click');
      },
      onToggleNotifications: () => {
        this.startMenu.close();
        this.notificationCenter.toggle();
      },
    });
    this.startMenu = new StartMenu({
      apps: this.apps,
      anchors: () => [this.taskbar.startButton],
      onShutdown: () => void this.shutdown(),
      onOpenChange: (open) => this.taskbar.setStartOpen(open),
    });
    this.notificationCenter = new NotificationCenter({
      notifications: this.notifications,
      anchors: () => [this.taskbar.notificationButton],
      onOpenChange: (open) => this.taskbar.setNotificationsOpen(open),
    });

    this.shell = el(
      'div',
      { class: 'os' },
      this.desktop.element,
      this.taskbar.element,
      this.startMenu.element,
      this.notificationCenter.element,
      new ToastHost(this.notifications).element,
    );

    this.storage.events.on('settings', () => this.applyPreferences());
    this.motionQuery.addEventListener('change', () => this.applyPreferences());
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        this.startMenu.close();
        this.notificationCenter.close();
      }
    });
  }

  async start(): Promise<void> {
    this.applyPreferences();
    this.shell.setAttribute('inert', '');
    this.root.append(this.shell);
    await this.boot(2800);
    this.shell.removeAttribute('inert');
    this.notifications.notify({
      title: 'Bem-vinda ao LariOS',
      message: 'Seu sistema está pronto. Explore à vontade.',
      icon: 'heart',
    });
  }

  async shutdown(): Promise<void> {
    this.windows.closeAll();
    this.shell.setAttribute('inert', '');
    await showShutdownScreen(this.root);
    await this.boot(1600);
    this.shell.removeAttribute('inert');
    this.taskbar.startButton.focus();
  }

  private async boot(duration: number): Promise<void> {
    const reduceMotion = this.isMotionReduced();
    await new BootScreen().run(this.root, { duration: reduceMotion ? 900 : duration, reduceMotion });
    this.audio.play('startup');
  }

  isMotionReduced(): boolean {
    const { motion } = this.storage.getSettings();
    return motion === 'reduce' || (motion === 'system' && this.motionQuery.matches);
  }

  private applyPreferences(): void {
    const settings = this.storage.getSettings();
    this.desktop.setWallpaper(settings.wallpaper);
    document.documentElement.dataset.motion = this.isMotionReduced() ? 'reduce' : 'full';
  }
}
