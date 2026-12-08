import { addMonths, parseDate } from './dates';
import { CHAPTERS, MOMENTS, RELATIONSHIP_START, type Chapter, type Entry, type Moment } from './data';

/** Uma página do álbum: a capa, um registro (capítulo ou momento) ou o final. */
export type PageRef = { type: 'cover' } | { type: 'entry'; id: string } | { type: 'continues' };

export interface Album {
  chapters: readonly Chapter[];
  moments: readonly Moment[];
  start: string;
}

export function createAlbum(chapters: readonly Chapter[] = CHAPTERS, moments: readonly Moment[] = MOMENTS, start: string = RELATIONSHIP_START): Album {
  return { chapters: [...chapters].sort((a, b) => a.chapter - b.chapter), moments, start };
}

/** Data de um registro: a que foi escrita em data.ts ou, nos capítulos, a calculada a partir do início do namoro. */
export function entryDate(entry: Entry, start: string): string | undefined {
  if (entry.date && parseDate(entry.date)) return entry.date;
  if (entry.kind === 'chapter') return addMonths(start, entry.monthsAfter);
  return undefined;
}

export function findEntry(album: Album, id: string): Entry | undefined {
  return album.chapters.find((entry) => entry.id === id) ?? album.moments.find((entry) => entry.id === id);
}

/** A ordem de folhear: capa, capítulos em ordem e a página final. */
export function sequence(album: Album): PageRef[] {
  return [{ type: 'cover' }, ...album.chapters.map((chapter): PageRef => ({ type: 'entry', id: chapter.id })), { type: 'continues' }];
}

export function samePage(a: PageRef, b: PageRef): boolean {
  return a.type === b.type && (a.type !== 'entry' || (b.type === 'entry' && a.id === b.id));
}

export function indexInSequence(album: Album, page: PageRef): number {
  return sequence(album).findIndex((item) => samePage(item, page));
}

/** Tem algo para mostrar? Só esses registros entram na "lembrança aleatória". */
export function hasContent(entry: Entry): boolean {
  return entry.message.length > 0 || Boolean(entry.description?.trim()) || Boolean(entry.personal?.trim()) || (entry.photos?.length ?? 0) > 0;
}

/** Registros que a lembrança aleatória pode sortear. */
export function memoryPool(album: Album): Entry[] {
  return [...album.chapters, ...album.moments].filter(hasContent);
}
