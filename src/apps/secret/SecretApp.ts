import type { AppDefinition } from '../../types';
import { el } from '../../utils/dom';
import { createChest, type ChestHandle } from './Chest';
import { COPY, HIDDEN, LAST_SECRET, SECRETS } from './data';
import { createReveal, type RevealHandle } from './Reveal';
import { DiscoveryStore } from './store';
import './secret.css';

const APP_ID = 'secret';

const ALL_SECRETS = [...SECRETS, LAST_SECRET];

/**
 * Secret: um baú de pequenas surpresas. A tela principal mostra o baú com os objetos secretos;
 * abrir um deles revela a mensagem. O que já foi descoberto fica guardado no navegador.
 * Os conteúdos ficam em `data.ts`.
 */
export const secretApp: AppDefinition = {
  id: APP_ID,
  title: COPY.title,
  description: COPY.subtitle,
  icon: 'lock',
  status: 'available',
  desktop: true,
  menu: 'apps',
  singleInstance: true,
  window: { width: 720, height: 600, minWidth: 320, minHeight: 360 },
  mount(root, { services, window: win }) {
    const store = new DiscoveryStore(services.storage.app(APP_ID), [...ALL_SECRETS.map((secret) => secret.id), ...HIDDEN.map((item) => item.id)]);
    const stage = el('div', { class: 'sec' });
    root.append(stage);

    let chest: ChestHandle | null = null;
    let reveal: RevealHandle | null = null;
    let openId: string | null = null;
    let savedScroll = 0;

    const leave = (): void => {
      chest?.destroy();
      reveal?.destroy();
      chest = null;
      reveal = null;
    };

    const showChest = (focusId: string | null = null): void => {
      leave();
      openId = null;
      chest = createChest({ secrets: SECRETS, last: LAST_SECRET, hidden: HIDDEN, store, onOpen: showSecret });
      chest.element.classList.add('is-entering');
      stage.replaceChildren(chest.element);
      root.scrollTop = savedScroll;
      if (focusId) chest.focusSecret(focusId);
    };

    /** Sugere uma coisinha ainda fechada; se tudo já foi descoberto, qualquer outra. */
    const pickAnother = (current: string): string => {
      const others = ALL_SECRETS.filter((secret) => secret.id !== current);
      const closed = others.filter((secret) => !store.isFound(secret.id));
      const pool = closed.length > 0 ? closed : others;
      return pool[Math.floor(Math.random() * pool.length)]!.id;
    };

    function showSecret(id: string): void {
      const secret = ALL_SECRETS.find((item) => item.id === id);
      if (!secret) return;
      if (!reveal) savedScroll = root.scrollTop;
      leave();
      const firstTime = store.mark(id);
      services.audio.play('notify');
      openId = id;
      reveal = createReveal({
        secret,
        firstTime,
        onBack: () => showChest(id),
        onAnother: () => showSecret(pickAnother(id)),
        onDesktop: () => win.close(),
      });
      stage.replaceChildren(reveal.element);
      root.scrollTop = 0;
      reveal.focus();
    }

    stage.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && openId) {
        event.stopPropagation();
        showChest(openId);
      }
    });

    showChest();

    return { destroy: leave };
  },
};
