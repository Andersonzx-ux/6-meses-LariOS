import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StorageManager } from '../../core/StorageManager';
import type { AppContext } from '../../types';
import { PALETTE } from '../../utils/pixel';
import { CHEST, chestGrid, HIDDEN_GRIDS, objectGrid } from './art';
import { createChest } from './Chest';
import { COPY, HIDDEN, LAST_SECRET, PROVISIONAL, SECRETS, type Secret, type SecretKind } from './data';
import { CHEST_SPOT, SPOTS } from './layout';
import { createReveal } from './Reveal';
import { secretApp } from './SecretApp';
import { DiscoveryStore } from './store';

const ALL = [...SECRETS, LAST_SECRET];
const IDS = [...ALL.map((secret) => secret.id), ...HIDDEN.map((item) => item.id)];

let storage: StorageManager;
let store: DiscoveryStore;

beforeEach(() => {
  document.body.innerHTML = '';
  localStorage.clear();
  // jsdom não tem animações: o app respeita "movimento reduzido" e pula os efeitos.
  document.documentElement.dataset.motion = 'reduce';
  storage = new StorageManager(null);
  store = new DiscoveryStore(storage.app('secret'), IDS);
});

describe('dados dos segredos', () => {
  it('tem os seis segredos combinados, na ordem, com título e descrição', () => {
    expect(SECRETS.map((secret) => [secret.title, secret.description])).toEqual([
      ['Uma coisa que admiro em você', 'Talvez você nem perceba, mas existe algo em você que eu admiro muito.'],
      ['Um detalhe que guardo na memória', 'Uma pequena coisa que talvez você nem imagine que eu lembro.'],
      ['Uma promessa', 'Uma coisinha que quero continuar fazendo por nós.'],
      ['Uma surpresa', 'Tem alguma coisinha especial escondida aqui.'],
      ['Só porque sim', 'Não existe motivo. Eu só queria deixar isso aqui.'],
      ['Um pedacinho do futuro', 'Uma pequena mensagem sobre tudo que ainda quero viver com você.'],
    ]);
  });

  it('cada segredo tem um objeto diferente e ids únicos', () => {
    expect(new Set(ALL.map((secret) => secret.kind)).size).toBe(ALL.length);
    expect(new Set(IDS).size).toBe(IDS.length);
  });

  it('usa os textos-base combinados', () => {
    expect(SECRETS[0]!.body[0]).toBe('Uma das coisas mais bonitas em você é a maneira como consegue ser você mesma.');
    expect(SECRETS[2]!.body[0]).toBe('Prometo continuar cuidando da nossa história.');
    expect(SECRETS[4]!.body[0]).toBe('Oi, meu amor.');
    expect(SECRETS[5]!.body.at(-1)).toBe('Ainda tem muito de nós esperando para acontecer.');
    expect(COPY.introLines[0]).toBe('Shhhh... 🤫');
    expect(COPY.subtitle).toBe('Nem tudo está à vista.');
  });

  it('o conteúdo é o definitivo: trechos pessoais preenchidos e a surpresa com foto e mensagem', () => {
    expect(PROVISIONAL).toBe(false);
    expect(SECRETS.filter((secret) => secret.personal).map((secret) => secret.id)).toEqual(['admiro', 'memoria']);
    expect(SECRETS.every((secret) => !secret.personal || (secret.personal.text?.trim().length ?? 0) > 20)).toBe(true);
    const surprise = SECRETS.find((secret) => secret.surprise)!;
    expect(surprise.image?.src).toBe('memories/album/lembranca-02.jpg');
    expect(surprise.body).toContain('Você é o meu lugar favorito.');
  });

  it('o último segredo é especial e usa o texto combinado', () => {
    expect(LAST_SECRET.title).toBe('Tem mais uma coisinha...');
    expect(LAST_SECRET.special).toBe(true);
    expect(LAST_SECRET.body[2]).toBe('O carinho que sinto por você.');
    expect(SECRETS.some((secret) => secret.special)).toBe(false);
  });

  it('os escondidinhos usam as mensagens combinadas', () => {
    expect(HIDDEN.map((item) => item.kind)).toEqual(['heart', 'star', 'key']);
    expect(HIDDEN[0]!.message).toBe('Você encontrou um carinho que estava escondidinho. ❤️');
    expect(HIDDEN[1]!.message).toBe('Se eu pudesse guardar uma coisa em um potinho, seria a sensação boa de estar com você.');
    expect(HIDDEN[2]!.message.length).toBeGreaterThan(10);
  });

  it('todo objeto tem um lugar no baú, dentro da área e longe do baú e dos vizinhos', () => {
    for (const id of IDS) expect(SPOTS[id]).toBeDefined();
    for (const layout of ['wide', 'tall'] as const) {
      const main = ALL.map((secret) => SPOTS[secret.id]![layout]);
      for (const [x, y] of [...main, ...HIDDEN.map((item) => SPOTS[item.id]![layout])]) {
        expect(x).toBeGreaterThanOrEqual(0);
        expect(x).toBeLessThanOrEqual(100);
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(100);
      }
      for (let i = 0; i < main.length; i++) {
        const [cx, cy] = CHEST_SPOT[layout];
        expect(Math.hypot(main[i]![0] - cx, main[i]![1] - cy)).toBeGreaterThan(24);
        for (let j = i + 1; j < main.length; j++) expect(Math.hypot(main[i]![0] - main[j]![0], main[i]![1] - main[j]![1])).toBeGreaterThan(18);
      }
    }
  });
});

