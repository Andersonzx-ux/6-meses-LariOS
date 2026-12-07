import type { AppStorage } from '../../core/StorageManager';
import { placeStar, type Pos } from './constellation';
import { CATEGORIES, LIMITS, SEED_DREAMS, SURPRISES, type Dream, type DreamCategory, type DreamIcon, type Realized } from './data';
import { ICON_NAMES } from './icons';

export type DreamStatus = 'dream' | 'waiting' | 'done';

/** Um sonho já com o estado salvo aplicado. */
export interface ResolvedDream extends Dream {
  status: DreamStatus;
  /** Preenchido quando `status` é "done". */
  realized?: Realized;
  /** Foi cadastrado pela Lari no app (e não vem de data.ts). */
  custom: boolean;
}

interface SavedState {
  status: DreamStatus;
  date?: string;
  memory?: string;
  photo?: string;
}

export interface NewDreamInput {
  name: string;
  category: DreamCategory;
  description?: string;
  message?: string;
  icon: DreamIcon;
}

export interface CompleteInput {
  date?: string;
  memory?: string;
  photo?: string;
}

const STATES_KEY = 'estados';
const CUSTOM_KEY = 'meus';
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const STATUSES: readonly DreamStatus[] = ['dream', 'waiting', 'done'];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const clamp = (value: unknown, fallback: number): number => (typeof value === 'number' && Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : fallback);

/** Dia válido no formato AAAA-MM-DD, ou undefined. */
export function cleanDate(value: unknown): string | undefined {
  if (typeof value !== 'string' || !DATE_RE.test(value)) return undefined;
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day, 12);
  // Datas impossíveis (30 de fevereiro) viram outro dia no Date; aqui são descartadas.
  const same = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return same ? value : undefined;
}

/** "2026-06-12" vira "12/06/2026". */
export function formatDate(iso: string | undefined): string {
  const clean = cleanDate(iso);
  if (!clean) return '';
  const [year, month, day] = clean.split('-');
  return `${day}/${month}/${year}`;
}

function sanitizeCustom(raw: unknown): Dream[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>(SEED_DREAMS.map((dream) => dream.id));
  const result: Dream[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const id = text(item.id, 40);
    const name = text(item.name, LIMITS.name);
    const category = CATEGORIES.find((entry) => entry.id === item.category)?.id;
    if (!id || !name || !category || seen.has(id)) continue;
    seen.add(id);
    const icon = ICON_NAMES.find((entry) => entry === item.icon) ?? 'star';
    const message = text(item.message, LIMITS.message);
    const createdAt = typeof item.createdAt === 'string' ? item.createdAt : undefined;
    result.push({
      id,
      name,
      category,
      description: text(item.description, LIMITS.description),
      ...(message ? { message } : {}),
      icon,
      x: clamp(item.x, 50),
      y: clamp(item.y, 50),
      ...(createdAt ? { createdAt } : {}),
    });
  }
  return result.slice(0, LIMITS.custom);
}

function sanitizeStates(raw: unknown): Record<string, SavedState> {
  if (!isRecord(raw)) return {};
  const result: Record<string, SavedState> = {};
  for (const [id, value] of Object.entries(raw)) {
    if (!isRecord(value)) continue;
    const status = STATUSES.find((entry) => entry === value.status);
    if (!status) continue;
    const date = cleanDate(value.date);
    const memory = text(value.memory, LIMITS.memory);
    const photo = typeof value.photo === 'string' && value.photo.length < 400_000 ? value.photo : undefined;
    result[id] = { status, ...(date ? { date } : {}), ...(memory ? { memory } : {}), ...(photo ? { photo } : {}) };
  }
  return result;
}

/**
 * Os sonhos (de data.ts e os cadastrados) e o que a Lari já fez com cada um.
 * Tudo é salvo no navegador pela estrutura de armazenamento do LariOS.
 */
export class DreamStore {
  private custom: Dream[];
  private states: Record<string, SavedState>;

  constructor(
    private readonly storage: AppStorage,
    private readonly seeds: readonly Dream[] = SEED_DREAMS,
  ) {
    this.custom = sanitizeCustom(storage.get<unknown>(CUSTOM_KEY, []));
    this.states = sanitizeStates(storage.get<unknown>(STATES_KEY, {}));
  }

  /** Todos os sonhos, na ordem: os de data.ts e depois os cadastrados. */
  all(): ResolvedDream[] {
    return [...this.seeds.map((dream) => this.resolve(dream, false)), ...this.custom.map((dream) => this.resolve(dream, true))];
  }

