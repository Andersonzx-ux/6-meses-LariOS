import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StorageManager } from '../../core/StorageManager';
import type { AppContext } from '../../types';
import { PALETTE } from '../../utils/pixel';
import { coverGrid, COVER_SIZE, PENCIL, polaroidGrid, POLAROID_SIZE, sheetGrid, SHEET_SIZE } from './art';
import { CHAPTERS, COPY, MOMENTS, PROVISIONAL, RELATIONSHIP_START, type Chapter, type Moment } from './data';
import { addMonths, formatLong, formatShort, parseDate } from './dates';
import { createCover } from './Cover';
import { createIntro } from './Intro';
import { createAlbum, entryDate, hasContent, memoryPool, samePage, sequence } from './model';
import { createEntryPage } from './Page';
import { createPhotoBlock, photoPlaceholder } from './Photos';
import { buildUsApp } from './UsApp';

beforeEach(() => {
  document.body.innerHTML = '';
  localStorage.clear();
  // jsdom não tem animações: o app respeita "movimento reduzido" e pula os efeitos.
  document.documentElement.dataset.motion = 'reduce';
});

const moment = (patch: Partial<Moment> = {}): Moment => ({
  kind: 'moment',
  id: 'passeio-1',
  category: 'passeios',
  title: 'Um passeio de teste',
  message: ['Uma mensagem de teste.'],
  ...patch,
});

describe('datas', () => {
  it('soma meses mantendo o dia, e usa o último dia quando ele não existe', () => {
    expect(addMonths('2026-06-12', 1)).toBe('2026-07-12');
    expect(addMonths('2026-06-12', 6)).toBe('2026-12-12');
    expect(addMonths('2026-08-12', 5)).toBe('2027-01-12');
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('lixo', 1)).toBeUndefined();
  });

  it('formata e valida', () => {
    expect(formatLong('2026-12-12')).toBe('12 de dezembro de 2026');
    expect(formatLong('2026-03-05')).toBe('5 de março de 2026');
    expect(formatShort('2026-06-12')).toBe('12/06/2026');
    expect(formatLong('2026-02-30')).toBe('');
    expect(parseDate('2026-02-30')).toBeNull();
    expect(parseDate(undefined)).toBeNull();
  });
});

