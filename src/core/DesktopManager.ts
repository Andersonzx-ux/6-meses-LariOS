import { applyLock, createDesktopIcon } from '../components/Desktop/DesktopIcon';
import { createHomeWidget } from '../components/Desktop/HomeWidget';
import type { AppDefinition, WallpaperId } from '../types';
import { el, isCompactViewport, prefersCoarsePointer } from '../utils/dom';
import type { AudioManager } from './AudioManager';
import { wallpaperById } from './wallpapers';

/**
 * A superfície da área de trabalho: papel de parede, ícones e a camada
 * onde as janelas vivem.
 */
export class DesktopManager {
  readonly element: HTMLElement;
  readonly windowLayer: HTMLElement;
  private readonly iconLayer: HTMLElement;
  private selected: HTMLElement | null = null;

  constructor(
    private readonly audio: AudioManager,
    private readonly onLaunch: (appId: string) => void,
  ) {
    this.iconLayer = el('nav', { class: 'desktop__icons', attrs: { 'aria-label': 'Aplicativos' } });
    this.windowLayer = el('div', { class: 'desktop__windows' });
    const widget = createHomeWidget();
    this.element = el(
      'main',
      { class: 'desktop', attrs: { id: 'desktop' } },
      widget.element,
      this.iconLayer,
      el('p', {
        class: 'desktop__watermark',
        attrs: { 'aria-hidden': 'true' },
        text: 'LariOS · Anniversary Edition',
      }),
      this.windowLayer,
    );

    this.element.addEventListener('pointerdown', (event) => {
      if (event.target === this.element || event.target === this.iconLayer) this.select(null);
    });
    this.iconLayer.addEventListener('click', (event) => this.onIconClick(event));
    this.iconLayer.addEventListener('dblclick', (event) => {
      const id = this.appIdFrom(event.target);
      if (id) this.launch(id);
    });
  }

  setWallpaper(id: WallpaperId): void {
    const wallpaper = wallpaperById(id);
    this.element.style.background = wallpaper.background;
    this.element.dataset.tone = wallpaper.tone;
    this.element.dataset.wallpaper = wallpaper.id;
  }

  /** Recria os atalhos a partir dos aplicativos registrados. */
  renderIcons(apps: readonly AppDefinition[], isLocked: (app: AppDefinition) => boolean = () => false): void {
    const items = apps.filter((app) => app.desktop);
    this.iconLayer.replaceChildren(...items.map((app) => createDesktopIcon(app, isLocked(app))));
    this.selected = null;
  }

  /** Atualiza só os cadeados, sem recriar os atalhos (mantém seleção e foco). */
  updateLocks(apps: readonly AppDefinition[], isLocked: (app: AppDefinition) => boolean): void {
    for (const app of apps) {
      const button = this.iconLayer.querySelector<HTMLElement>('.desk-icon[data-app-id="' + app.id + '"]');
      if (button && app.requires) applyLock(button, app, isLocked(app));
    }
  }

  private select(button: HTMLElement | null): void {
    this.selected?.classList.remove('is-selected');
    this.selected = button;
    button?.classList.add('is-selected');
  }

  private appIdFrom(target: EventTarget | null): string | null {
    const button = (target as HTMLElement | null)?.closest<HTMLElement>('.desk-icon');
    return button?.dataset.appId ?? null;
  }

  private onIconClick(event: MouseEvent): void {
    const button = (event.target as HTMLElement).closest<HTMLElement>('.desk-icon');
    if (!button) return;
    this.select(button);
    this.audio.play('click');
    // Teclado (detail 0) e toque abrem direto; mouse pede clique duplo.
    const direct = event.detail === 0 || isCompactViewport() || prefersCoarsePointer();
    if (direct && button.dataset.appId) this.launch(button.dataset.appId);
  }

  private launch(appId: string): void {
    this.onLaunch(appId);
  }
}
