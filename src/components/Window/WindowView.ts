import type { WindowState } from '../../types';
import { el, isCompactViewport, svgToElement } from '../../utils/dom';
import { icon, WINDOW_GLYPHS } from '../Icons/icons';

export interface WindowViewCallbacks {
  onFocus(id: string): void;
  onMinimize(id: string): void;
  onToggleMaximize(id: string): void;
  onClose(id: string): void;
  onMove(id: string, x: number, y: number): void;
}

/**
 * Representação visual de uma janela. Não guarda regras de negócio:
 * apenas desenha o estado recebido e repassa as ações do usuário.
 */
export class WindowView {
  readonly el: HTMLElement;
  readonly contentEl: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly iconEl: HTMLElement;
  private readonly maximizeButton: HTMLButtonElement;

  constructor(
    private readonly state: WindowState,
    private readonly callbacks: WindowViewCallbacks,
  ) {
    const minimize = this.controlButton('minimize', 'Minimizar', WINDOW_GLYPHS.minimize);
    this.maximizeButton = this.controlButton('maximize', 'Maximizar', WINDOW_GLYPHS.maximize);
    const close = this.controlButton('close', 'Fechar', WINDOW_GLYPHS.close);

    this.iconEl = el('span', { class: 'window__icon' });
    this.titleEl = el('h2', { class: 'window__title' });
    const titlebar = el(
      'header',
      { class: 'window__titlebar' },
      this.iconEl,
      this.titleEl,
      el('div', { class: 'window__controls' }, minimize, this.maximizeButton, close),
    );

    this.contentEl = el('div', { class: 'window__content' });
    this.el = el(
      'section',
      { class: 'window', attrs: { role: 'dialog', tabindex: '-1', 'data-app': state.appId } },
      titlebar,
      el('div', { class: 'window__body' }, this.contentEl),
    );

    minimize.addEventListener('click', () => callbacks.onMinimize(state.id));
    this.maximizeButton.addEventListener('click', () => callbacks.onToggleMaximize(state.id));
    close.addEventListener('click', () => callbacks.onClose(state.id));

    this.el.addEventListener('pointerdown', () => callbacks.onFocus(state.id), true);
    titlebar.addEventListener('dblclick', (event) => {
      if ((event.target as HTMLElement).closest('.window__controls')) return;
      if (!isCompactViewport()) callbacks.onToggleMaximize(state.id);
    });
    this.bindDrag(titlebar);
    this.render(false);
  }

  /** Redesenha a janela a partir do estado atual. */
  render(active: boolean): void {
    const { state } = this;
    this.el.style.zIndex = String(state.z);
    this.el.style.left = `${state.x}px`;
    this.el.style.top = `${state.y}px`;
    this.el.style.width = `${state.width}px`;
    this.el.style.height = `${state.height}px`;
    this.el.style.minWidth = `${state.minWidth}px`;
    this.el.style.minHeight = `${state.minHeight}px`;
    this.el.hidden = state.minimized;
    this.el.classList.toggle('is-active', active);
    this.el.classList.toggle('is-maximized', state.maximized);
    this.el.setAttribute('aria-label', state.title);
    if (this.titleEl.textContent !== state.title) this.titleEl.textContent = state.title;
    if (!this.iconEl.firstChild) this.iconEl.append(svgToElement(icon(state.icon, 16)));

    const label = state.maximized ? 'Restaurar' : 'Maximizar';
    this.maximizeButton.setAttribute('aria-label', label);
    this.maximizeButton.title = label;
    // Só recria o glifo quando o estado muda; recriar a cada render
    // removeria o alvo do clique em andamento.
    if (this.maximizeButton.dataset.maximized !== String(state.maximized)) {
      this.maximizeButton.dataset.maximized = String(state.maximized);
      this.maximizeButton.replaceChildren(
        svgToElement(state.maximized ? WINDOW_GLYPHS.restore : WINDOW_GLYPHS.maximize),
      );
    }
  }

  focusElement(): void {
    if (!this.el.contains(document.activeElement)) this.el.focus({ preventScroll: true });
  }

  destroy(): void {
    this.el.remove();
  }

  private controlButton(kind: string, label: string, glyph: string): HTMLButtonElement {
    const button = el('button', {
      class: `win-btn win-btn--${kind}`,
      attrs: { type: 'button', 'aria-label': label, title: label },
    });
    button.append(svgToElement(glyph));
    return button;
  }

  private bindDrag(handle: HTMLElement): void {
    const { state } = this;
    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      if ((event.target as HTMLElement).closest('.window__controls')) return;
      if (state.maximized || isCompactViewport()) return;

      const startX = event.clientX;
      const startY = event.clientY;
      const originX = state.x;
      const originY = state.y;
      handle.setPointerCapture(event.pointerId);
      this.el.classList.add('is-dragging');

      const onMove = (move: PointerEvent) => {
        this.callbacks.onMove(
          state.id,
          originX + move.clientX - startX,
          originY + move.clientY - startY,
        );
      };
      const onEnd = (end: PointerEvent) => {
        handle.removeEventListener('pointermove', onMove);
        handle.removeEventListener('pointerup', onEnd);
        handle.removeEventListener('pointercancel', onEnd);
        if (handle.hasPointerCapture(end.pointerId)) handle.releasePointerCapture(end.pointerId);
        this.el.classList.remove('is-dragging');
      };
      handle.addEventListener('pointermove', onMove);
      handle.addEventListener('pointerup', onEnd);
      handle.addEventListener('pointercancel', onEnd);
    });
  }
}
