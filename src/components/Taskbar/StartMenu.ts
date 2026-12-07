import type { AppManager } from '../../core/AppManager';
import type { AppDefinition } from '../../types';
import { el, onOutsidePress, svgToElement } from '../../utils/dom';
import { icon } from '../Icons/icons';

export interface StartMenuDeps {
  apps: AppManager;
  /** Elementos que, quando pressionados, não devem fechar o menu. */
  anchors: () => Array<HTMLElement | null>;
  onShutdown: () => void;
  onOpenChange: (open: boolean) => void;
}

const SYSTEM_VERSION = '0.1 · Etapa 01';

export class StartMenu {
  readonly element: HTMLElement;
  private open = false;

  constructor(private readonly deps: StartMenuDeps) {
    this.element = el('div', {
      class: 'start-menu',
      attrs: { role: 'menu', 'aria-label': 'Menu Iniciar', id: 'start-menu' },
    });
    this.element.hidden = true;
    this.element.addEventListener('keydown', (event) => this.onKeydown(event));
    onOutsidePress(() => [this.element, ...deps.anchors()], () => this.close());
    deps.apps.events.on('change', () => this.render());
    this.render();
  }

  get isOpen(): boolean {
    return this.open;
  }

  toggle(focusFirst = false): void {
    if (this.open) this.close();
    else this.show(focusFirst);
  }

  show(focusFirst = false): void {
    this.render();
    this.open = true;
    this.element.hidden = false;
    this.deps.onOpenChange(true);
    if (focusFirst) this.items()[0]?.focus();
  }

  close(): void {
    if (!this.open) return;
    this.open = false;
    this.element.hidden = true;
    this.deps.onOpenChange(false);
  }

  private render(): void {
    const apps = this.deps.apps.list();
    const planned = apps.filter((app) => app.menu === 'apps');
    const system = apps.filter((app) => app.menu === 'system');

    const header = el(
      'div',
      { class: 'start-menu__header' },
      el('span', { class: 'start-menu__logo' }, svgToElement(icon('heart', 32))),
      el(
        'div',
        {},
        el('strong', { class: 'start-menu__name', text: 'LariOS' }),
        el('span', { class: 'start-menu__edition', text: `Anniversary Edition · ${SYSTEM_VERSION}` }),
      ),
    );

    const list = el(
      'div',
      { class: 'start-menu__list' },
      el('p', { class: 'start-menu__group', text: 'Aplicativos', attrs: { role: 'presentation' } }),
      ...planned.map((app) => this.appItem(app)),
      el('hr', { class: 'start-menu__sep', attrs: { role: 'separator' } }),
      el('p', { class: 'start-menu__group', text: 'Sistema', attrs: { role: 'presentation' } }),
      ...system.map((app) => this.appItem(app)),
      el('hr', { class: 'start-menu__sep', attrs: { role: 'separator' } }),
      this.powerItem(),
    );

    this.element.replaceChildren(
      el('div', { class: 'start-menu__banner', attrs: { 'aria-hidden': 'true' } }, el('span', { text: 'LariOS' })),
      el('div', { class: 'start-menu__main' }, header, list),
    );
  }

  private appItem(app: AppDefinition): HTMLButtonElement {
    const planned = app.status === 'planned';
    const locked = !planned && this.deps.apps.isLocked(app);
    const button = el(
      'button',
      {
        class: 'menu-item',
        attrs: { type: 'button', role: 'menuitem', 'data-app-id': app.id, title: app.description },
      },
      el('span', { class: 'menu-item__icon' }, svgToElement(icon(app.icon, 32))),
      el('span', { class: 'menu-item__text' }, el('span', { class: 'menu-item__title', text: app.title })),
      planned ? el('span', { class: 'menu-item__tag', text: 'Em breve' }) : null,
      locked ? el('span', { class: 'menu-item__tag', text: 'Bloqueado' }) : null,
    );
    button.addEventListener('click', () => {
      this.close();
      this.deps.apps.open(app.id);
    });
    return button;
  }

  private powerItem(): HTMLButtonElement {
    const button = el(
      'button',
      { class: 'menu-item menu-item--power', attrs: { type: 'button', role: 'menuitem' } },
      el('span', { class: 'menu-item__icon' }, svgToElement(icon('power', 32))),
      el('span', { class: 'menu-item__text' }, el('span', { class: 'menu-item__title', text: 'Desligar…' })),
    );
    button.addEventListener('click', () => {
      this.close();
      this.deps.onShutdown();
    });
    return button;
  }

  private items(): HTMLButtonElement[] {
    return [...this.element.querySelectorAll<HTMLButtonElement>('.menu-item')];
  }

  private onKeydown(event: KeyboardEvent): void {
    const items = this.items();
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    let next: number | null = null;
    switch (event.key) {
      case 'ArrowDown':
        next = (index + 1) % items.length;
        break;
      case 'ArrowUp':
        next = (index <= 0 ? items.length : index) - 1;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = items.length - 1;
        break;
      case 'Escape':
        this.close();
        (this.deps.anchors()[0] as HTMLElement | null)?.focus();
        event.preventDefault();
        return;
      default:
        return;
    }
    event.preventDefault();
    items[next]?.focus();
  }
}
