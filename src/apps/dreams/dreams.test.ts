import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StorageManager } from '../../core/StorageManager';
import { PALETTE } from '../../utils/pixel';
import { createAddDream } from './AddDream';
import { chainEdges, distance, placeStar, treeEdges, type Point } from './constellation';
import { CATEGORIES, COPY, LIMITS, SEED_DREAMS, SURPRISES, type Dream } from './data';
import { createDetail } from './Detail';
import { createHome, type HomeView } from './Home';
import { DREAM_ICONS, ICON_NAMES } from './icons';
import { createIntro } from './Intro';
import { fitSize, photoSrc } from './photo';
import { cleanDate, DreamStore, formatDate } from './store';

let storage: StorageManager;
let store: DreamStore;

beforeEach(() => {
  document.body.innerHTML = '';
  // jsdom não tem animações: o app respeita "movimento reduzido" e pula os efeitos.
  document.documentElement.dataset.motion = 'reduce';
  storage = new StorageManager(null);
  store = new DreamStore(storage.app('dreams'));
});

describe('dados dos sonhos', () => {
  it('tem as quatro categorias combinadas', () => {
    expect(CATEGORIES.map((category) => category.label)).toEqual(['Pequenas aventuras', 'Momentos nossos', 'Grandes sonhos', 'Sonhos simples']);
  });

  it('cada categoria tem sonhos de exemplo e os ids são únicos', () => {
    const ids = SEED_DREAMS.map((dream) => dream.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const category of CATEGORIES) expect(SEED_DREAMS.filter((dream) => dream.category === category.id).length).toBeGreaterThanOrEqual(3);
  });

  it('as estrelas cabem no céu, sem sobreposição e longe das surpresas', () => {
    const all = [...SEED_DREAMS, SURPRISES.star, ...SURPRISES.constellation.points];
    for (const dream of SEED_DREAMS) {
      expect(dream.x).toBeGreaterThanOrEqual(4);
      expect(dream.x).toBeLessThanOrEqual(96);
      expect(dream.y).toBeGreaterThanOrEqual(4);
      expect(dream.y).toBeLessThanOrEqual(96);
    }
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) expect(distance(all[i]!, all[j]!)).toBeGreaterThan(8);
  });

  it('os sonhos de exemplo não vêm marcados como vividos e não inventam datas', () => {
    expect(SEED_DREAMS.some((dream) => dream.realized || dream.createdAt)).toBe(false);
  });

  it('o exemplo combinado do pôr do sol está nos dados', () => {
    const sunset = SEED_DREAMS.find((dream) => dream.id === 'por-do-sol')!;
    expect(sunset.name).toBe('Ver o pôr do sol juntinhos');
    expect(sunset.category).toBe('simples');
    expect(sunset.description).toBe('Encontrar um lugar bonito, sentar pertinho e assistir o céu mudar de cor.');
    expect(sunset.message).toBe('Não precisa ser um dia extraordinário. Com você, até os momentos mais simples ficam especiais.');
  });

  it('usa os textos combinados', () => {
    expect(COPY.subtitle).toBe('Sonhos para viver juntos.');
    expect(COPY.introLines.join(' ')).toContain('Existem sonhos que a gente guarda só para si.');
    expect(COPY.introLines[1]).toBe('Aqui estão alguns pedacinhos do futuro que eu quero descobrir ao seu lado.');
    expect(COPY.waitButton).toBe('Esse sonho ainda nos espera.');
    expect(COPY.waitMessage).toBe('Um dia, a gente transforma essa estrelinha em lembrança.');
    expect(COPY.doneMessage).toBe('Olha só... um sonho a menos na lista e uma lembrança a mais na nossa história.');
    expect(COPY.universePhrase).toContain('Talvez o futuro seja só um monte de pequenos momentos');
    expect(COPY.tagline).toBe('Seis meses de histórias, e um universo inteiro de sonhos pela frente.');
  });
});