describe('dados do álbum', () => {
  it('tem os sete capítulos combinados, em ordem', () => {
    expect(CHAPTERS.map((chapter) => [chapter.chapter, chapter.title])).toEqual([
      [1, 'Onde tudo começou'],
      [2, 'Nosso primeiro mês'],
      [3, 'Dois meses de nós'],
      [4, 'Três meses de nós'],
      [5, 'Quatro meses de nós'],
      [6, 'Cinco meses de nós'],
      [7, 'Seis meses de nós'],
    ]);
    expect(CHAPTERS.map((chapter) => chapter.monthsAfter)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(CHAPTERS.filter((chapter) => chapter.highlight).map((chapter) => chapter.chapter)).toEqual([7]);
    expect(new Set(CHAPTERS.map((chapter) => chapter.id)).size).toBe(7);
  });

  it('usa as mensagens-base combinadas', () => {
    expect(CHAPTERS[0]!.message[0]).toBe('Todas as histórias têm um começo.');
    expect(CHAPTERS[1]!.message[0]).toBe('Um mês de nós.');
    expect(CHAPTERS[3]!.message[0]).toBe('Três meses.');
    expect(CHAPTERS[6]!.message[0]).toBe('Seis meses de nós.');
    expect(CHAPTERS[6]!.message).toContain('Feliz seis meses para nós, meu amor.');
    expect(CHAPTERS[6]!.message.at(-1)).toBe('Que nossa história continue encontrando novos motivos para ser lembrada.');
  });

  it('o álbum é o definitivo: uma foto por capítulo, na ordem, sem selo de provisório', () => {
    expect(CHAPTERS.map((chapter) => chapter.photos?.map((photo) => photo.src))).toEqual([1, 2, 3, 4, 5, 6, 7].map((n) => [`us/cap-${n}.jpg`]));
    expect(CHAPTERS.every((chapter) => chapter.photos!.every((photo) => photo.alt.length > 10))).toBe(true);
    expect(MOMENTS).toHaveLength(0);
    expect(PROVISIONAL).toBe(false);
    expect(CHAPTERS.every((chapter) => chapter.slots.length >= 3)).toBe(true);
  });

  it('a data de início é a informada e os textos combinados estão certos', () => {
    expect(RELATIONSHIP_START).toBe('2026-06-12');
    expect(COPY.subtitle).toBe('A nossa história.');
    expect(COPY.introLines[0]).toBe('Oi, meu amor.');
    expect(COPY.introLines.at(-1)).toBe('Pode entrar. Esse pedacinho do mundo é nosso.');
    expect(COPY.coverSubtitle).toBe('Nossa história.');
    expect(COPY.coverTagline).toBe('Seis meses de nós.');
    expect(COPY.random).toBe('Me surpreenda com uma lembrança.');
    expect(COPY.randomBanner).toBe('Olha só o que nossa história resolveu lembrar hoje.');
    expect(COPY.continuesTitle).toBe('A história continua...');
    expect(COPY.continuesLines[0]).toBe('Este álbum não está completo.');
    expect(COPY.chapterOf(3, 7)).toBe('Capítulo 3 de 7');
  });
});

describe('modelo', () => {
  const album = createAlbum();

  it('as datas dos capítulos vêm do início do namoro, sem serem gravadas', () => {
    expect(album.chapters.map((chapter) => entryDate(chapter, album.start))).toEqual(['2026-06-12', '2026-07-12', '2026-08-12', '2026-09-12', '2026-10-12', '2026-11-12', '2026-12-12']);
  });

  it('uma data escrita à mão vale mais que a calculada; momento sem data fica sem data', () => {
    const custom: Chapter = { ...CHAPTERS[1]!, date: '2026-07-14' };
    expect(entryDate(custom, '2026-06-12')).toBe('2026-07-14');
    expect(entryDate({ ...custom, date: '2026-02-30' }, '2026-06-12')).toBe('2026-07-12');
    expect(entryDate(moment(), '2026-06-12')).toBeUndefined();
    expect(entryDate(moment({ date: '2026-07-04' }), '2026-06-12')).toBe('2026-07-04');
  });

  it('a ordem de folhear é capa, sete capítulos e o final, mesmo com capítulos fora de ordem', () => {
    const shuffled = createAlbum([...CHAPTERS].reverse());
    const pages = sequence(shuffled);
    expect(pages).toHaveLength(9);
    expect(pages[0]).toEqual({ type: 'cover' });
    expect(pages[1]).toEqual({ type: 'entry', id: 'cap-1' });
    expect(pages[7]).toEqual({ type: 'entry', id: 'cap-7' });
    expect(pages[8]).toEqual({ type: 'continues' });
    expect(samePage(pages[1]!, { type: 'entry', id: 'cap-1' })).toBe(true);
    expect(samePage(pages[1]!, pages[2]!)).toBe(false);
  });

  it('só registros com conteúdo entram na lembrança aleatória', () => {
    expect(memoryPool(album)).toHaveLength(7);
    const empty = moment({ id: 'vazio', message: [] });
    expect(hasContent(empty)).toBe(false);
    expect(hasContent(moment({ message: [], description: 'algo' }))).toBe(true);
    expect(hasContent(moment({ message: [], photos: [{ src: 'us/a.jpg', alt: 'a' }] }))).toBe(true);
    const custom = createAlbum(CHAPTERS, [moment(), empty]);
    expect(memoryPool(custom).map((entry) => entry.id)).toContain('passeio-1');
    expect(memoryPool(custom).map((entry) => entry.id)).not.toContain('vazio');
  });
});

describe('pixel art', () => {
  it.each([
    ['capa', coverGrid(), COVER_SIZE.width, COVER_SIZE.height],
    ['polaroid', polaroidGrid(), POLAROID_SIZE.width, POLAROID_SIZE.height],
    ['página em branco', sheetGrid(), SHEET_SIZE.width, SHEET_SIZE.height],
  ])('%s tem o tamanho certo e usa a paleta', (_name, grid, width, height) => {
    expect(grid).toHaveLength(height);
    for (const row of grid) {
      expect(row).toHaveLength(width);
      for (const char of row) expect(char === '.' || char in PALETTE).toBe(true);
    }
  });

  it('o lápis usa a paleta', () => {
    for (const row of PENCIL) for (const char of row) expect(char === '.' || char in PALETTE).toBe(true);
  });
});

describe('fotografias', () => {
  const photos = [
    { src: 'us/primeira.jpg', alt: 'Uma foto', caption: 'A primeira', date: '2026-06-12', note: 'Gosto muito dessa.' },
    { src: 'us/segunda.jpg', alt: 'Outra foto', caption: 'A segunda' },
  ];

  it('sem fotos, mostra o desenho de polaroid e nenhuma imagem quebrada', () => {
    const block = createPhotoBlock([]);
    document.body.append(block.element);
    expect(block.element.querySelector('img')).toBeNull();
    expect(block.element.querySelector('svg')).not.toBeNull();
    expect(block.element.textContent).toContain('Aqui vai a nossa foto.');
  });

  it('com fotos, mostra a primeira com legenda e data, e as miniaturas trocam a foto', () => {
    const block = createPhotoBlock(photos);
    document.body.append(block.element);
    const main = () => block.element.querySelector<HTMLImageElement>('.us-photo__img')!;
    expect(main().getAttribute('src')).toBe(`${import.meta.env.BASE_URL}us/primeira.jpg`);
    expect(main().getAttribute('alt')).toBe('Uma foto');
    expect(block.element.querySelector('.us-photo__caption')?.textContent).toContain('A primeira');
    expect(block.element.querySelector('.us-photo__caption')?.textContent).toContain('12 de junho de 2026');
    expect(block.element.querySelector('.us-photo__caption')?.textContent).toContain('Gosto muito dessa.');
    block.element.querySelector<HTMLButtonElement>('.us-thumb[data-index="1"]')!.click();
    expect(main().getAttribute('src')).toBe(`${import.meta.env.BASE_URL}us/segunda.jpg`);
    expect(block.element.querySelector('.us-thumb[data-index="1"]')?.getAttribute('aria-pressed')).toBe('true');
  });

  it('a miniatura de uma foto que não existe não mostra imagem quebrada', () => {
    const block = createPhotoBlock(photos);
    document.body.append(block.element);
    block.element.querySelector('.us-thumb[data-index="1"] img')!.dispatchEvent(new Event('error'));
    expect(block.element.querySelector('.us-thumb[data-index="1"] img')).toBeNull();
    expect(block.element.querySelector('.us-thumb[data-index="1"]')?.classList.contains('is-broken')).toBe(true);
  });

  it('uma foto só não mostra miniaturas, e se o arquivo faltar volta ao desenho', () => {
    const block = createPhotoBlock([photos[0]!]);
    document.body.append(block.element);
    expect(block.element.querySelector('.us-thumbs')).toBeNull();
    block.element.querySelector('.us-photo__img')!.dispatchEvent(new Event('error'));
    expect(block.element.querySelector('.us-photo__img')).toBeNull();
    expect(block.element.querySelector('.us-empty')).not.toBeNull();
  });

  it('ampliar abre uma janela por cima, navega entre as fotos e fecha', () => {
    const block = createPhotoBlock(photos);
    document.body.append(block.element);
    const dialog = block.element.querySelector<HTMLDialogElement>('.us-lightbox')!;
    expect(dialog.open).toBe(false);
    block.element.querySelector<HTMLButtonElement>('.us-photo__zoom')!.click();
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('.us-lightbox__img')?.getAttribute('alt')).toBe('Uma foto');
    dialog.querySelector<HTMLButtonElement>('.us-lightbox__next')!.click();
    expect(dialog.querySelector('.us-lightbox__img')?.getAttribute('alt')).toBe('Outra foto');
    dialog.querySelector<HTMLButtonElement>('.us-lightbox__next')!.click();
    expect(dialog.querySelector('.us-lightbox__img')?.getAttribute('alt')).toBe('Uma foto');
    dialog.querySelector<HTMLButtonElement>('.us-lightbox__close')!.click();
    expect(dialog.open).toBe(false);
  });

  it('o espaço reservado da foto é um desenho, nunca uma imagem', () => {
    expect(photoPlaceholder().querySelector('img')).toBeNull();
  });
});

