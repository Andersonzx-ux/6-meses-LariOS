import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PALETTE } from '../../utils/pixel';
import type { AppContext } from '../../types';
import { ANIMATION_IDS, CHARACTER, characterGrid, FACE_IDS, SCENE, sceneArt } from './art';
import { createChoose } from './Choose';
import { COMFORT_MESSAGES, COPY, FEELINGS, SURPRISE_MESSAGES } from './data';
import { moodApp } from './MoodApp';
import { createPicker } from './picker';
import { createResponse } from './Response';

beforeEach(() => {
  document.body.innerHTML = '';
  localStorage.clear();
  // jsdom não tem animações: o app respeita "movimento reduzido" e pula os efeitos.
  document.documentElement.dataset.motion = 'reduce';
});

afterEach(() => {
  vi.useRealTimers();
});

describe('dados dos sentimentos', () => {
  it('tem os oito sentimentos combinados, com nome e descrição', () => {
    expect(FEELINGS.map((feeling) => [feeling.name, feeling.description])).toEqual([
      ['Feliz', 'Hoje o coração está sorrindo.'],
      ['Apaixonada', 'O coração está cheio de amor.'],
      ['Com saudade', 'Querendo um abraço daqueles.'],
      ['Cansadinha', 'Precisando descansar um pouquinho.'],
      ['Tristinha', 'Hoje não está sendo um dia tão bom.'],
      ['Ansiosa', 'Com a cabeça cheia de pensamentos.'],
      ['Precisando de carinho', 'Solicitação urgente de abraços.'],
      ['Quietinha', 'Só querendo ficar no próprio cantinho.'],
    ]);
    expect(new Set(FEELINGS.map((feeling) => feeling.id)).size).toBe(8);
  });

  it('cada sentimento tem mensagem própria, rosto e animação existentes', () => {
    const firstLines = new Set<string>();
    for (const feeling of FEELINGS) {
      expect(feeling.message.length).toBeGreaterThanOrEqual(3);
      expect(FACE_IDS).toContain(feeling.face);
      expect(ANIMATION_IDS).toContain(feeling.animation);
      expect(feeling.extras.length).toBeGreaterThan(0);
      const first = feeling.message[0];
      firstLines.add(typeof first === 'string' ? first : first!.list.join());
    }
    expect(firstLines.size).toBe(8);
  });

  it('os oito rostos e as oito animações são todos diferentes', () => {
    expect(new Set(FEELINGS.map((feeling) => feeling.face)).size).toBe(8);
    expect(new Set(FEELINGS.map((feeling) => feeling.animation)).size).toBe(8);
  });

  it('usa os textos combinados', () => {
    expect(COPY.subtitle).toBe('Como você está hoje?');
    expect(COPY.greeting).toBe('Oi, meu amor! ❤️');
    expect(COPY.intro[0]).toBe('Como está esse coração hoje?');
    expect(COPY.moreLove).toBe('Preciso de mais carinho.');
    expect(COPY.surprise).toBe('Uma surpresinha?');
    expect(COPY.another).toBe('Escolher outro sentimento');
    expect(COPY.toDesktop).toBe('Voltar para o desktop');
    expect(COPY.mainMessage).toBe('Você não precisa estar bem o tempo inteiro para continuar sendo amada.');
    expect(COPY.closing).toBe('Todos os seus sentimentos têm espaço aqui. Você é amada em todos eles.');
    expect(FEELINGS[0]!.message[0]).toBe('Ahhh, que bom saber disso, meu amor! ❤️');
    expect(FEELINGS[4]!.message.at(-1)).toBe('Um abraço bem apertadinho para você. ❤️');
    expect(FEELINGS[6]!.message[2]).toEqual({ list: ['Abraços apertadinhos.', 'Beijinhos na testa.', 'Cafuné.', 'Carinho sem limite.', 'Um pouquinho de atenção extra.'] });
  });

  it('as listas de carinho e de surpresinha têm os exemplos combinados', () => {
    expect(COMFORT_MESSAGES).toContain('Se eu pudesse, te colocaria no abraço mais apertadinho do mundo agora.');
    expect(COMFORT_MESSAGES).toContain('Um beijinho na testa, um abraço demorado e todo o meu amor para você.');
    expect(SURPRISE_MESSAGES).toContain('Você é meu pensamento favorito em muitos momentos do dia.');
    expect(SURPRISE_MESSAGES).toContain('Espero que você nunca esqueça o quanto merece ser feliz.');
    expect(COMFORT_MESSAGES.length).toBeGreaterThanOrEqual(4);
    expect(SURPRISE_MESSAGES.length).toBeGreaterThanOrEqual(4);
  });
});

