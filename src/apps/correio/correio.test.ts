import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StorageManager } from '../../core/StorageManager';
import { PALETTE, type PixelGrid } from '../../utils/pixel';
import { CATEGORY_LABEL, COPY, LETTERS, PROVISIONAL, SENDER_NAME } from './data';
import { closedEnvelope, ENVELOPE_CLOSED, ENVELOPE_OPEN, envelopeSvg, openEnvelope, STAMP_NAMES } from './envelope';
import { createLetterView, paragraph } from './LetterView';
import { createMailbox } from './Mailbox';
import { MailboxStore } from './store';

const ids = LETTERS.map((letter) => letter.id);
let storage: StorageManager;
let store: MailboxStore;

beforeEach(() => {
  document.body.innerHTML = '';
  // jsdom não tem animações: o app respeita "movimento reduzido" e pula os efeitos.
  document.documentElement.dataset.motion = 'reduce';
  storage = new StorageManager(null);
  store = new MailboxStore(storage.app('correio'), ids);
});

describe('dados das cartas', () => {
  it('tem as seis cartas combinadas, com ids únicos', () => {
    expect(LETTERS).toHaveLength(6);
    expect(new Set(ids).size).toBe(6);
    expect(LETTERS.map((letter) => letter.title)).toEqual([
      'Para quando sentir saudade',
      'Para quando o dia não estiver bom',
      'Para quando duvidar do quanto é amada',
      'Para quando quiser sorrir',
      'Uma carta sem motivo',
      'Uma carta para o nosso futuro',
    ]);
  });

  it('cada carta tem todos os campos e uma categoria conhecida', () => {
    for (const letter of LETTERS) {
      expect(letter.description.length).toBeGreaterThan(5);
      expect(letter.body.length).toBeGreaterThan(0);
      expect(letter.body.every((paragraph) => paragraph.trim().length > 0)).toBe(true);
      expect(letter.signature.closing.length).toBeGreaterThan(0);
      expect(STAMP_NAMES).toContain(letter.stamp);
      expect(CATEGORY_LABEL[letter.category]).toBeTruthy();
    }
  });

  it('os selos são todos diferentes', () => {
    expect(new Set(LETTERS.map((letter) => letter.stamp)).size).toBe(LETTERS.length);
  });

  it('não inventa nome de quem assina', () => {
    expect(SENDER_NAME).toBe('');
  });

  it('as cartas são as definitivas, sem selo de provisório', () => {
    expect(PROVISIONAL).toBe(false);
  });

  it('trechos entre asteriscos duplos aparecem em negrito, sem mostrar os asteriscos', () => {
    const p = paragraph('Antes **no meio** depois ❤️');
    expect(p.textContent).toBe('Antes no meio depois ❤️');
    expect(p.querySelector('strong')?.textContent).toBe('no meio');
    expect(paragraph('Sem destaque.').querySelector('strong')).toBeNull();
    const all = LETTERS.flatMap((letter) => letter.body.map(paragraph));
    expect(all.some((el) => el.textContent?.includes('**'))).toBe(false);
  });
  it('textos-base usam as frases combinadas', () => {
    expect(COPY.greeting).toBe('Oi, meu amor.');
    expect(COPY.subtitle).toBe('Mensagens guardadas com carinho.');
    expect(COPY.favoriteMessage).toBe('Essa cartinha agora tem um lugar especial.');
    expect(LETTERS[0]!.body[1]).toMatch(/^Se você está lendo isso, é porque a saudade bateu/);
    expect(LETTERS[3]!.signature.closing).toMatch(/^Assinado: seu palhaço particular/);
    expect(LETTERS[5]!.signature.closing).toBe('Com todo o amor do seu futuro marido.');
  });
});

