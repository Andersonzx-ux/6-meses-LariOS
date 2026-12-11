import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StorageManager } from '../../core/StorageManager';
import { createAlbum } from './Album';
import { COPY, INTRO_LINES, MEMORY, photoUrl, SAVE_MESSAGE, type MemoryContent } from './data';
import { createIntro } from './Intro';
import { ShelfStore, shortDate } from './store';

beforeEach(() => {
  localStorage.clear();
  // jsdom não tem animações: o app respeita "movimento reduzido" e pula os efeitos.
  document.documentElement.dataset.motion = 'reduce';
  document.body.innerHTML = '';
});

const withPhoto: MemoryContent = { ...MEMORY, provisional: false, photo: { src: 'memories/teste.jpg', alt: 'Foto de teste' }, album: undefined };

describe('dados do app', () => {
  it('o conteúdo provisório está identificado e não inventa fatos', () => {
    expect(MEMORY.provisional).toBe(false);
    expect(MEMORY.photo?.src).toBe('memories/lugar.jpg');
    expect(MEMORY.title).toBe('Meu Lugar Favorito');
    expect(MEMORY.subtitle).toBe('O lugar onde eu sempre quero estar.');
    expect(MEMORY.tag).toBe('Nossa lembrança');
    expect(MEMORY.place).toBe('Você');
    expect(MEMORY.date).toBe('Sempre');
  });

  it('a introdução e a mensagem de guardar usam os textos combinados', () => {
    expect(INTRO_LINES.join(' ')).toBe(
      'Existem lugares que são especiais por sua beleza. Outros, pelo que fazem a gente sentir. E existe um que não aparece em mapa nenhum, porque ele é uma pessoa: você.',
    );
    expect(SAVE_MESSAGE).toBe('Que eu continue voltando para você todos os dias.');
    expect(COPY.save).toBe('Guardar mais uma lembrança');
  });

  it('o caminho da foto respeita a base de publicação', () => {
    expect(photoUrl(undefined)).toBeNull();
    const url = photoUrl({ src: '/memories/a.jpg', alt: '' });
    expect(url).toMatch(/memories\/a\.jpg$/);
    expect(url).not.toContain('//memories');
  });
});

describe('estante de lembranças', () => {
  it('guarda, soma e persiste entre aberturas', () => {
    const storage = new StorageManager();
    expect(new ShelfStore(storage.app('x')).list()).toEqual([]);
    new ShelfStore(storage.app('x')).add(new Date('2026-03-05T12:00:00'));
    new ShelfStore(storage.app('x')).add();
    const again = new ShelfStore(new StorageManager().app('x'));
    expect(again.list()).toHaveLength(2);
  });

  it('ignora dados corrompidos e limita o tamanho', () => {
    const storage = new StorageManager();
    storage.app('x').set('guardadas', [{ savedAt: 1 }, 'lixo', { savedAt: '2026-01-01T00:00:00Z' }]);
    expect(new ShelfStore(storage.app('x')).list()).toHaveLength(1);
    storage.app('x').set('guardadas', 'quebrado');
    expect(new ShelfStore(storage.app('x')).list()).toEqual([]);
    const store = new ShelfStore(storage.app('y'));
    for (let i = 0; i < 120; i++) store.add();
    expect(store.list()).toHaveLength(99);
  });

  it('formata a data curta', () => {
    expect(shortDate('2026-03-05T12:00:00')).toBe('05/03');
    expect(shortDate('lixo')).toBe('--/--');
  });
});