describe('abertura e capa', () => {
  it('a abertura termina uma vez só', () => {
    const done = vi.fn();
    const intro = createIntro(false, done);
    document.body.append(intro.element);
    expect(intro.element.textContent).toContain('Pode entrar. Esse pedacinho do mundo é nosso.');
    intro.element.querySelector<HTMLButtonElement>('.us-intro__open')!.click();
    intro.element.querySelector<HTMLButtonElement>('.us-intro__open')!.click();
    expect(done).toHaveBeenCalledTimes(1);
  });

  it('a capa mostra US, os dois subtítulos e uma ilustração quando não há foto', () => {
    const onOpen = vi.fn();
    const cover = createCover({ onOpen, onIndex: vi.fn(), onRandom: vi.fn(), canRandom: true });
    document.body.append(cover.element);
    expect(cover.element.querySelector('.us-cover__title')?.textContent).toBe('US');
    expect(cover.element.querySelector('.us-cover__subtitle')?.textContent).toBe('Nossa história.');
    expect(cover.element.querySelector('.us-cover__tagline')?.textContent).toBe('Seis meses de nós.');
    expect(cover.element.querySelector('img')).toBeNull();
    expect(cover.element.querySelector('.us-cover__art svg')).not.toBeNull();
    cover.element.querySelector<HTMLButtonElement>('.us-next')!.click();
    expect(onOpen).toHaveBeenCalled();
  });

  it('a capa usa a foto especial quando ela existe e esconde a surpresa se não houver lembranças', () => {
    const cover = createCover({ photo: { src: 'us/capa.jpg', alt: 'Nós dois' }, onOpen: vi.fn(), onIndex: vi.fn(), onRandom: vi.fn(), canRandom: false });
    document.body.append(cover.element);
    expect(cover.element.querySelector('.us-photo__img')?.getAttribute('alt')).toBe('Nós dois');
    expect(cover.element.querySelector('.us-random')).toBeNull();
  });
});