  get(id: string): ResolvedDream | undefined {
    return this.all().find((dream) => dream.id === id);
  }

  doneCount(): number {
    return this.all().filter((dream) => dream.status === 'done').length;
  }

  /** Há espaço para mais sonhos cadastrados? */
  canAdd(): boolean {
    return this.custom.length < LIMITS.custom;
  }

  /** "Esse sonho ainda nos espera": liga ou desliga. Sonhos já vividos não mudam. */
  setWaiting(id: string, waiting: boolean): ResolvedDream | undefined {
    const dream = this.get(id);
    if (!dream || dream.status === 'done') return dream;
    this.states[id] = { ...this.states[id], status: waiting ? 'waiting' : 'dream' };
    this.saveStates();
    return this.get(id);
  }

  /** Marca como realizado, com data, recordação e foto opcionais. Também serve para editar a lembrança. */
  complete(id: string, input: CompleteInput): ResolvedDream | undefined {
    if (!this.get(id)) return undefined;
    const date = cleanDate(input.date);
    const memory = text(input.memory, LIMITS.memory);
    const photo = input.photo || undefined;
    this.states[id] = { status: 'done', ...(date ? { date } : {}), ...(memory ? { memory } : {}), ...(photo ? { photo } : {}) };
    this.saveStates();
    return this.get(id);
  }

  /** Volta a ser um sonho. A recordação escrita fica guardada para o caso de ser marcado de novo. */
  undoDone(id: string): ResolvedDream | undefined {
    const current = this.states[id];
    const dream = this.get(id);
    if (!dream || dream.status !== 'done') return dream;
    this.states[id] = { ...current, ...this.snapshot(dream), status: 'dream' };
    this.saveStates();
    return this.get(id);
  }

  /** Cadastra um sonho novo e acende uma estrela num lugar livre do céu. */
  add(input: NewDreamInput, now: Date = new Date()): ResolvedDream | null {
    const name = text(input.name, LIMITS.name);
    if (!name || !this.canAdd()) return null;
    const taken: Pos[] = [...this.seeds, ...this.custom, SURPRISES.star, ...SURPRISES.constellation.points];
    const position = placeStar(taken);
    const message = text(input.message, LIMITS.message);
    const used = new Set([...this.seeds, ...this.custom].map((dream) => dream.id));
    let id = `u-${now.getTime().toString(36)}`;
    for (let n = 2; used.has(id); n++) id = `u-${now.getTime().toString(36)}-${n}`;
    const dream: Dream = {
      id,
      name,
      category: input.category,
      description: text(input.description, LIMITS.description),
      ...(message ? { message } : {}),
      icon: input.icon,
      x: position.x,
      y: position.y,
      createdAt: now.toISOString(),
    };
    this.custom = [...this.custom, dream];
    this.storage.set(CUSTOM_KEY, this.custom);
    return this.get(id) ?? null;
  }

  /** Data, recordação e foto guardadas para o sonho, mesmo que ele tenha voltado a ser só sonho. */
  recollection(id: string): Realized {
    const seed = [...this.seeds, ...this.custom].find((dream) => dream.id === id)?.realized;
    const saved = this.states[id];
    const date = saved?.date ?? seed?.date;
    const memory = saved?.memory ?? seed?.memory;
    const photo = saved?.photo ?? seed?.photo;
    return { ...(date ? { date } : {}), ...(memory ? { memory } : {}), ...(photo ? { photo } : {}) };
  }

  private snapshot(dream: ResolvedDream): SavedState {
    const { realized } = dream;
    return {
      status: 'dream',
      ...(realized?.date ? { date: realized.date } : {}),
      ...(realized?.memory ? { memory: realized.memory } : {}),
      ...(realized?.photo ? { photo: realized.photo } : {}),
    };
  }

  private resolve(dream: Dream, custom: boolean): ResolvedDream {
    const saved = this.states[dream.id];
    const status: DreamStatus = saved?.status ?? (dream.realized ? 'done' : 'dream');
    const { realized: seedRealized, ...rest } = dream;
    if (status !== 'done') return { ...rest, status, custom };
    const date = saved?.date ?? seedRealized?.date;
    const memory = saved?.memory ?? seedRealized?.memory;
    const photo = saved?.photo ?? seedRealized?.photo;
    return { ...rest, status, custom, realized: { ...(date ? { date } : {}), ...(memory ? { memory } : {}), ...(photo ? { photo } : {}) } };
  }

  private saveStates(): void {
    this.storage.set(STATES_KEY, this.states);
  }
}