describe('desenhos', () => {
  it.each(ICON_NAMES)('"%s" tem grade 9x9 com cores da paleta', (name) => {
    const grid = DREAM_ICONS[name];
    expect(grid).toHaveLength(9);
    for (const row of grid) {
      expect(row).toHaveLength(9);
      for (const char of row) expect(char === '.' || char in PALETTE).toBe(true);
    }
  });

  it('todo sonho de exemplo usa um desenho que existe', () => {
    for (const dream of SEED_DREAMS) expect(ICON_NAMES).toContain(dream.icon);
  });
});

describe('constelações', () => {
  const pts = (list: Array<[string, number, number]>): Point[] => list.map(([id, x, y]) => ({ id, x, y }));

  it('liga os pontos em cadeia sempre ao mais próximo', () => {
    const edges = chainEdges(pts([['a', 0, 0], ['c', 50, 0], ['b', 10, 0]]));
    expect(edges).toEqual([['a', 'b'], ['b', 'c']]);
    expect(chainEdges(pts([['a', 0, 0]]))).toEqual([]);
    expect(chainEdges([])).toEqual([]);
  });

  it('a árvore liga todas as estrelas com n-1 traços', () => {
    const points = pts([['a', 0, 0], ['b', 10, 0], ['c', 10, 10], ['d', 90, 90]]);
    const edges = treeEdges(points);
    expect(edges).toHaveLength(3);
    const reached = new Set(['a']);
    for (let i = 0; i < 4; i++) for (const [x, y] of edges) if (reached.has(x) || reached.has(y)) (reached.add(x), reached.add(y));
    expect(reached.size).toBe(4);
    expect(treeEdges([])).toEqual([]);
  });

  it('acha um lugar livre, sempre o mesmo para a mesma entrada', () => {
    const existing = [...SEED_DREAMS, SURPRISES.star];
    const first = placeStar(existing);
    expect(placeStar(existing)).toEqual(first);
    expect(Math.min(...existing.map((pos) => distance(pos, first)))).toBeGreaterThanOrEqual(15);
    expect(first.x).toBeGreaterThanOrEqual(8);
    expect(first.x).toBeLessThanOrEqual(92);
  });

  it('com o céu cheio escolhe o ponto mais folgado em vez de falhar', () => {
    const crowded = Array.from({ length: 80 }, (_, i) => ({ x: (i * 13) % 100, y: (i * 29) % 100 }));
    const spot = placeStar(crowded);
    expect(spot.x).toBeGreaterThanOrEqual(0);
    expect(spot.y).toBeLessThanOrEqual(100);
  });
});