describe('uma página do álbum', () => {
  const album = createAlbum();
  const build = (id: string, extra: Partial<Parameters<typeof createEntryPage>[0]> = {}, customAlbum = album) => {
    const entry = [...customAlbum.chapters, ...customAlbum.moments].find((item) => item.id === id)!;
    const deps = { entry, album: customAlbum, bar: { onPrev: vi.fn(), onNext: vi.fn(), onIndex: vi.fn(), onRandom: vi.fn() }, onJump: vi.fn(), onOpenApp: vi.fn(), canOpenApp: vi.fn(() => true), ...extra };
    const page = createEntryPage(deps);
    document.body.append(page.element);
    return { page, ...deps };
  };

  it('um capítulo mostra o número, o título, a data calculada e a mensagem', () => {
    build('cap-3');
    expect(document.querySelector('.us-entry__label')?.textContent).toBe('Capítulo 3 de 7');
    expect(document.querySelector('.us-entry__title')?.textContent).toBe('Dois meses de nós');
    expect(document.querySelector('.us-entry__date')?.textContent).toBe('12 de agosto de 2026');
    expect(document.querySelector('.us-entry__date')?.getAttribute('datetime')).toBe('2026-08-12');
    expect(document.querySelectorAll('.us-message p')).toHaveLength(2);
    expect(document.querySelector('.us-progress__label')?.textContent).toBe('Capítulo 3 de 7');
    expect(document.querySelectorAll('.us-dot')).toHaveLength(7);
    expect(document.querySelector('.us-dot.is-current')).toBe(document.querySelectorAll('.us-dot')[2]);
  });

  it('o primeiro capítulo mostra o rótulo do início do namoro', () => {
    build('cap-1');
    expect(document.querySelector('.us-entry__date')?.textContent).toBe('12 de junho de 2026 (Início do namoro)');
  });

  it('sem descrição nem foto, não mostra lista de espaços reservados; com descrição, mostra o texto', () => {
    build('cap-2', {}, createAlbum(CHAPTERS.map((chapter) => ({ ...chapter, photos: [] }))));
    expect(document.querySelector('.us-slots')).toBeNull();
    expect(document.querySelector('.us-photo.is-empty')).not.toBeNull();
    document.body.innerHTML = '';
    const filled = createAlbum([{ ...CHAPTERS[1]!, description: 'Fomos ao parque.', personal: 'Foi um dia lindo.', photos: [{ src: 'us/p.jpg', alt: 'Parque' }] }, ...CHAPTERS.slice(2)]);
    build('cap-2', {}, filled);
    expect(document.querySelector('.us-slots')).toBeNull();
    expect(document.querySelector('.us-about')?.textContent).toContain('Fomos ao parque.');
    expect(document.querySelector('.us-personal')?.textContent).toContain('Foi um dia lindo.');
    expect(document.querySelector('.us-photo__img')).not.toBeNull();
  });

  it('as ligações com outros apps aparecem só se o app existir e abrem o app', () => {
    const { onOpenApp } = build('cap-3');
    expect(document.querySelector('.us-link')?.textContent).toContain('Meu Lugar Favorito');
    document.querySelector<HTMLButtonElement>('.us-link__open')!.click();
    expect(onOpenApp).toHaveBeenCalledWith('meu-lugar-favorito');
    document.body.innerHTML = '';
    build('cap-3', { canOpenApp: vi.fn(() => false) });
    expect(document.querySelector('.us-link')).toBeNull();
  });

  it('o capítulo dos seis meses é especial: data exata, retrospectiva e mensagem completa', () => {
    const { onJump } = build('cap-7');
    expect(document.querySelector('.us-entry')?.classList.contains('us-entry--special')).toBe(true);
    expect(document.querySelector('.us-entry__date')?.textContent).toBe('12 de dezembro de 2026 (Seis meses)');
    expect(document.querySelectorAll('.us-message p')).toHaveLength(7);
    const items = document.querySelectorAll<HTMLButtonElement>('.us-retro__item');
    expect(items).toHaveLength(6);
    items[1]!.click();
    expect(onJump).toHaveBeenCalledWith('cap-2');
    expect(document.querySelector('.us-retro')).not.toBeNull();
  });

  it('os outros capítulos não têm retrospectiva', () => {
    build('cap-6');
    expect(document.querySelector('.us-retro')).toBeNull();
    expect(document.querySelector('.us-entry')?.classList.contains('us-entry--special')).toBe(false);
  });

  it('um momento avulso mostra a categoria, a data e a descrição, sem espaço reservado', () => {
    const custom = createAlbum(CHAPTERS, [moment({ date: '2026-07-04', description: 'Um passeio sem pressa.' })]);
    build('passeio-1', { bar: { onIndex: vi.fn(), extra: { label: 'Voltar ao índice', onClick: vi.fn() } } }, custom);
    expect(document.querySelector('.us-entry__label')?.textContent).toBe('Momento · Passeios');
    expect(document.querySelector('.us-entry__date')?.textContent).toBe('4 de julho de 2026');
    expect(document.querySelector('.us-about')?.textContent).toContain('Um passeio sem pressa.');
    expect(document.querySelector('.us-slots')).toBeNull();
    expect(document.querySelector('.us-prev')).toBeNull();
    expect(document.querySelector('.us-extra')?.textContent).toBe('Voltar ao índice');
  });

  it('a faixa da lembrança aleatória aparece quando pedida', () => {
    build('cap-4', { banner: true });
    expect(document.querySelector('.us-banner')?.textContent).toContain('Olha só o que nossa história resolveu lembrar hoje.');
  });
});

