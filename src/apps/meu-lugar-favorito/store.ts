import type { AppStorage } from '../../core/StorageManager';

export interface SavedMemory {
  /** Momento (ISO) em que a lembrança foi guardada. */
  savedAt: string;
}

const KEY = 'guardadas';
/** Limite para não crescer sem fim no LocalStorage. */
const LIMIT = 99;

/** Lembranças que a pessoa guardou no álbum, salvas no navegador. */
export class ShelfStore {
  constructor(private readonly storage: AppStorage) {}

  list(): SavedMemory[] {
    const raw = this.storage.get<unknown>(KEY, []);
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((item): item is SavedMemory => typeof item === 'object' && item !== null && typeof (item as SavedMemory).savedAt === 'string')
      .slice(-LIMIT);
  }

  add(date: Date = new Date()): SavedMemory[] {
    const next = [...this.list(), { savedAt: date.toISOString() }].slice(-LIMIT);
    this.storage.set(KEY, next);
    return next;
  }
}

/** "dd/mm" no fuso do navegador, para as etiquetas do álbum. */
export function shortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '--/--';
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`;
}