describe('pixel art dos envelopes', () => {
  const valid = (grid: PixelGrid, width: number, height: number) => {
    expect(grid).toHaveLength(height);
    for (const row of grid) {
      expect(row).toHaveLength(width);
      for (const char of row) expect(char === '.' || char in PALETTE).toBe(true);
    }
  };

  it.each(STAMP_NAMES)('envelope fechado "%s" tem grade completa e usa a paleta', (name) => {
    valid(closedEnvelope(name), ENVELOPE_CLOSED.width, ENVELOPE_CLOSED.height);
  });

  it('envelope aberto tem grade completa e usa a paleta', () => {
    valid(openEnvelope(), ENVELOPE_OPEN.width, ENVELOPE_OPEN.height);
  });

  it('tem o coração vermelho no fechamento e gera SVG nítido', () => {
    expect(closedEnvelope('moon')[8]).toContain('R');
    const svg = envelopeSvg('closed', 'star', 84);
    expect(svg).toContain('crispEdges');
    expect(svg).toContain('width="84"');
  });
});

describe('estado das cartas', () => {
  it('começa tudo por ler e sem favoritas', () => {
    expect(store.readCount()).toBe(0);
    expect(store.favoriteCount()).toBe(0);
    expect(ids.some((id) => store.isRead(id) || store.isFavorite(id))).toBe(false);
  });

  it('marca como lida uma vez só e guarda no navegador', () => {
    expect(store.markRead('saudade')).toBe(true);
    expect(store.markRead('saudade')).toBe(false);
    const again = new MailboxStore(storage.app('correio'), ids);
    expect(again.isRead('saudade')).toBe(true);
    expect(again.readCount()).toBe(1);
  });

  it('alterna o coração e preserva depois de recarregar', () => {
    expect(store.toggleFavorite('amada')).toBe(true);
    expect(new MailboxStore(storage.app('correio'), ids).isFavorite('amada')).toBe(true);
    expect(store.toggleFavorite('amada')).toBe(false);
    expect(new MailboxStore(storage.app('correio'), ids).isFavorite('amada')).toBe(false);
  });

  it('ignora ids desconhecidos e dados corrompidos', () => {
    expect(store.markRead('nao-existe')).toBe(false);
    expect(store.toggleFavorite('nao-existe')).toBe(false);
    storage.app('correio').set('lidas', { a: 1 });
    storage.app('correio').set('favoritas', ['saudade', 42, 'fantasma']);
    const broken = new MailboxStore(storage.app('correio'), ids);
    expect(broken.readCount()).toBe(0);
    expect(broken.favoriteCount()).toBe(1);
  });

  it('ler uma carta não é obrigatório em ordem: qualquer uma abre', () => {
    for (const id of [...ids].reverse()) expect(store.markRead(id)).toBe(true);
    expect(store.readCount()).toBe(ids.length);
  });
});

describe('caixa de correspondências', () => {
  const build = () => {
    const onOpen = vi.fn();
    const mailbox = createMailbox({ letters: LETTERS, store, onOpen });
    document.body.append(mailbox.element);
    return { mailbox, onOpen };
  };
  const cards = () => [...document.querySelectorAll<HTMLButtonElement>('.cor-card')];

  it('mostra a apresentação e um envelope por carta, sem o texto das cartas', () => {
    build();
    expect(document.body.textContent).toContain('Oi, meu amor.');
    expect(document.body.textContent).toContain('Escolha a que seu coração estiver precisando.');
    expect(cards()).toHaveLength(6);
    expect(cards()[0]!.textContent).toContain('Para quando sentir saudade');
    expect(cards()[0]!.textContent).toContain('Quando a distância apertar um pouquinho.');
    expect(document.body.textContent).not.toContain('abraço bem apertado, encher você de beijinhos');
  });

  it('todas as cartas começam disponíveis e "novas"', () => {
    build();
    expect(cards().every((card) => !card.disabled && card.classList.contains('is-new'))).toBe(true);
    expect(document.querySelector('.cor-progress')?.textContent).toBe('0 de 6 cartas lidas');
  });

  it('clicar em um envelope pede para abrir aquela carta', () => {
    const { onOpen } = build();
    cards()[3]!.click();
    expect(onOpen).toHaveBeenCalledWith('sorrir');
  });

  it('cartas lidas e favoritas ficam identificadas depois de atualizar', () => {
    const { mailbox } = build();
    store.markRead('saudade');
    store.toggleFavorite('futuro');
    mailbox.refresh();
    expect(cards()[0]!.classList.contains('is-read')).toBe(true);
    expect(cards()[0]!.getAttribute('aria-label')).toContain('Já lida');
    expect(cards()[1]!.classList.contains('is-new')).toBe(true);
    expect(cards()[5]!.classList.contains('is-favorite')).toBe(true);
    expect(cards()[5]!.getAttribute('aria-label')).toContain('Guardada no coração');
    expect(document.querySelector('.cor-progress')?.textContent).toBe('1 de 6 cartas lidas');
  });

  it('o filtro de favoritas mostra só as guardadas e tem estado vazio', () => {
    const { mailbox } = build();
    const tab = (name: string) => document.querySelector<HTMLButtonElement>(`.cor-tab[data-filter="${name}"]`)!;
    tab('favorites').click();
    expect(cards()).toHaveLength(0);
    expect(document.querySelector('.cor-empty')?.textContent).toContain(COPY.emptyFavoritesTitle);
    store.toggleFavorite('amada');
    store.toggleFavorite('sem-motivo');
    mailbox.refresh();
    expect(cards().map((card) => card.dataset.letterId)).toEqual(['amada', 'sem-motivo']);
    expect(tab('favorites').getAttribute('aria-pressed')).toBe('true');
    expect(tab('favorites').textContent).toContain('2');
    tab('all').click();
    expect(cards()).toHaveLength(6);
  });

  it('devolve o foco ao envelope da carta', () => {
    const { mailbox } = build();
    mailbox.focusLetter('mood-que-nao-existe');
    mailbox.focusLetter('dia-ruim');
    expect(document.activeElement).toBe(cards()[1]);
  });
});