describe('estado dos sonhos', () => {
  it('começa tudo como sonho, sem nada realizado', () => {
    expect(store.all()).toHaveLength(SEED_DREAMS.length);
    expect(store.all().every((dream) => dream.status === 'dream')).toBe(true);
    expect(store.doneCount()).toBe(0);
  });

  it('"ainda nos espera" liga, desliga e fica guardado', () => {
    expect(store.setWaiting('por-do-sol', true)?.status).toBe('waiting');
    expect(new DreamStore(storage.app('dreams')).get('por-do-sol')?.status).toBe('waiting');
    expect(store.setWaiting('por-do-sol', false)?.status).toBe('dream');
    expect(store.setWaiting('nao-existe', true)).toBeUndefined();
  });

  it('marca como realizado com data, recordação e foto, e guarda', () => {
    const done = store.complete('piquenique', { date: '2026-08-15', memory: '  Foi lindo.  ', photo: 'data:image/jpeg;base64,AAAA' });
    expect(done?.status).toBe('done');
    expect(done?.realized).toEqual({ date: '2026-08-15', memory: 'Foi lindo.', photo: 'data:image/jpeg;base64,AAAA' });
    const again = new DreamStore(storage.app('dreams'));
    expect(again.get('piquenique')?.realized?.memory).toBe('Foi lindo.');
    expect(again.doneCount()).toBe(1);
    expect(store.all().find((dream) => dream.id === 'piquenique')).toBeDefined();
  });

  it('data e recordação são opcionais, e data inválida é descartada', () => {
    const done = store.complete('piquenique', { date: '31/12/2026', memory: '' });
    expect(done?.status).toBe('done');
    expect(done?.realized).toEqual({});
  });

  it('um sonho vivido não volta para "espera" sem querer', () => {
    store.complete('piquenique', {});
    expect(store.setWaiting('piquenique', true)?.status).toBe('done');
  });

  it('desfazer volta a sonho, mas guarda a recordação', () => {
    store.complete('piquenique', { date: '2026-08-15', memory: 'Foi lindo.' });
    expect(store.undoDone('piquenique')?.status).toBe('dream');
    expect(store.get('piquenique')?.realized).toBeUndefined();
    expect(store.recollection('piquenique')).toEqual({ date: '2026-08-15', memory: 'Foi lindo.' });
    expect(store.complete('piquenique', store.recollection('piquenique'))?.realized?.memory).toBe('Foi lindo.');
  });

  it('um sonho que já vem como realizado em data.ts aparece realizado', () => {
    const seeds: Dream[] = [{ ...SEED_DREAMS[0]!, realized: { date: '2026-07-01', memory: 'Dado inicial' } }];
    const custom = new DreamStore(storage.app('x'), seeds);
    expect(custom.all()[0]?.status).toBe('done');
    expect(custom.all()[0]?.realized?.memory).toBe('Dado inicial');
    expect(custom.undoDone(seeds[0]!.id)?.status).toBe('dream');
  });

  it('cadastra um sonho novo: estrela livre, data de cadastro e guardado', () => {
    const now = new Date('2026-09-01T10:00:00Z');
    const created = store.add({ name: '  Ver uma chuva de estrelas ', category: 'simples', description: 'Deitar na grama.', message: '', icon: 'moon' }, now);
    expect(created?.name).toBe('Ver uma chuva de estrelas');
    expect(created?.custom).toBe(true);
    expect(created?.createdAt).toBe(now.toISOString());
    expect(created?.message).toBeUndefined();
    const taken = [...SEED_DREAMS, SURPRISES.star, ...SURPRISES.constellation.points];
    expect(Math.min(...taken.map((pos) => distance(pos, created!)))).toBeGreaterThanOrEqual(15);
    const again = new DreamStore(storage.app('dreams'));
    expect(again.all()).toHaveLength(SEED_DREAMS.length + 1);
    expect(again.all().at(-1)?.name).toBe('Ver uma chuva de estrelas');
  });

  it('não cadastra sem nome e gera ids diferentes no mesmo instante', () => {
    expect(store.add({ name: '   ', category: 'simples', icon: 'star' })).toBeNull();
    const now = new Date('2026-09-01T10:00:00Z');
    const a = store.add({ name: 'A', category: 'simples', icon: 'star' }, now)!;
    const b = store.add({ name: 'B', category: 'simples', icon: 'star' }, now)!;
    expect(a.id).not.toBe(b.id);
    expect(a.x === b.x && a.y === b.y).toBe(false);
  });

  it('respeita o limite de sonhos cadastrados e o tamanho dos textos', () => {
    for (let i = 0; i < LIMITS.custom; i++) expect(store.add({ name: `Sonho ${i}`, category: 'momentos', icon: 'heart' }, new Date(1_000_000 + i))).not.toBeNull();
    expect(store.canAdd()).toBe(false);
    expect(store.add({ name: 'Mais um', category: 'momentos', icon: 'heart' })).toBeNull();
    const fresh = new DreamStore(new StorageManager(null).app('y'));
    const long = fresh.add({ name: 'x'.repeat(500), category: 'momentos', icon: 'heart', description: 'd'.repeat(900) });
    expect(long?.name).toHaveLength(LIMITS.name);
    expect(long?.description).toHaveLength(LIMITS.description);
  });

  it('ignora dados corrompidos e não deixa um cadastro roubar o id de um sonho de exemplo', () => {
    storage.app('dreams').set('estados', { 'por-do-sol': { status: 'invalido' }, piquenique: 'x', 'tarde-tranquila': { status: 'waiting' } });
    storage.app('dreams').set('meus', [
      { id: 'por-do-sol', name: 'Intruso', category: 'simples', icon: 'star' },
      { id: 'u-1', name: 'Bom', category: 'simples', icon: 'desenho-que-nao-existe', x: 500, y: -4 },
      { id: 'u-2', name: '', category: 'simples' },
      'lixo',
    ]);
    const broken = new DreamStore(storage.app('dreams'));
    expect(broken.get('por-do-sol')?.name).toBe('Ver o pôr do sol juntinhos');
    expect(broken.get('por-do-sol')?.status).toBe('dream');
    expect(broken.get('tarde-tranquila')?.status).toBe('waiting');
    expect(broken.get('u-1')).toMatchObject({ icon: 'star', x: 100, y: 0 });
    expect(broken.get('u-2')).toBeUndefined();
    storage.app('dreams').set('meus', 'quebrado');
    expect(new DreamStore(storage.app('dreams')).all()).toHaveLength(SEED_DREAMS.length);
  });

  it('formata datas', () => {
    expect(formatDate('2026-06-12')).toBe('12/06/2026');
    expect(formatDate('lixo')).toBe('');
    expect(formatDate(undefined)).toBe('');
    expect(cleanDate('2026-02-30')).toBeUndefined();
    expect(cleanDate('2026-06-12')).toBe('2026-06-12');
  });
});

