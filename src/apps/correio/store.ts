import type { AppStorage } from '../../core/StorageManager';

const READ_KEY = 'lidas';
const FAVORITE_KEY = 'favoritas';

/** Lê uma lista de ids do armazenamento, ignorando lixo e cartas que não existem mais. */
function loadIds(storage: AppStorage, key: string, known: ReadonlySet<string>): Set<string> {
  const raw = storage.get<unknown>(key, []);
  if (!Array.isArray(raw)) return new Set();
  return new Set(raw.filter((id): id is string => typeof id === 'string' && known.has(id)));
}

/** Quais cartas já foram lidas e quais estão guardadas no coração (salvo no navegador). */
export class MailboxStore {
  private readonly known: ReadonlySet<string>;
  private readonly read: Set<string>;
  private readonly favorites: Set<string>;

  constructor(
    private readonly storage: AppStorage,
    ids: readonly string[],
  ) {
    this.known = new Set(ids);
    this.read = loadIds(storage, READ_KEY, this.known);
    this.favorites = loadIds(storage, FAVORITE_KEY, this.known);
  }

  isRead(id: string): boolean {
    return this.read.has(id);
  }

  isFavorite(id: string): boolean {
    return this.favorites.has(id);
  }

  readCount(): number {
    return this.read.size;
  }

  favoriteCount(): number {
    return this.favorites.size;
  }

  /** Marca como lida. Devolve true se era a primeira vez. */
  markRead(id: string): boolean {
    if (!this.known.has(id) || this.read.has(id)) return false;
    this.read.add(id);
    this.storage.set(READ_KEY, [...this.read]);
    return true;
  }

  /** Alterna o coração e devolve o novo estado. */
  toggleFavorite(id: string): boolean {
    if (!this.known.has(id)) return false;
    const now = !this.favorites.has(id);
    if (now) this.favorites.add(id);
    else this.favorites.delete(id);
    this.storage.set(FAVORITE_KEY, [...this.favorites]);
    return now;
  }
}