describe('pixel art', () => {
  it.each(FACE_IDS)('o personagem "%s" tem grade 12x13 com cores da paleta', (face) => {
    const grid = characterGrid(face);
    expect(grid).toHaveLength(CHARACTER.height);
    for (const row of grid) {
      expect(row).toHaveLength(CHARACTER.width);
      for (const char of row) expect(char === '.' || char in PALETTE).toBe(true);
    }
  });

  it('cada rosto é diferente dos outros', () => {
    expect(new Set(FACE_IDS.map((face) => characterGrid(face).join('|'))).size).toBe(FACE_IDS.length);
  });

  it.each(ANIMATION_IDS)('a animação "%s" cabe na cena e usa a paleta', (id) => {
    const art = sceneArt(id);
    expect(art.characterX).toBeGreaterThanOrEqual(0);
    expect(art.characterX + CHARACTER.width).toBeLessThanOrEqual(SCENE.width);
    expect(art.characterY + CHARACTER.height).toBeLessThanOrEqual(SCENE.height);
    expect(art.characterMotion).toMatch(/^m-/);
    for (const prop of art.props) {
      const width = prop.grid[0]!.length;
      expect(prop.grid.every((row) => row.length === width)).toBe(true);
      for (const row of prop.grid) for (const char of row) expect(char === '.' || char in PALETTE).toBe(true);
      expect(prop.x).toBeGreaterThanOrEqual(0);
      expect(prop.x + width).toBeLessThanOrEqual(SCENE.width);
      expect(prop.y).toBeGreaterThanOrEqual(0);
      expect(prop.y + prop.grid.length).toBeLessThanOrEqual(SCENE.height);
      expect(prop.motion).toMatch(/^m-/);
    }
  });
});

describe('sorteio de mensagens', () => {
  const seeded = (): (() => number) => {
    let seed = 42;
    return () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
  };

  it('nunca repete a mesma seguida e mostra todas antes de repetir', () => {
    const pool = ['a', 'b', 'c', 'd'];
    const picker = createPicker(pool, seeded());
    const drawn = Array.from({ length: 40 }, () => picker.next());
    for (let i = 1; i < drawn.length; i++) expect(drawn[i]).not.toBe(drawn[i - 1]);
    for (let round = 0; round < 10; round++) expect(new Set(drawn.slice(round * 4, round * 4 + 4))).toEqual(new Set(pool));
  });

  it('funciona com uma só mensagem e com lista vazia', () => {
    expect(createPicker(['só uma']).next()).toBe('só uma');
    expect(createPicker([]).next()).toBe('');
  });
});