describe('fotos', () => {
  it('reduz mantendo a proporção e nunca amplia', () => {
    expect(fitSize(1600, 800)).toEqual({ width: 800, height: 400 });
    expect(fitSize(600, 1200)).toEqual({ width: 400, height: 800 });
    expect(fitSize(300, 200)).toEqual({ width: 300, height: 200 });
    expect(fitSize(0, 0)).toEqual({ width: 0, height: 0 });
  });

  it('resolve o endereço de fotos do projeto e de fotos já guardadas', () => {
    expect(photoSrc('data:image/jpeg;base64,AAA')).toBe('data:image/jpeg;base64,AAA');
    expect(photoSrc('dreams/foto.jpg')).toBe(`${import.meta.env.BASE_URL}dreams/foto.jpg`);
    expect(photoSrc('/dreams/foto.jpg')).toBe(`${import.meta.env.BASE_URL}dreams/foto.jpg`);
  });
});

describe('abertura', () => {
  it('termina uma vez só, por clique ou pelo botão', () => {
    const done = vi.fn();
    const intro = createIntro(false, done);
    document.body.append(intro.element);
    expect(intro.element.textContent).toContain('Aqui estão alguns pedacinhos do futuro');
    intro.element.querySelector<HTMLButtonElement>('.drm-intro__open')!.click();
    intro.element.click();
    expect(done).toHaveBeenCalledTimes(1);
  });
});