describe('carta aberta', () => {
  const build = (favorite = false) => {
    const onBack = vi.fn();
    const onToggleFavorite = vi.fn(() => !favorite);
    const view = createLetterView({ letter: LETTERS[0]!, favorite, onBack, onToggleFavorite });
    document.body.append(view.element);
    return { view, onBack, onToggleFavorite };
  };

  it('mostra título, parágrafos e assinatura', () => {
    build();
    expect(document.querySelector('.cor-letter__title')?.textContent).toBe('Para quando sentir saudade');
    expect(document.querySelectorAll('.cor-letter__body p')).toHaveLength(LETTERS[0]!.body.length);
    expect(document.querySelector('.cor-signature__closing')?.textContent).toBe('Com amor, do seu menino.');
    expect(document.querySelector('.cor-signature__name')).toBeNull();
  });

  it('com movimento reduzido a carta já aparece aberta, sem esperar animação', () => {
    build();
    expect(document.querySelector('.cor-paper')?.classList.contains('is-folded')).toBe(false);
    expect(document.querySelector('.cor-actions')?.classList.contains('is-waiting')).toBe(false);
  });

  it('os dois botões de fechar voltam para a caixa', () => {
    const { onBack } = build();
    document.querySelector<HTMLButtonElement>('.cor-back')!.click();
    document.querySelector<HTMLButtonElement>('.cor-close')!.click();
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it('"Guardar no coração" alterna o estado e mostra a mensagem especial', () => {
    const { onToggleFavorite } = build(false);
    const button = document.querySelector<HTMLButtonElement>('.cor-fav')!;
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.textContent).toContain('Guardar no coração');
    expect(document.querySelector<HTMLElement>('.cor-bubble')!.hidden).toBe(true);
    button.click();
    expect(onToggleFavorite).toHaveBeenCalledTimes(1);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.textContent).toContain('Guardada no coração');
    expect(document.querySelector<HTMLElement>('.cor-bubble')!.hidden).toBe(false);
    expect(document.querySelector('.cor-bubble')?.textContent).toBe('Essa cartinha agora tem um lugar especial.');
  });

  it('carta que já estava no coração abre marcada, e desmarcar esconde a mensagem', () => {
    build(true);
    const button = document.querySelector<HTMLButtonElement>('.cor-fav')!;
    expect(button.getAttribute('aria-pressed')).toBe('true');
    button.click();
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(document.querySelector('.cor-status')?.textContent).toBe('Carta tirada do coração.');
  });

  it('leva o foco para o título', () => {
    const { view } = build();
    view.focus();
    expect(document.activeElement).toBe(document.querySelector('.cor-letter__title'));
  });
});