describe('pixel art', () => {
  const kinds = ALL.map((secret) => secret.kind);
  const valid = (grid: readonly string[]) => {
    const width = grid[0]!.length;
    for (const row of grid) {
      expect(row).toHaveLength(width);
      for (const char of row) expect(char === '.' || char in PALETTE).toBe(true);
    }
  };

  it.each(kinds)('o objeto "%s" tem grades fechada e aberta válidas e diferentes', (kind: SecretKind) => {
    valid(objectGrid(kind, false));
    valid(objectGrid(kind, true));
    expect(objectGrid(kind, false).join('|')).not.toBe(objectGrid(kind, true).join('|'));
  });

  it('o baú central e os escondidinhos usam a paleta', () => {
    const chest = chestGrid();
    expect(chest).toHaveLength(CHEST.height);
    expect(chest.every((row) => row.length === CHEST.width)).toBe(true);
    valid(chest);
    for (const grid of Object.values(HIDDEN_GRIDS)) valid(grid);
  });
});

describe('progresso das descobertas', () => {
  it('começa vazio, marca uma vez só e guarda no navegador', () => {
    expect(store.countOf(IDS)).toBe(0);
    expect(store.mark('admiro')).toBe(true);
    expect(store.mark('admiro')).toBe(false);
    const again = new DiscoveryStore(storage.app('secret'), IDS);
    expect(again.isFound('admiro')).toBe(true);
    expect(again.countOf(IDS)).toBe(1);
  });

  it('ignora ids desconhecidos e dados corrompidos', () => {
    expect(store.mark('nao-existe')).toBe(false);
    storage.app('secret').set('descobertos', ['admiro', 42, 'fantasma']);
    expect(new DiscoveryStore(storage.app('secret'), IDS).countOf(IDS)).toBe(1);
    storage.app('secret').set('descobertos', { a: 1 });
    expect(new DiscoveryStore(storage.app('secret'), IDS).countOf(IDS)).toBe(0);
  });

  it('qualquer segredo abre em qualquer ordem, e o último não depende dos outros', () => {
    expect(store.mark(LAST_SECRET.id)).toBe(true);
    expect(store.countOf(SECRETS.map((secret) => secret.id))).toBe(0);
    for (const secret of [...SECRETS].reverse()) expect(store.mark(secret.id)).toBe(true);
  });
});

