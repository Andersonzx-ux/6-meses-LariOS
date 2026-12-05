import { WindowView } from '../components/Window/WindowView';
import type { WindowHandle, WindowOptions, WindowState } from '../types';
import { EventBus } from '../utils/EventBus';
import type { AudioManager } from './AudioManager';

export type WindowEventType =
  | 'open'
  | 'close'
  | 'focus'
  | 'minimize'
  | 'restore'
  | 'maximize'
  | 'title'
  | 'move';

export interface WindowEvent {
  type: WindowEventType;
  id: string;
}

interface Entry {
  state: WindowState;
  view: WindowView;
  cleanup?: () => void;
}

/** Quanto da barra de título precisa continuar visível ao arrastar. */
const VISIBLE_MARGIN = 80;
const TITLEBAR_HEIGHT = 32;
const CASCADE_STEP = 28;
/** Em telas largas, as janelas nascem à direita dos ícones da área de trabalho. */
const ICON_GUTTER = 232;
const WIDE_SCREEN = 900;

/**
 * Gerencia estado, foco e ordem das janelas. Não sabe nada sobre o conteúdo:
 * cada aplicativo preenche o próprio elemento através de `WindowOptions.mount`.
 */
export class WindowManager {
  readonly events = new EventBus<{ change: WindowEvent }>();
  private readonly entries = new Map<string, Entry>();
  private zCounter = 0;
  private sequence = 0;
  private activeId: string | null = null;

  constructor(
    private readonly layer: HTMLElement,
    private readonly audio?: AudioManager,
  ) {
    window.addEventListener('resize', () => this.keepInside());
  }

  /* ------------------------------ Consulta ------------------------------ */

  /** Janelas na ordem de criação (a mesma da barra de tarefas). */
  list(): readonly WindowState[] {
    return [...this.entries.values()].map((entry) => ({ ...entry.state }));
  }

  get(id: string): WindowState | undefined {
    const entry = this.entries.get(id);
    return entry ? { ...entry.state } : undefined;
  }

  getActiveId(): string | null {
    return this.activeId;
  }

  getByApp(appId: string): readonly WindowState[] {
    return this.list().filter((state) => state.appId === appId);
  }

  /* ------------------------------- Ações -------------------------------- */

  open(options: WindowOptions): WindowHandle {
    const id = `win-${++this.sequence}`;
    const size = this.layerSize();
    const minWidth = Math.min(options.minWidth ?? 280, size.width);
    const minHeight = Math.min(options.minHeight ?? 180, size.height);
    const width = Math.max(minWidth, Math.min(options.width, size.width - 16));
    const height = Math.max(minHeight, Math.min(options.height, size.height - 16));
    const step = this.entries.size % 8;
    const originX = size.width >= WIDE_SCREEN ? ICON_GUTTER : 48;

    const state: WindowState = {
      id,
      appId: options.appId,
      title: options.title,
      icon: options.icon,
      width,
      height,
      minWidth,
      minHeight,
      x: Math.max(0, Math.min(originX + step * CASCADE_STEP, size.width - width - 8)),
      y: Math.max(0, Math.min(32 + step * CASCADE_STEP, size.height - height - 8)),
      z: 0,
      minimized: false,
      maximized: false,
    };

    const view = new WindowView(state, {
      onFocus: (windowId) => this.focus(windowId),
      onMinimize: (windowId) => this.minimize(windowId),
      onToggleMaximize: (windowId) => this.toggleMaximize(windowId),
      onClose: (windowId) => this.close(windowId),
      onMove: (windowId, x, y) => this.move(windowId, x, y),
    });
    const entry: Entry = { state, view };
    this.entries.set(id, entry);
    this.layer.append(view.el);

    const handle: WindowHandle = {
      id,
      setTitle: (title) => this.setTitle(id, title),
      focus: () => this.focus(id, true),
      close: () => this.close(id),
    };

    try {
      entry.cleanup = options.mount(view.contentEl, handle) ?? undefined;
    } catch (error) {
      console.error(`[WindowManager] falha ao montar "${options.appId}"`, error);
      this.entries.delete(id);
      view.destroy();
      throw error;
    }

    this.audio?.play('open');
    this.emit('open', id);
    this.focus(id, true);
    return handle;
  }

