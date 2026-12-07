import type { AppDefinition, AppInstance, SystemServices, WindowHandle } from '../types';
import { el } from '../utils/dom';
import { EventBus } from '../utils/EventBus';
import type { WindowManager } from './WindowManager';

const DEFAULT_WINDOW = { width: 520, height: 380 };
const VISITS_APP = 'sistema';
const VISITS_KEY = 'visitados';

/**
 * Registro e ciclo de vida dos aplicativos. Cada aplicativo entrega uma
 * função `mount`; o AppManager abre a janela e cuida de abrir e fechar.
 */
export class AppManager {
  readonly events = new EventBus<{ change: undefined }>();
  private readonly definitions = new Map<string, AppDefinition>();
  /** appId -> ids das janelas abertas. */
  private readonly running = new Map<string, Set<string>>();

  constructor(
    private readonly windows: WindowManager,
    private readonly getServices: () => SystemServices,
  ) {
    windows.events.on('change', ({ type, id }) => {
      if (type !== 'close') return;
      for (const [appId, ids] of this.running) {
        if (ids.delete(id) && ids.size === 0) this.running.delete(appId);
      }
      this.events.emit('change', undefined);
    });
  }

  register(definition: AppDefinition): void {
    if (this.definitions.has(definition.id)) {
      throw new Error(`Aplicativo já registrado: ${definition.id}`);
    }
    if (definition.status === 'available' && !definition.mount && !definition.href) {
      throw new Error(`Aplicativo disponível precisa de "mount": ${definition.id}`);
    }
    this.definitions.set(definition.id, definition);
    this.events.emit('change', undefined);
  }

  get(id: string): AppDefinition | undefined {
    return this.definitions.get(id);
  }

  list(): readonly AppDefinition[] {
    return [...this.definitions.values()];
  }

  isOpen(id: string): boolean {
    return (this.running.get(id)?.size ?? 0) > 0;
  }

  /** Ids dos aplicativos que ela já abriu (guardados no navegador). */
  visited(): string[] {
    const raw = this.getServices().storage.app(VISITS_APP).get<unknown>(VISITS_KEY, []);
    return Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string') : [];
  }

  /** Aplicativos exigidos por `app` que ela ainda não abriu. */
  missingFor(app: AppDefinition): AppDefinition[] {
    const seen = new Set(this.visited());
    return (app.requires ?? [])
      .filter((id) => !seen.has(id))
      .map((id) => this.definitions.get(id))
      .filter((item): item is AppDefinition => item !== undefined);
  }

  isLocked(app: AppDefinition): boolean {
    const seen = new Set(this.visited());
    return (app.requires ?? []).some((id) => !seen.has(id));
  }

  private markVisited(id: string): void {
    const current = this.visited();
    if (current.includes(id)) return;
    this.getServices().storage.app(VISITS_APP).set(VISITS_KEY, [...current, id]);
  }

  private openExternal(app: AppDefinition, services: SystemServices): null {
    const missing = this.missingFor(app);
    const locked = (app.requires ?? []).length > 0 && this.isLocked(app);
    if (locked) {
      const count = Math.max(missing.length, 1);
      services.notifications.notify({
        title: app.title,
        message:
          count === 1
            ? 'Falta só mais um cantinho para conhecer. Depois disso, este lugar se abre.'
            : `Ainda faltam ${count} cantinhos para conhecer. Depois disso, este lugar se abre.`,
        icon: 'lock',
      });
      return null;
    }
    if (app.href) window.open(app.href, '_blank', 'noopener');
    return null;
  }

  /**
   * Abre um aplicativo. Aplicativos planejados avisam que ainda não existem
   * e retornam `null`.
   */
  open(id: string): WindowHandle | null {
    const app = this.definitions.get(id);
    const services = this.getServices();
    if (!app) {
      console.warn(`[AppManager] aplicativo desconhecido: ${id}`);
      return null;
    }

    if (app.href) return this.openExternal(app, services);

    if (app.status === 'planned' || !app.mount) {
      services.notifications.notify({
        title: app.title,
        message: 'Este aplicativo ainda está sendo preparado e chega em uma próxima atualização.',
        icon: app.icon,
      });
      return null;
    }

    if (app.singleInstance) {
      const existing = this.windows.getByApp(id)[0];
      if (existing) {
        this.windows.focus(existing.id, true);
        return this.handleFor(existing.id);
      }
    }

    const size = { ...DEFAULT_WINDOW, ...app.window };
    const mount = app.mount;
    const handle = this.windows.open({
      appId: app.id,
      title: app.title,
      icon: app.icon,
      ...size,
      mount: (content, windowHandle) => {
        let instance: AppInstance | void;
        try {
          instance = mount(content, { appId: app.id, services, window: windowHandle });
        } catch (error) {
          console.error(`[AppManager] erro ao iniciar "${app.id}"`, error);
          content.replaceChildren(
            el('p', {
              class: 'app-error',
              text: 'Não foi possível abrir este aplicativo. Feche a janela e tente de novo.',
            }),
          );
        }
        return () => instance?.destroy?.();
      },
    });

    const ids = this.running.get(app.id) ?? new Set<string>();
    ids.add(handle.id);
    this.running.set(app.id, ids);
    this.markVisited(app.id);
    this.events.emit('change', undefined);
    return handle;
  }

  /** Fecha todas as janelas do aplicativo. */
  close(id: string): void {
    for (const windowId of [...(this.running.get(id) ?? [])]) this.windows.close(windowId);
  }

  private handleFor(id: string): WindowHandle {
    return {
      id,
      setTitle: (title) => this.windows.setTitle(id, title),
      focus: () => this.windows.focus(id, true),
      close: () => this.windows.close(id),
    };
  }
}