describe('cartões de sentimentos', () => {
  const build = () => {
    const onPick = vi.fn();
    const nextSurprise = vi.fn(() => 'Uma surpresa!');
    const choose = createChoose({ feelings: FEELINGS, onPick, nextSurprise });
    document.body.append(choose.element);
    return { choose, onPick, nextSurprise };
  };
  const cards = () => [...document.querySelectorAll<HTMLButtonElement>('.mood-card')];

  it('mostra a abertura e os oito cartões com personagem, nome e descrição', () => {
    build();
    expect(document.body.textContent).toContain('Oi, meu amor! ❤️');
    expect(document.body.textContent).toContain('Seja qual for o sentimento, preparei um carinho para você.');
    expect(cards()).toHaveLength(8);
    expect(cards()[4]!.textContent).toContain('Tristinha');
    expect(cards()[4]!.textContent).toContain('Hoje não está sendo um dia tão bom.');
    expect(cards()[4]!.getAttribute('aria-label')).toBe('Tristinha. Hoje não está sendo um dia tão bom.');
    expect(cards().every((card) => card.querySelector('svg') !== null)).toBe(true);
    expect(document.querySelector('.mood-closing')?.textContent).toBe(COPY.closing);
  });

  it('com movimento reduzido, escolher abre a resposta na hora', () => {
    const { onPick } = build();
    cards()[2]!.click();
    expect(onPick).toHaveBeenCalledWith('saudade');
  });

  it('com movimento normal, o cartão ganha destaque e a resposta abre depois da animação, uma vez só', () => {
    document.documentElement.dataset.motion = 'full';
    vi.useFakeTimers();
    const { onPick } = build();
    cards()[0]!.click();
    cards()[1]!.click();
    expect(document.querySelector('.mood-choose')?.classList.contains('is-choosing')).toBe(true);
    expect(cards()[0]!.classList.contains('is-picked')).toBe(true);
    expect(cards()[1]!.disabled).toBe(true);
    expect(document.querySelector('[data-feeling-id="feliz"] .mood-scene')?.classList.contains('is-live')).toBe(true);
    expect(onPick).not.toHaveBeenCalled();
    vi.advanceTimersByTime(900);
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith('feliz');
  });

  it('"Uma surpresinha?" mostra uma mensagem num único bilhete', () => {
    const { nextSurprise } = build();
    const note = document.querySelector<HTMLElement>('.mood-note')!;
    expect(note.hidden).toBe(true);
    document.querySelector<HTMLButtonElement>('.mood-surprise')!.click();
    document.querySelector<HTMLButtonElement>('.mood-surprise')!.click();
    expect(nextSurprise).toHaveBeenCalledTimes(2);
    expect(note.hidden).toBe(false);
    expect(document.querySelectorAll('.mood-note')).toHaveLength(1);
    expect(note.textContent).toContain('Uma surpresa!');
  });
});

describe('área de acolhimento', () => {
  const build = (index: number) => {
    let n = 0;
    const deps = {
      feeling: FEELINGS[index]!,
      nextComfort: vi.fn(() => `carinho ${++n}`),
      nextSurprise: vi.fn(() => 'surpresa'),
      onBack: vi.fn(),
      onDesktop: vi.fn(),
    };
    const response = createResponse(deps);
    document.body.append(response.element);
    return { response, ...deps };
  };

  it('mostra o nome, a ilustração e todos os parágrafos da mensagem', () => {
    build(5);
    expect(document.querySelector('.mood-response__name')?.textContent).toBe('Ansiosa');
    expect(document.querySelector('.mood-scene')).not.toBeNull();
    const paragraphs = [...document.querySelectorAll('.mood-message__p')].map((p) => p.textContent);
    expect(paragraphs[0]).toBe('Respira um pouquinho, meu amor.');
    expect(paragraphs.at(-1)).toBe('Vai ficar tudo bem um passo de cada vez.');
    expect(document.querySelector('.mood-main-message')?.textContent).toBe(COPY.mainMessage);
  });

  it('a mensagem de "Precisando de carinho" mostra a lista de pedidos', () => {
    build(6);
    expect([...document.querySelectorAll('.mood-message__list li')].map((li) => li.textContent)).toEqual([
      'Abraços apertadinhos.',
      'Beijinhos na testa.',
      'Cafuné.',
      'Carinho sem limite.',
      'Um pouquinho de atenção extra.',
    ]);
  });

  it('"Preciso de mais carinho." mostra uma segunda mensagem e troca a cada clique, sem empilhar', () => {
    const { nextComfort } = build(0);
    const note = document.querySelector<HTMLElement>('.mood-note')!;
    expect(note.hidden).toBe(true);
    document.querySelector<HTMLButtonElement>('.mood-more')!.click();
    expect(note.textContent).toContain('carinho 1');
    document.querySelector<HTMLButtonElement>('.mood-more')!.click();
    expect(note.textContent).toContain('carinho 2');
    expect(note.textContent).not.toContain('carinho 1');
    expect(nextComfort).toHaveBeenCalledTimes(2);
    expect(document.querySelectorAll('.mood-note')).toHaveLength(1);
  });

  it('"Uma surpresinha?" mostra uma mensagem de surpresa', () => {
    build(0);
    document.querySelector<HTMLButtonElement>('.mood-surprise')!.click();
    expect(document.querySelector('.mood-note')?.textContent).toContain('surpresa');
    expect(document.querySelector('.mood-note__label')?.textContent).toBe('Surpresinha');
  });

  it('oferece voltar à seleção (em cima e embaixo) e voltar para o desktop', () => {
    const { onBack, onDesktop } = build(0);
    document.querySelector<HTMLButtonElement>('.mood-back')!.click();
    document.querySelector<HTMLButtonElement>('.mood-another')!.click();
    document.querySelector<HTMLButtonElement>('.mood-desktop')!.click();
    expect(onBack).toHaveBeenCalledTimes(2);
    expect(onDesktop).toHaveBeenCalledTimes(1);
  });

  it('o foco vai para o nome do sentimento', () => {
    const { response } = build(0);
    response.focus();
    expect(document.activeElement).toBe(document.querySelector('.mood-response__name'));
  });
});

