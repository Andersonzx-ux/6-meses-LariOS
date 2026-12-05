import type { MotionPreference, Settings, WallpaperId } from '../types';
import { EventBus } from '../utils/EventBus';

export const WALLPAPER_IDS: readonly WallpaperId[] = ['xadrez', 'listras', 'bolinhas', 'noite'];
const MOTION_VALUES: readonly MotionPreference[] = ['system', 'reduce', 'full'];

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  schemaVersion: 1,
  wallpaper: 'xadrez',
  volume: 0.5,
  muted: false,
  motion: 'system',
  firstRunAt: null,
};

const NAMESPACE = 'larios';
const SETTINGS_KEY = `${NAMESPACE}:settings`;

/** Valida dados lidos do disco. Valores inválidos voltam ao padrão. */
export function sanitizeSettings(raw: unknown): Settings {
  const source = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
  const volume = typeof source.volume === 'number' && Number.isFinite(source.volume)
    ? Math.min(1, Math.max(0, source.volume))
    : DEFAULT_SETTINGS.volume;
  return {
    schemaVersion: 1,
    wallpaper: WALLPAPER_IDS.includes(source.wallpaper as WallpaperId)
      ? (source.wallpaper as WallpaperId)
      : DEFAULT_SETTINGS.wallpaper,
    volume,
    muted: typeof source.muted === 'boolean' ? source.muted : DEFAULT_SETTINGS.muted,
    motion: MOTION_VALUES.includes(source.motion as MotionPreference)
      ? (source.motion as MotionPreference)
      : DEFAULT_SETTINGS.motion,
    firstRunAt: typeof source.firstRunAt === 'string' ? source.firstRunAt : null,
  };
}

/** Armazenamento isolado por aplicativo, para progresso e descobertas futuras. */
export interface AppStorage {
  get<T>(key: string, fallback: T): T;
  set<T>(key: string, value: T): void;
  remove(key: string): void;
}

function resolveBackend(): Storage | null {
  try {
    const storage = window.localStorage;
    const probe = `${NAMESPACE}:probe`;
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

/**
 * Único ponto de acesso ao LocalStorage. Se o navegador bloquear o
 * armazenamento (modo privado, por exemplo), continua funcionando em memória.
 */
export class StorageManager {
  readonly events = new EventBus<{ settings: Settings }>();
  private readonly backend: Storage | null;
  private readonly memory = new Map<string, string>();
  private settings: Settings;

  constructor(backend: Storage | null | undefined = undefined) {
    this.backend = backend === undefined ? resolveBackend() : backend;
    this.settings = sanitizeSettings(this.parse(this.read(SETTINGS_KEY)));
    if (!this.settings.firstRunAt) {
      this.settings = { ...this.settings, firstRunAt: new Date().toISOString() };
      this.persistSettings();
    }
  }

  /** Falso quando os dados só existem em memória. */
  get isPersistent(): boolean {
    return this.backend !== null;
  }

  getSettings(): Settings {
    return { ...this.settings };
  }

  updateSettings(patch: Partial<Omit<Settings, 'schemaVersion' | 'firstRunAt'>>): Settings {
    this.settings = sanitizeSettings({ ...this.settings, ...patch });
    this.persistSettings();
    this.events.emit('settings', this.getSettings());
    return this.getSettings();
  }

  resetSettings(): Settings {
    const firstRunAt = this.settings.firstRunAt;
    this.settings = { ...DEFAULT_SETTINGS, firstRunAt };
    this.persistSettings();
    this.events.emit('settings', this.getSettings());
    return this.getSettings();
  }

  /** Área de dados de um aplicativo (chaves `larios:app:<id>:<chave>`). */
  app(appId: string): AppStorage {
    const prefix = `${NAMESPACE}:app:${appId}:`;
    return {
      get: <T>(key: string, fallback: T): T => {
        const parsed = this.parse(this.read(prefix + key));
        return parsed === undefined ? fallback : (parsed as T);
      },
      set: <T>(key: string, value: T) => this.write(prefix + key, JSON.stringify(value)),
      remove: (key: string) => this.remove(prefix + key),
    };
  }

  private persistSettings(): void {
    this.write(SETTINGS_KEY, JSON.stringify(this.settings));
  }

  private read(key: string): string | null {
    if (this.backend) {
      try {
        return this.backend.getItem(key);
      } catch {
        /* usa a memória */
      }
    }
    return this.memory.get(key) ?? null;
  }

  private write(key: string, value: string): void {
    if (this.backend) {
      try {
        this.backend.setItem(key, value);
        return;
      } catch {
        /* cota cheia ou bloqueio: usa a memória */
      }
    }
    this.memory.set(key, value);
  }

  private remove(key: string): void {
    this.memory.delete(key);
    try {
      this.backend?.removeItem(key);
    } catch {
      /* ignorado */
    }
  }

  private parse(text: string | null): unknown {
    if (text === null) return undefined;
    try {
      return JSON.parse(text);
    } catch {
      return undefined;
    }
  }
}