describe('álbum', () => {
  const make = (content: MemoryContent = MEMORY) => {
    const storage = new ShelfStore(new StorageManager().app('mlf'));
    const album = createAlbum({ content, saved: storage.list(), onSave: () => storage.add() });
    document.body.append(album.element);
    return { album, storage };
  };

  it('sem foto, mostra um estado vazio bonito e nada para ampliar', () => {
    const { album } = make({ ...MEMORY, photo: undefined, album: undefined });
    expect(album.element.querySelector('.mlf-empty')).not.toBeNull();
    expect(album.element.querySelector('.mlf-empty__title')?.textContent).toBe(COPY.emptyTitle);
    expect(album.element.querySelector('dialog')?.hasAttribute('open')).toBe(false);
    expect(album.element.querySelector('button.mlf-photo')).toBeNull();
    expect(album.element.querySelector('.mlf-photo')?.tagName).toBe('DIV');
  });

  it('mostra título, etiqueta, local, data, descrição e mensagem', () => {
    const { album } = make();
    const text = album.element.textContent ?? '';
    for (const part of [MEMORY.tag, MEMORY.title, MEMORY.subtitle, MEMORY.place, MEMORY.date, MEMORY.description, MEMORY.message]) expect(text).toContain(part);
    expect(album.element.querySelectorAll('.mlf-corner')).toHaveLength(4);
  });

  it('o selo de provisório some quando o conteúdo é de verdade', () => {
    expect(make({ ...MEMORY, provisional: true }).album.element.querySelector('.mlf-provisional')).not.toBeNull();
    document.body.innerHTML = '';
    expect(make(withPhoto).album.element.querySelector('.mlf-provisional')).toBeNull();
  });

  it('com foto, exibe a imagem e permite ampliar', () => {
    const { album } = make(withPhoto);
    const img = album.element.querySelector<HTMLImageElement>('.mlf-photo__img');
    expect(img?.getAttribute('src')).toMatch(/memories\/teste\.jpg$/);
    expect(img?.alt).toBe('Foto de teste');
    const zoom = album.element.querySelector<HTMLButtonElement>('button.mlf-photo');
    expect(zoom?.getAttribute('aria-label')).toBe(COPY.zoom);
    const dialog = album.element.querySelector('dialog')!;
    expect(dialog).not.toBeNull();
    zoom!.click();
    expect(dialog.hasAttribute('open')).toBe(true);
  });

  it('se o arquivo da foto não existir, volta ao estado vazio', () => {
    const { album } = make(withPhoto);
    album.element.querySelector('.mlf-photo__img')!.dispatchEvent(new Event('error'));
    expect(album.element.querySelector('.mlf-empty')).not.toBeNull();
    expect(album.element.querySelector<HTMLButtonElement>('.mlf-photo.is-empty')?.disabled).toBe(true);
  });

  it('"Guardar mais uma lembrança" grava, atualiza a estante e mostra a mensagem', async () => {
    const { album, storage } = make();
    const button = album.element.querySelector<HTMLButtonElement>('.mlf-save')!;
    const bubble = album.element.querySelector<HTMLElement>('.mlf-bubble')!;
    expect(bubble.hidden).toBe(true);
    expect(album.element.querySelector('.mlf-shelf__count')?.textContent).toBe(COPY.shelfEmpty);

    button.click();
    await vi.waitFor(() => expect(bubble.hidden).toBe(false));
    expect(bubble.textContent).toBe(SAVE_MESSAGE);
    expect(storage.list()).toHaveLength(1);
    expect(album.element.querySelector('.mlf-shelf__count')?.textContent).toBe('1 lembrança guardada');
    expect(album.element.querySelectorAll('.mlf-slot.is-filled')).toHaveLength(1);
    expect(button.disabled).toBe(false);

    button.click();
    await vi.waitFor(() => expect(storage.list()).toHaveLength(2));
    expect(album.element.querySelector('.mlf-shelf__count')?.textContent).toBe('2 lembranças guardadas');
  });

  it('cada lembrança guardada mostra uma foto diferente do álbum, na ordem', () => {
    expect(MEMORY.album).toHaveLength(8);
    expect(new Set(MEMORY.album!.map((p) => p.src)).size).toBe(8);
    const storage = new ShelfStore(new StorageManager().app('mlf-fotos'));
    for (let i = 0; i < 8; i++) storage.add();
    const album = createAlbum({ saved: storage.list(), onSave: () => storage.add() });
    document.body.append(album.element);
    const srcs = [...album.element.querySelectorAll<HTMLImageElement>('.mlf-slot__img')].map((img) => img.getAttribute('src') ?? '');
    expect(srcs).toHaveLength(8);
    srcs.forEach((src, i) => expect(src).toMatch(new RegExp(MEMORY.album![i]!.src.replace(/[.]/g, '\\.') + '$')));
  });
  it('tocar numa foto da estante abre essa foto ampliada', () => {
    const storage = new ShelfStore(new StorageManager().app('mlf-zoom'));
    for (let i = 0; i < 3; i++) storage.add();
    const album = createAlbum({ saved: storage.list(), onSave: () => storage.add() });
    document.body.append(album.element);
    const dialog = album.element.querySelector<HTMLDialogElement>('dialog')!;
    const buttons = album.element.querySelectorAll<HTMLButtonElement>('.mlf-slot__open');
    expect(buttons).toHaveLength(3);
    buttons[2]!.click();
    expect(dialog.hasAttribute('open')).toBe(true);
    const big = dialog.querySelector<HTMLImageElement>('.mlf-lightbox__img')!;
    expect(big.getAttribute('src')).toMatch(/lembranca-02\.jpg$/);
    expect(big.alt).toBe(MEMORY.album![2]!.alt);
  });
  it('a foto em destaque é a próxima a ser guardada e muda ao guardar', async () => {
    const storage = new ShelfStore(new StorageManager().app('mlf-destaque'));
    const album = createAlbum({ saved: storage.list(), onSave: () => storage.add() });
    document.body.append(album.element);
    const main = () => album.element.querySelector<HTMLImageElement>('.mlf-photo__img')!;
    expect(main().getAttribute('src')).toMatch(/memories\/lugar\.jpg$/);
    album.element.querySelector<HTMLButtonElement>('.mlf-save')!.click();
    await vi.waitFor(() => expect(main().getAttribute('src')).toMatch(/lembranca-01\.jpg$/));
    expect(main().alt).toBe(MEMORY.album![1]!.alt);
    expect(album.element.querySelector('.mlf-slot__img')?.getAttribute('src')).toMatch(/memories\/lugar\.jpg$/);
    album.element.querySelector<HTMLButtonElement>('button.mlf-photo')!.click();
    expect(album.element.querySelector('.mlf-lightbox__img')?.getAttribute('src')).toMatch(/lembranca-01\.jpg$/);
  });

  it('ao reabrir, o destaque continua de onde parou', () => {
    const storage = new ShelfStore(new StorageManager().app('mlf-retoma'));
    for (let i = 0; i < 3; i++) storage.add();
    const album = createAlbum({ saved: storage.list(), onSave: () => storage.add() });
    document.body.append(album.element);
    expect(album.element.querySelector('.mlf-photo__img')?.getAttribute('src')).toMatch(/lembranca-03\.jpg$/);
  });
  it('reabrir o álbum mostra as lembranças já guardadas', () => {
    const storage = new ShelfStore(new StorageManager().app('mlf'));
    storage.add();
    storage.add();
    storage.add();
    const album = createAlbum({ saved: storage.list(), onSave: () => storage.add() });
    expect(album.element.querySelectorAll('.mlf-slot.is-filled')).toHaveLength(3);
    expect(album.element.querySelectorAll('.mlf-slot')).toHaveLength(8);
  });
});

describe('introdução', () => {
  it('termina ao clicar (e só uma vez)', () => {
    const done = vi.fn();
    const intro = createIntro(INTRO_LINES, false, done);
    document.body.append(intro.element);
    expect(intro.element.querySelectorAll('.mlf-intro__line')).toHaveLength(3);
    intro.element.querySelector<HTMLButtonElement>('.mlf-intro__open')!.click();
    intro.element.click();
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('com movimento reduzido não avança sozinha', () => {
    vi.useFakeTimers();
    const done = vi.fn();
    createIntro(INTRO_LINES, false, done);
    vi.advanceTimersByTime(60_000);
    expect(done).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('com animações ligadas, avança sozinha depois de alguns segundos', () => {
    document.documentElement.dataset.motion = 'full';
    vi.useFakeTimers();
    const done = vi.fn();
    createIntro(INTRO_LINES, false, done);
    vi.advanceTimersByTime(8000);
    expect(done).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
});