describe('tela inicial', () => {
  const build = (view: HomeView) => {
    const onOpen = vi.fn();
    const onView = vi.fn();
    const onAdd = vi.fn();
    const home = createHome({ store, view, onOpen, onView, onAdd });
    document.body.append(home.element);
    return { home, onOpen, onView, onAdd };
  };
  const stars = () => [...document.querySelectorAll<HTMLButtonElement>('.drm-star')];

  it('o céu tem uma estrela por sonho, com nome e estado para leitores de tela', () => {
    build({ tab: 'ceu', filter: 'all' });
    expect(stars()).toHaveLength(SEED_DREAMS.length);
    expect(stars()[0]!.getAttribute('aria-label')).toBe('Fazer um passeio sem planejar muito. Pequenas aventuras. Sonhando');
    expect(document.querySelectorAll('.drm-line').length).toBeGreaterThan(5);
    expect(document.querySelector('.drm-summary')?.textContent).toBe(`${SEED_DREAMS.length} sonhos guardados`);
  });

  it('clicar em uma estrela abre aquele sonho', () => {
    const { onOpen } = build({ tab: 'ceu', filter: 'all' });
    stars()[4]!.click();
    expect(onOpen).toHaveBeenCalledWith(SEED_DREAMS[4]!.id);
  });

  it('o filtro mostra só uma categoria, e cada botão pede a troca', () => {
    const { onView } = build({ tab: 'ceu', filter: 'grandes' });
    expect(stars().map((star) => star.dataset.dreamId)).toEqual(SEED_DREAMS.filter((dream) => dream.category === 'grandes').map((dream) => dream.id));
    document.querySelector<HTMLButtonElement>('.drm-filter[data-filter="simples"]')!.click();
    expect(onView).toHaveBeenCalledWith({ tab: 'ceu', filter: 'simples' });
    document.querySelector<HTMLButtonElement>('.drm-tab[data-tab="universo"]')!.click();
    expect(onView).toHaveBeenLastCalledWith({ tab: 'universo', filter: 'grandes' });
  });

  it('estrelas de sonhos que esperam ou foram vividos mudam de aparência', () => {
    store.setWaiting('por-do-sol', true);
    store.complete('piquenique', { date: '2026-08-15' });
    build({ tab: 'ceu', filter: 'all' });
    expect(document.querySelector('.drm-star[data-dream-id="por-do-sol"]')?.classList.contains('is-waiting')).toBe(true);
    expect(document.querySelector('.drm-star[data-dream-id="piquenique"]')?.classList.contains('is-done')).toBe(true);
    expect(document.querySelector('.drm-summary')?.textContent).toContain('1 já virou lembrança');
  });

  it('a estrela escondida revela uma mensagem', () => {
    build({ tab: 'ceu', filter: 'all' });
    const whisper = document.querySelector<HTMLElement>('.drm-whisper')!;
    expect(whisper.hidden).toBe(true);
    document.querySelector<HTMLButtonElement>('.drm-secret')!.click();
    expect(whisper.hidden).toBe(false);
    expect(whisper.textContent).toBe(SURPRISES.star.message);
  });

  it('Cartões agrupa por categoria, com todos os sonhos', () => {
    const { onOpen } = build({ tab: 'cartoes', filter: 'all' });
    expect(document.querySelectorAll('.drm-group')).toHaveLength(4);
    expect(document.querySelectorAll('.drm-card')).toHaveLength(SEED_DREAMS.length);
    store.complete('piquenique', { date: '2026-08-15' });
    document.body.innerHTML = '';
    build({ tab: 'cartoes', filter: 'all' });
    expect(document.querySelector('.drm-card[data-dream-id="piquenique"]')?.textContent).toContain('15/08/2026');
    document.querySelector<HTMLButtonElement>('.drm-card')!.click();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('Nosso Universo mostra todas as estrelas ligadas, a frase e a constelação escondida', () => {
    build({ tab: 'universo', filter: 'grandes' });
    expect(stars()).toHaveLength(SEED_DREAMS.length);
    expect(document.querySelectorAll('.drm-line:not(.drm-line--secret)')).toHaveLength(SEED_DREAMS.length - 1);
    expect(document.querySelector('.drm-universe-note__phrase')?.textContent).toBe(COPY.universePhrase);
    document.querySelector<HTMLButtonElement>('.drm-secret-hit')!.click();
    expect(document.querySelector('.drm-whisper')?.textContent).toBe(SURPRISES.constellation.message);
  });

  it('o botão de novo sonho chama o cadastro', () => {
    const { onAdd } = build({ tab: 'ceu', filter: 'all' });
    document.querySelector<HTMLButtonElement>('.drm-add')!.click();
    expect(onAdd).toHaveBeenCalled();
  });
});

describe('detalhes de um sonho', () => {
  const build = (id = 'por-do-sol', loadPhoto?: (file: File) => Promise<string>) => {
    const onBack = vi.fn();
    const detail = createDetail({
      dream: store.get(id)!,
      recollection: store.recollection(id),
      onBack,
      onWaiting: (waiting) => store.setWaiting(id, waiting),
      onComplete: (input) => store.complete(id, input),
      onUndo: () => store.undoDone(id),
      ...(loadPhoto ? { loadPhoto } : {}),
    });
    document.body.append(detail.element);
    return { detail, onBack };
  };

  it('mostra nome, categoria, descrição e mensagem', () => {
    build();
    expect(document.querySelector('.drm-dream__title')?.textContent).toBe('Ver o pôr do sol juntinhos');
    expect(document.querySelector('.drm-tag')?.textContent).toBe('Sonhos simples');
    expect(document.querySelector('.drm-dream__description')?.textContent).toContain('assistir o céu mudar de cor');
    expect(document.querySelector('.drm-dream__message')?.textContent).toContain('até os momentos mais simples ficam especiais');
    expect(document.querySelector('.drm-chip')?.textContent).toBe('Sonhando');
  });

  it('"Esse sonho ainda nos espera." liga, mostra a mensagem e guarda o estado', () => {
    build();
    const button = document.querySelector<HTMLButtonElement>('.drm-wait')!;
    expect(button.textContent).toContain('Esse sonho ainda nos espera.');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    button.click();
    expect(document.querySelector('.drm-wait')?.getAttribute('aria-pressed')).toBe('true');
    expect(document.querySelector('.drm-bubble')?.textContent).toBe('Um dia, a gente transforma essa estrelinha em lembrança.');
    expect(document.querySelector<HTMLElement>('.drm-bubble')!.hidden).toBe(false);
    expect(document.querySelector('.drm-chip')?.textContent).toBe('Nos espera');
    expect(store.get('por-do-sol')?.status).toBe('waiting');
    document.querySelector<HTMLButtonElement>('.drm-wait')!.click();
    expect(store.get('por-do-sol')?.status).toBe('dream');
  });

  it('marcar como vivido: abre o formulário, cancela sem mudar nada', () => {
    build();
    document.querySelector<HTMLButtonElement>('.drm-done')!.click();
    expect(document.querySelector('.drm-form')).not.toBeNull();
    document.querySelector<HTMLButtonElement>('.drm-cancel')!.click();
    expect(document.querySelector('.drm-form')).toBeNull();
    expect(store.get('por-do-sol')?.status).toBe('dream');
  });

  it('marcar como vivido: guarda data e recordação, mostra a mensagem e a lembrança', () => {
    build();
    document.querySelector<HTMLButtonElement>('.drm-done')!.click();
    document.querySelector<HTMLInputElement>('#drm-date')!.value = '2026-08-15';
    document.querySelector<HTMLTextAreaElement>('#drm-memory')!.value = 'O céu ficou laranja.';
    document.querySelector<HTMLFormElement>('.drm-form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(store.get('por-do-sol')?.status).toBe('done');
    expect(document.querySelector('.drm-bubble')?.textContent).toBe('Olha só... um sonho a menos na lista e uma lembrança a mais na nossa história.');
    expect(document.querySelector('.drm-memory__date')?.textContent).toBe('15/08/2026');
    expect(document.querySelector('.drm-memory__text')?.textContent).toBe('O céu ficou laranja.');
    expect(document.querySelector('.drm-chip')?.textContent).toBe('Realizado');
    expect(document.querySelector('.drm-wait')).toBeNull();
  });

  it('um sonho vivido pode ter a lembrança editada e voltar a ser sonho', () => {
    store.complete('por-do-sol', { date: '2026-08-15', memory: 'Primeira versão' });
    build();
    document.querySelector<HTMLButtonElement>('.drm-edit')!.click();
    expect(document.querySelector<HTMLTextAreaElement>('#drm-memory')!.value).toBe('Primeira versão');
    document.querySelector<HTMLTextAreaElement>('#drm-memory')!.value = 'Versão nova';
    document.querySelector<HTMLFormElement>('.drm-form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(store.get('por-do-sol')?.realized?.memory).toBe('Versão nova');
    document.querySelector<HTMLButtonElement>('.drm-undo')!.click();
    expect(store.get('por-do-sol')?.status).toBe('dream');
    expect(document.querySelector('.drm-wait')).not.toBeNull();
  });

  it('escolher uma foto mostra a prévia e guarda; uma imagem inválida avisa', async () => {
    build('piquenique', async (file) => (file.name === 'ruim.txt' ? Promise.reject(new Error('x')) : 'data:image/jpeg;base64,QUJD'));
    document.querySelector<HTMLButtonElement>('.drm-done')!.click();
    const input = document.querySelector<HTMLInputElement>('.drm-file')!;
    const choose = async (file: File) => {
      Object.defineProperty(input, 'files', { value: [file], configurable: true });
      input.dispatchEvent(new Event('change'));
      await new Promise((resolve) => setTimeout(resolve, 0));
    };
    await choose(new File(['x'], 'ruim.txt', { type: 'text/plain' }));
    expect(document.querySelector<HTMLElement>('.drm-error')!.hidden).toBe(false);
    await choose(new File(['x'], 'foto.jpg', { type: 'image/jpeg' }));
    expect(document.querySelector<HTMLElement>('.drm-error')!.hidden).toBe(true);
    expect(document.querySelector('.drm-photo__img')?.getAttribute('src')).toBe('data:image/jpeg;base64,QUJD');
    document.querySelector<HTMLFormElement>('.drm-form')!.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(store.get('piquenique')?.realized?.photo).toBe('data:image/jpeg;base64,QUJD');
    expect(document.querySelector('.drm-memory__photo')?.getAttribute('src')).toBe('data:image/jpeg;base64,QUJD');
  });

  it('voltar chama o retorno ao céu', () => {
    const { onBack } = build();
    document.querySelector<HTMLButtonElement>('.drm-back')!.click();
    expect(onBack).toHaveBeenCalled();
  });
});

describe('novo sonho', () => {
  const build = (canAdd = true) => {
    const onSave = vi.fn();
    const onCancel = vi.fn();
    const form = createAddDream({ canAdd, onSave, onCancel });
    document.body.append(form.element);
    return { onSave, onCancel };
  };
  const submit = () => document.querySelector<HTMLFormElement>('.drm-form')!.dispatchEvent(new Event('submit', { cancelable: true }));

  it('só o nome é obrigatório: sem nome mostra o aviso e não salva', () => {
    const { onSave } = build();
    submit();
    expect(onSave).not.toHaveBeenCalled();
    expect(document.querySelector<HTMLElement>('#drm-name-error')!.hidden).toBe(false);
    document.querySelector<HTMLInputElement>('#drm-name')!.value = 'Ver o mar';
    document.querySelector<HTMLInputElement>('#drm-name')!.dispatchEvent(new Event('input'));
    expect(document.querySelector<HTMLElement>('#drm-name-error')!.hidden).toBe(true);
  });

  it('salva com categoria e desenho escolhidos', () => {
    const { onSave } = build();
    document.querySelector<HTMLInputElement>('#drm-name')!.value = 'Ver o mar';
    document.querySelector<HTMLButtonElement>('.drm-choice__option[data-value="grandes"]')!.click();
    document.querySelector<HTMLButtonElement>('.drm-icons__option[data-value="sun"]')!.click();
    document.querySelector<HTMLTextAreaElement>('#drm-description')!.value = 'Com os pés na areia.';
    submit();
    expect(onSave).toHaveBeenCalledWith({ name: 'Ver o mar', category: 'grandes', description: 'Com os pés na areia.', message: '', icon: 'sun' });
  });

  it('as escolhas funcionam por teclado (setas)', () => {
    build();
    const group = document.querySelector<HTMLElement>('.drm-choice')!;
    group.querySelector<HTMLElement>('[aria-checked="true"]')!.focus();
    group.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(group.querySelector('[aria-checked="true"]')?.getAttribute('data-value')).toBe('momentos');
  });

  it('cancelar volta; com o céu cheio o botão de salvar fica desligado', () => {
    const { onCancel } = build(false);
    expect(document.querySelector<HTMLButtonElement>('.drm-save')!.disabled).toBe(true);
    document.querySelector<HTMLButtonElement>('.drm-cancel')!.click();
    expect(onCancel).toHaveBeenCalled();
  });
});