  close(id: string): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    try {
      entry.cleanup?.();
    } catch (error) {
      console.error('[WindowManager] erro ao limpar a janela', error);
    }
    entry.view.destroy();
    this.entries.delete(id);
    this.audio?.play('close');
    if (this.activeId === id) this.activeId = this.topmostVisible()?.state.id ?? null;
    this.renderAll();
    this.emit('close', id);
  }

  closeAll(): void {
    for (const id of [...this.entries.keys()]) this.close(id);
  }

  focus(id: string, moveDomFocus = false): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    const wasMinimized = entry.state.minimized;
    entry.state.minimized = false;
    const alreadyActive = this.activeId === id && !wasMinimized;
    if (!alreadyActive || entry.state.z !== this.zCounter) entry.state.z = ++this.zCounter;
    this.activeId = id;
    this.renderAll();
    if (moveDomFocus || wasMinimized) entry.view.focusElement();
    if (!alreadyActive) this.emit(wasMinimized ? 'restore' : 'focus', id);
  }

  minimize(id: string): void {
    const entry = this.entries.get(id);
    if (!entry || entry.state.minimized) return;
    entry.state.minimized = true;
    if (this.activeId === id) this.activeId = this.topmostVisible()?.state.id ?? null;
    this.audio?.play('minimize');
    this.renderAll();
    this.emit('minimize', id);
  }

  minimizeAll(): void {
    for (const id of this.entries.keys()) this.minimize(id);
  }

  toggleMaximize(id: string): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    entry.state.maximized = !entry.state.maximized;
    this.focus(id);
    this.renderAll();
    this.emit('maximize', id);
  }

  /** Comportamento do botão da barra de tarefas. */
  toggleFromTaskbar(id: string): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    if (this.activeId === id && !entry.state.minimized) this.minimize(id);
    else this.focus(id, true);
  }

  move(id: string, x: number, y: number): void {
    const entry = this.entries.get(id);
    if (!entry || entry.state.maximized) return;
    const size = this.layerSize();
    entry.state.x = Math.round(
      Math.min(size.width - VISIBLE_MARGIN, Math.max(VISIBLE_MARGIN - entry.state.width, x)),
    );
    entry.state.y = Math.round(Math.min(size.height - TITLEBAR_HEIGHT, Math.max(0, y)));
    entry.view.render(this.activeId === id);
    this.emit('move', id);
  }

  setTitle(id: string, title: string): void {
    const entry = this.entries.get(id);
    if (!entry) return;
    entry.state.title = title;
    entry.view.render(this.activeId === id);
    this.emit('title', id);
  }

  /* ------------------------------ Internos ------------------------------ */

  private topmostVisible(): Entry | undefined {
    return [...this.entries.values()]
      .filter((entry) => !entry.state.minimized)
      .sort((a, b) => b.state.z - a.state.z)[0];
  }

  private renderAll(): void {
    for (const entry of this.entries.values()) {
      entry.view.render(entry.state.id === this.activeId);
    }
  }

  private emit(type: WindowEventType, id: string): void {
    this.events.emit('change', { type, id });
  }

  private layerSize(): { width: number; height: number } {
    return {
      width: this.layer.clientWidth || window.innerWidth,
      height: this.layer.clientHeight || window.innerHeight,
    };
  }

  /** Mantém as janelas visíveis quando a tela muda de tamanho. */
  private keepInside(): void {
    const size = this.layerSize();
    for (const entry of this.entries.values()) {
      const { state } = entry;
      state.width = Math.max(Math.min(state.minWidth, size.width), Math.min(state.width, size.width));
      state.height = Math.max(Math.min(state.minHeight, size.height), Math.min(state.height, size.height));
      state.x = Math.max(0, Math.min(state.x, size.width - state.width));
      state.y = Math.max(0, Math.min(state.y, size.height - state.height));
    }
    this.renderAll();
  }
}