describe('o app inteiro e a privacidade', () => {
  const mount = () => {
    const notify = vi.fn();
    const play = vi.fn();
    const close = vi.fn();
    const storageApp = vi.fn(() => {
      throw new Error('O Mood não pode usar o armazenamento');
    });
    const ctx = {
      appId: 'mood',
      services: { storage: { app: storageApp }, notifications: { notify }, audio: { play } },
      window: { id: 'w', close, focus: vi.fn(), setTitle: vi.fn() },
    } as unknown as AppContext;
    const root = document.createElement('div');
    document.body.append(root);
    const instance = moodApp.mount!(root, ctx);
    return { root, instance, notify, play, close, storageApp };
  };

  it('é um app disponível, com ícone e subtítulo certos', () => {
    expect(moodApp.id).toBe('mood');
    expect(moodApp.title).toBe('Mood');
    expect(moodApp.description).toBe('Como você está hoje?');
    expect(moodApp.status).toBe('available');
    expect(moodApp.desktop).toBe(true);
  });

  it('todos os oito sentimentos abrem sua própria resposta e dá para voltar', () => {
    const { root } = mount();
    for (const feeling of FEELINGS) {
      root.querySelector<HTMLButtonElement>(`.mood-card[data-feeling-id="${feeling.id}"]`)!.click();
      expect(root.querySelector('.mood-response__name')?.textContent).toBe(feeling.name);
      expect(root.querySelector('.mood-response')).not.toBeNull();
      root.querySelector<HTMLButtonElement>('.mood-another')!.click();
      expect(root.querySelectorAll('.mood-card')).toHaveLength(8);
      expect(document.activeElement).toBe(root.querySelector(`.mood-card[data-feeling-id="${feeling.id}"]`));
    }
  });

  it('Esc volta à seleção e "Voltar para o desktop" fecha a janela', () => {
    const { root, close } = mount();
    root.querySelector<HTMLButtonElement>('.mood-card')!.click();
    root.querySelector('.mood-response')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(root.querySelector('.mood-choose')).not.toBeNull();
    root.querySelector<HTMLButtonElement>('.mood-card')!.click();
    root.querySelector<HTMLButtonElement>('.mood-desktop')!.click();
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('nunca usa o armazenamento, não grava nada e não manda notificações', () => {
    const before = Object.keys(localStorage).sort();
    const { root, notify, storageApp, instance } = mount();
    for (const feeling of FEELINGS) {
      root.querySelector<HTMLButtonElement>(`.mood-card[data-feeling-id="${feeling.id}"]`)!.click();
      root.querySelector<HTMLButtonElement>('.mood-more')!.click();
      root.querySelector<HTMLButtonElement>('.mood-surprise')!.click();
      root.querySelector<HTMLButtonElement>('.mood-another')!.click();
    }
    root.querySelector<HTMLButtonElement>('.mood-surprise')!.click();
    expect(storageApp).not.toHaveBeenCalled();
    expect(notify).not.toHaveBeenCalled();
    expect(Object.keys(localStorage).sort()).toEqual(before);
    expect(Object.keys(sessionStorage)).toEqual([]);
    if (instance && typeof instance === 'object') instance.destroy?.();
  });

  it('ao reabrir, nada do sentimento anterior aparece', () => {
    const first = mount();
    first.root.querySelector<HTMLButtonElement>('.mood-card[data-feeling-id="tristinha"]')!.click();
    if (first.instance && typeof first.instance === 'object') first.instance.destroy?.();
    document.body.innerHTML = '';
    const second = mount();
    expect(second.root.querySelector('.mood-choose')).not.toBeNull();
    expect(second.root.querySelector('.is-picked')).toBeNull();
    expect(second.root.querySelector('.mood-response')).toBeNull();
  });
});