describe('o álbum inteiro', () => {
  const mount = (album = createAlbum(), shared?: StorageManager) => {
    const close = vi.fn();
    const open = vi.fn();
    const storage = shared ?? new StorageManager(null);
    const services = { storage, audio: { play: vi.fn() }, notifications: { notify: vi.fn() }, apps: { get: vi.fn(() => ({ status: 'available' })), open } };
    const ctx = { appId: 'us', services, window: { id: 'w', close, focus: vi.fn(), setTitle: vi.fn() } } as unknown as AppContext;
    const root = document.createElement('div');
    document.body.append(root);
    const instance = buildUsApp(album).mount!(root, ctx);
    return { root, close, open, services, storage, instance };
  };
  const enter = (root: HTMLElement) => root.querySelector<HTMLButtonElement>('.us-intro__open')!.click();
  const click = (root: HTMLElement, selector: string) => root.querySelector<HTMLButtonElement>(selector)!.click();
  const title = (root: HTMLElement) => root.querySelector('.us-entry__title, .us-cover__title, .us-end__title, .us-index__heading')?.textContent;

  it('é um app disponível, com o subtítulo certo', () => {
    const app = buildUsApp();
    expect(app.id).toBe('us');
    expect(app.title).toBe('Us');
    expect(app.description).toBe('A nossa história.');
    expect(app.status).toBe('available');
    expect(app.desktop).toBe(true);
  });

  it('abre com a introdução, depois a capa, e o botão abre o primeiro capítulo', () => {
    const { root } = mount();
    expect(root.querySelector('.us-intro')).not.toBeNull();
    enter(root);
    expect(title(root)).toBe('US');
    click(root, '.us-next');
    expect(title(root)).toBe('Onde tudo começou');
  });

  it('folheia por todos os capítulos até o final e volta, com o indicador certo', () => {
    const { root } = mount();
    enter(root);
    click(root, '.us-next');
    for (let n = 1; n <= 7; n++) {
      expect(root.querySelector('.us-progress__label')?.textContent).toBe(`Capítulo ${n} de 7`);
      expect(root.querySelector('.us-prev')).not.toBeNull();
      click(root, '.us-next');
    }
    expect(title(root)).toBe('A história continua...');
    expect(root.querySelector('.us-next')).toBeNull();
    click(root, '.us-prev');
    expect(root.querySelector('.us-progress__label')?.textContent).toBe('Capítulo 7 de 7');
    for (let n = 6; n >= 1; n--) {
      click(root, '.us-prev');
      expect(root.querySelector('.us-progress__label')?.textContent).toBe(`Capítulo ${n} de 7`);
    }
    click(root, '.us-prev');
    expect(title(root)).toBe('US');
  });

  it('as setas do teclado também folheiam', () => {
    const { root } = mount();
    enter(root);
    click(root, '.us-next');
    root.querySelector('.us-entry')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(title(root)).toBe('Nosso primeiro mês');
    root.querySelector('.us-entry')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(title(root)).toBe('Onde tudo começou');
  });

  it('o final tem a mensagem combinada, a página em branco e as saídas', () => {
    const { root, close } = mount();
    enter(root);
    for (let i = 0; i < 8; i++) click(root, '.us-next');
    expect(root.querySelector('.us-end__lines')?.textContent).toContain('Nossa história continua sendo escrita, um dia de cada vez.');
    expect(root.querySelector('.us-sheet svg')).not.toBeNull();
    expect(root.querySelector('.us-end__final')?.textContent).toBe(COPY.finalLine);
    click(root, '.us-end__cover');
    expect(title(root)).toBe('US');
    for (let i = 0; i < 8; i++) click(root, '.us-next');
    click(root, '.us-end__desktop');
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('o índice lista os capítulos, abre um deles e volta para onde estava', () => {
    const { root } = mount();
    enter(root);
    click(root, '.us-next');
    click(root, '.us-next');
    expect(title(root)).toBe('Nosso primeiro mês');
    click(root, '.us-index-btn');
    expect(root.querySelectorAll('.us-index__item')).toHaveLength(7);
    expect(root.querySelector('.us-index__empty')?.textContent).toContain('Os momentos que não cabem em um mês só');
    click(root, '.us-index__close');
    expect(title(root)).toBe('Nosso primeiro mês');
    click(root, '.us-index-btn');
    click(root, '.us-index__item[data-entry-id="cap-6"]');
    expect(title(root)).toBe('Cinco meses de nós');
    expect(root.querySelector('.us-prev')).not.toBeNull();
  });

  it('Esc fecha o índice', () => {
    const { root } = mount();
    enter(root);
    click(root, '.us-index-btn');
    root.querySelector('.us-index')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(title(root)).toBe('US');
  });

  it('"Me surpreenda com uma lembrança." abre um registro real, com a faixa, e não repete em seguida', () => {
    const { root } = mount();
    enter(root);
    const seen: string[] = [];
    for (let i = 0; i < 14; i++) {
      click(root, '.us-random');
      expect(root.querySelector('.us-banner')?.textContent).toContain('Olha só o que nossa história resolveu lembrar hoje.');
      const current = root.querySelector('.us-entry__title')!.textContent!;
      expect(CHAPTERS.map((chapter) => chapter.title)).toContain(current);
      if (seen.length > 0) expect(current).not.toBe(seen.at(-1));
      seen.push(current);
    }
    expect(new Set(seen).size).toBe(7);
  });

  it('a lembrança aleatória inclui momentos cadastrados e some quando não há nada a mostrar', () => {
    const withMoment = createAlbum(CHAPTERS, [moment()]);
    const first = mount(withMoment);
    enter(first.root);
    const titles = new Set<string>();
    for (let i = 0; i < 24; i++) {
      click(first.root, '.us-random');
      titles.add(first.root.querySelector('.us-entry__title')!.textContent!);
    }
    expect(titles.has('Um passeio de teste')).toBe(true);
    document.body.innerHTML = '';
    const bare = createAlbum(CHAPTERS.map((chapter) => ({ ...chapter, message: [], photos: [] })));
    const second = mount(bare);
    enter(second.root);
    expect(second.root.querySelector('.us-random')).toBeNull();
  });

  it('momentos avulsos aparecem no índice por categoria e abrem sozinhos, com volta ao índice', () => {
    const { root } = mount(createAlbum(CHAPTERS, [moment({ description: 'Um passeio sem pressa.' }), moment({ id: 'risada', category: 'engracados', title: 'A risada', message: [] })]));
    enter(root);
    click(root, '.us-index-btn');
    expect([...root.querySelectorAll('.us-index__group-title')].map((node) => node.textContent)).toEqual(['Passeios', 'Momentos engraçados']);
    expect(root.querySelector('.us-index__empty')).toBeNull();
    click(root, '.us-index__item[data-entry-id="passeio-1"]');
    expect(title(root)).toBe('Um passeio de teste');
    expect(root.querySelector('.us-prev')).toBeNull();
    expect(root.querySelector('.us-next')).toBeNull();
    click(root, '.us-extra');
    expect(root.querySelector('.us-index')).not.toBeNull();
  });

  it('a retrospectiva dos seis meses leva de volta a um capítulo', () => {
    const { root } = mount();
    enter(root);
    click(root, '.us-index-btn');
    click(root, '.us-index__item[data-entry-id="cap-7"]');
    click(root, '.us-retro__item[data-entry-id="cap-4"]');
    expect(title(root)).toBe('Três meses de nós');
  });

  it('uma ligação com outro app abre esse app', () => {
    const { root, open } = mount();
    enter(root);
    click(root, '.us-index-btn');
    click(root, '.us-index__item[data-entry-id="cap-6"]');
    click(root, '.us-link__open');
    expect(open).toHaveBeenCalledWith('correio');
  });

  it('só guarda no navegador que a introdução já foi vista', () => {
    const shared = new StorageManager(localStorage);
    const { root } = mount(createAlbum(), shared);
    enter(root);
    click(root, '.us-next');
    click(root, '.us-random');
    expect(shared.app('us').get<boolean>('introVista', false)).toBe(true);
    expect(Object.keys(localStorage).filter((key) => key.includes(':us:'))).toEqual(['larios:app:us:introVista']);
  });
});