describe('o baú', () => {
  const build = () => {
    const onOpen = vi.fn();
    const chest = createChest({ secrets: SECRETS, last: LAST_SECRET, hidden: HIDDEN, store, onOpen });
    document.body.append(chest.element);
    return { chest, onOpen };
  };
  const object = (id: string) => document.querySelector<HTMLButtonElement>(`.sec-obj[data-secret-id="${id}"]`)!;

  it('mostra a apresentação, o baú, sete objetos e três escondidinhos', () => {
    build();
    expect(document.body.textContent).toContain('Shhhh... 🤫');
    expect(document.body.textContent).toContain('Cada descoberta guarda um pouquinho do meu carinho.');
    expect(document.querySelector('.sec-chest svg')).not.toBeNull();
    expect(document.querySelectorAll('.sec-obj')).toHaveLength(7);
    expect(document.querySelectorAll('.sec-hidden')).toHaveLength(3);
    expect(document.querySelector('.sec-progress span')?.textContent).toBe('0 de 6 segredos descobertos');
  });

  it('não mostra o conteúdo dos segredos no baú, e todos começam disponíveis', () => {
    build();
    expect(document.body.textContent).not.toContain('Prometo continuar cuidando');
    expect([...document.querySelectorAll<HTMLButtonElement>('.sec-obj')].every((button) => !button.disabled && button.classList.contains('is-new'))).toBe(true);
  });

  it('clicar em um objeto pede para abrir aquele segredo', () => {
    const { onOpen } = build();
    object('promessa').click();
    object('mais-uma').click();
    expect(onOpen.mock.calls).toEqual([['promessa'], ['mais-uma']]);
  });

  it('segredos descobertos aparecem abertos e marcados, os outros continuam fechados', () => {
    store.mark('futuro');
    build();
    expect(object('futuro').classList.contains('is-found')).toBe(true);
    expect(object('futuro').querySelector('.sec-obj__badge')).not.toBeNull();
    expect(object('futuro').getAttribute('aria-label')).toContain('Já descoberto');
    expect(object('promessa').classList.contains('is-new')).toBe(true);
    expect(object('promessa').getAttribute('aria-label')).toContain('Ainda fechado');
    expect(document.querySelector('.sec-progress')?.textContent).toContain('1 de 6');
  });

  it('com os seis encontrados, a caixinha final ganha brilho, mas já estava disponível', () => {
    build();
    expect(object('mais-uma').classList.contains('is-calling')).toBe(false);
    document.body.innerHTML = '';
    for (const secret of SECRETS) store.mark(secret.id);
    build();
    expect(object('mais-uma').classList.contains('is-calling')).toBe(true);
    expect(object('mais-uma').disabled).toBe(false);
  });

  it('os escondidinhos revelam a mensagem, guardam o achado e atualizam a contagem', () => {
    build();
    const count = document.querySelector<HTMLElement>('.sec-hiddencount')!;
    expect(count.hidden).toBe(true);
    const whisper = document.querySelector<HTMLElement>('.sec-whisper')!;
    expect(whisper.hidden).toBe(true);
    document.querySelector<HTMLButtonElement>('.sec-hidden--heart')!.click();
    expect(whisper.hidden).toBe(false);
    expect(whisper.textContent).toBe('Você encontrou um carinho que estava escondidinho. ❤️');
    expect(count.hidden).toBe(false);
    expect(count.textContent).toBe('1 escondidinho encontrado');
    document.querySelector<HTMLButtonElement>('.sec-hidden--star')!.click();
    expect(whisper.textContent).toContain('potinho');
    expect(count.textContent).toBe('2 escondidinhos encontrados');
    expect(store.isFound('escondido-estrela')).toBe(true);
    expect(document.querySelectorAll('.sec-hidden.is-found')).toHaveLength(2);
  });

  it('a chave aparece atrás do baú e revela uma mensagem', () => {
    build();
    const key = document.querySelector<HTMLButtonElement>('.sec-hidden--key')!;
    expect(key.compareDocumentPosition(document.querySelector('.sec-chest')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    key.click();
    expect(document.querySelector('.sec-whisper')?.textContent).toBe(HIDDEN[2]!.message);
  });
});

describe('uma descoberta', () => {
  const build = (secret: Secret, firstTime = true) => {
    const deps = { secret, firstTime, onBack: vi.fn(), onAnother: vi.fn(), onDesktop: vi.fn() };
    const reveal = createReveal(deps);
    document.body.append(reveal.element);
    return { reveal, ...deps };
  };
  const bySecret = (id: string) => ALL.find((secret) => secret.id === id)!;

  it('mostra título, descrição, todos os parágrafos e a ilustração aberta', () => {
    build(bySecret('futuro'));
    expect(document.querySelector('.sec-reveal__title')?.textContent).toBe('Um pedacinho do futuro');
    expect(document.querySelector('.sec-reveal__desc')?.textContent).toContain('tudo que ainda quero viver com você');
    expect(document.querySelectorAll('.sec-lines p')).toHaveLength(3);
    expect(document.querySelector('.sec-hero svg')).not.toBeNull();
    expect(document.querySelector('.sec-paper')?.classList.contains('is-folded')).toBe(false);
  });

  it('na primeira vez mostra "Segredo descoberto!", nas outras não', () => {
    build(bySecret('promessa'), true);
    expect(document.querySelector('.sec-badge')?.textContent).toContain('Segredo descoberto!');
    document.body.innerHTML = '';
    build(bySecret('promessa'), false);
    expect(document.querySelector('.sec-badge')).toBeNull();
  });

  it('sem texto, o espaço pessoal não aparece (o conteúdo já é o definitivo); com texto, vira citação', () => {
    const admiro = bySecret('admiro');
    build({ ...admiro, personal: { ...admiro.personal!, text: '' } });
    expect(document.querySelector('.sec-slot')).toBeNull();
    expect(document.querySelector('.sec-personal')).toBeNull();
    document.body.innerHTML = '';
    const filled: Secret = { ...bySecret('admiro'), personal: { label: 'E tem uma coisa em especial', hint: '', text: 'Exemplo de texto real.' } };
    build(filled);
    expect(document.querySelector('.sec-slot')).toBeNull();
    expect(document.querySelector('.sec-personal')?.textContent).toContain('Exemplo de texto real.');
  });

  it('a surpresa sem conteúdo mostra o espaço reservado; com foto mostra a foto e, se faltar o arquivo, volta ao espaço', () => {
    const emptySurprise: Secret = { ...bySecret('surpresa'), image: undefined, body: [] };
    build(emptySurprise);
    expect(document.querySelector('.sec-slot__title')?.textContent).toBe('Aqui entra a surpresa');
    document.body.innerHTML = '';
    build({ ...emptySurprise, image: { src: 'secret/foto.jpg', alt: 'Uma foto nossa' } });
    const img = document.querySelector<HTMLImageElement>('.sec-photo__img')!;
    expect(img.getAttribute('src')).toBe(`${import.meta.env.BASE_URL}secret/foto.jpg`);
    expect(img.getAttribute('alt')).toBe('Uma foto nossa');
    img.dispatchEvent(new Event('error'));
    expect(document.querySelector('.sec-photo')).toBeNull();
    expect(document.querySelector('.sec-slot')).not.toBeNull();
    document.body.innerHTML = '';
    build({ ...emptySurprise, body: ['Uma mensagem especial.'] });
    expect(document.querySelector('.sec-slot')).toBeNull();
    expect(document.querySelector('.sec-lines')?.textContent).toBe('Uma mensagem especial.');
  });

  it('o último segredo tem o texto combinado e visual próprio', () => {
    build(LAST_SECRET);
    expect(document.querySelector('.sec-paper')?.classList.contains('is-special')).toBe(true);
    expect([...document.querySelectorAll('.sec-lines p')].map((p) => p.textContent)).toEqual([...LAST_SECRET.body]);
  });

  it('oferece voltar ao baú (em cima e embaixo), descobrir outra coisinha e voltar ao desktop', () => {
    const { onBack, onAnother, onDesktop } = build(bySecret('futuro'));
    document.querySelector<HTMLButtonElement>('.sec-topback')!.click();
    document.querySelector<HTMLButtonElement>('.sec-back')!.click();
    document.querySelector<HTMLButtonElement>('.sec-another')!.click();
    document.querySelector<HTMLButtonElement>('.sec-desktop')!.click();
    expect(onBack).toHaveBeenCalledTimes(2);
    expect(onAnother).toHaveBeenCalledTimes(1);
    expect(onDesktop).toHaveBeenCalledTimes(1);
    expect(document.querySelector('.sec-back')?.textContent).toBe('Voltar ao baú');
    expect(document.querySelector('.sec-another')?.textContent).toBe('Descobrir outra coisinha');
    expect(document.querySelector('.sec-desktop')?.textContent).toBe('Voltar ao desktop');
  });

  it('o foco vai para o título', () => {
    const { reveal } = build(bySecret('futuro'));
    reveal.focus();
    expect(document.activeElement).toBe(document.querySelector('.sec-reveal__title'));
  });
});

describe('o app inteiro', () => {
  const mount = (shared?: StorageManager) => {
    const close = vi.fn();
    const services = { storage: shared ?? new StorageManager(null), audio: { play: vi.fn() }, notifications: { notify: vi.fn() } };
    const ctx = { appId: 'secret', services, window: { id: 'w', close, focus: vi.fn(), setTitle: vi.fn() } } as unknown as AppContext;
    const root = document.createElement('div');
    document.body.append(root);
    const instance = secretApp.mount!(root, ctx);
    return { root, close, services, instance };
  };

  it('é um app disponível, com o subtítulo certo', () => {
    expect(secretApp.id).toBe('secret');
    expect(secretApp.title).toBe('Secret');
    expect(secretApp.description).toBe('Nem tudo está à vista.');
    expect(secretApp.status).toBe('available');
    expect(secretApp.desktop).toBe(true);
  });

  it('os sete segredos abrem, voltam ao baú e ficam descobertos', () => {
    const { root } = mount();
    for (const secret of ALL) {
      root.querySelector<HTMLButtonElement>(`.sec-obj[data-secret-id="${secret.id}"]`)!.click();
      expect(root.querySelector('.sec-reveal__title')?.textContent).toBe(secret.title);
      expect(root.querySelector('.sec-badge')).not.toBeNull();
      root.querySelector<HTMLButtonElement>('.sec-back')!.click();
      expect(document.activeElement).toBe(root.querySelector(`.sec-obj[data-secret-id="${secret.id}"]`));
      expect(root.querySelector(`.sec-obj[data-secret-id="${secret.id}"]`)?.classList.contains('is-found')).toBe(true);
    }
    expect(root.querySelector('.sec-progress')?.textContent).toContain('6 de 6');
  });

  it('um segredo já descoberto abre de novo, sem a faixa de "descoberto"', () => {
    const { root } = mount();
    root.querySelector<HTMLButtonElement>('.sec-obj[data-secret-id="promessa"]')!.click();
    root.querySelector<HTMLButtonElement>('.sec-back')!.click();
    root.querySelector<HTMLButtonElement>('.sec-obj[data-secret-id="promessa"]')!.click();
    expect(root.querySelector('.sec-reveal__title')?.textContent).toBe('Uma promessa');
    expect(root.querySelector('.sec-badge')).toBeNull();
  });

  it('o progresso é preservado entre acessos', () => {
    const shared = new StorageManager(null);
    const first = mount(shared);
    first.root.querySelector<HTMLButtonElement>('.sec-obj[data-secret-id="admiro"]')!.click();
    first.root.querySelector<HTMLButtonElement>('.sec-back')!.click();
    first.root.querySelector<HTMLButtonElement>('.sec-hidden--star')!.click();
    if (first.instance && typeof first.instance === 'object') first.instance.destroy?.();
    document.body.innerHTML = '';
    const second = mount(shared);
    expect(second.root.querySelector('.sec-obj[data-secret-id="admiro"]')?.classList.contains('is-found')).toBe(true);
    expect(second.root.querySelector('.sec-hidden--star')?.classList.contains('is-found')).toBe(true);
    expect(second.root.querySelector('.sec-progress')?.textContent).toContain('1 de 6');
  });

  it('"Descobrir outra coisinha" leva a uma coisinha ainda fechada', () => {
    const { root } = mount();
    root.querySelector<HTMLButtonElement>('.sec-obj[data-secret-id="admiro"]')!.click();
    const seen = new Set(['admiro']);
    for (let i = 0; i < ALL.length - 1; i++) {
      const before = root.querySelector('.sec-reveal__title')?.textContent;
      root.querySelector<HTMLButtonElement>('.sec-another')!.click();
      const title = root.querySelector('.sec-reveal__title')?.textContent;
      expect(title).not.toBe(before);
      expect(root.querySelector('.sec-badge')).not.toBeNull();
      seen.add(title!);
    }
    expect(seen.size).toBe(ALL.length);
    // Tudo descoberto: ainda leva a outra, sem a faixa.
    root.querySelector<HTMLButtonElement>('.sec-another')!.click();
    expect(root.querySelector('.sec-badge')).toBeNull();
  });

  it('Esc volta ao baú e "Voltar ao desktop" fecha a janela', () => {
    const { root, close } = mount();
    root.querySelector<HTMLButtonElement>('.sec-obj[data-secret-id="futuro"]')!.click();
    root.querySelector('.sec-reveal')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(root.querySelector('.sec-home')).not.toBeNull();
    root.querySelector<HTMLButtonElement>('.sec-obj[data-secret-id="futuro"]')!.click();
    root.querySelector<HTMLButtonElement>('.sec-desktop')!.click();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('não usa notificações do desktop', () => {
    const { root, services } = mount();
    root.querySelector<HTMLButtonElement>('.sec-obj[data-secret-id="futuro"]')!.click();
    expect(services.notifications.notify).not.toHaveBeenCalled();
  });
});
