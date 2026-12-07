import type { AppStorage } from '../../core/StorageManager';

const KEY = 'descobertos';

/** Quais segredos (e escondidinhos) já foram encontrados, salvo no navegador. */
export class DiscoveryStore {
  private readonly known: ReadonlySet<string>;
  private readonly found: Set<string>;

  constructor(
    private readonly storage: AppStorage,
    ids: readonly string[],
  ) {
    this.known = new Set(ids);
    const raw = storage.get<unknown>(KEY, []);
    this.found = new Set(Array.isArray(raw) ? raw.filter((id): id is string => typeof id === 'string' && this.known.has(id)) : []);
  }

  isFound(id: string): boolean {
    return this.found.has(id);
  }

  /** Quantos dos `ids` já foram encontrados. */
  countOf(ids: readonly string[]): number {
    return ids.filter((id) => this.found.has(id)).length;
  }

  /** Marca como encontrado. Devolve true se era a primeira vez. */
  mark(id: string): boolean {
    if (!this.known.has(id) || this.found.has(id)) return false;
    this.found.add(id);
    this.storage.set(KEY, [...this.found]);
    return true;
  }
}
