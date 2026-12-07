import type { AppDefinition } from '../../types';
import { el } from '../../utils/dom';
import { COPY, LETTERS } from './data';
import { createLetterView, type LetterViewHandle } from './LetterView';
import { createMailbox, type MailboxHandle } from './Mailbox';
import { MailboxStore } from './store';
import './correio.css';

const APP_ID = 'correio';

/**
 * Correio: uma pequena caixa de cartas. A tela principal mostra os envelopes e, ao abrir um,
 * a carta ocupa o lugar da caixa. Os textos ficam em `data.ts`; o estado (lidas e favoritas)
 * é guardado no navegador.
 */
export const correioApp: AppDefinition = {
  id: APP_ID,
  title: COPY.title,
  description: COPY.subtitle,
  icon: 'mail',
  status: 'available',
  desktop: true,
  menu: 'apps',
  singleInstance: true,
  window: { width: 700, height: 580, minWidth: 320, minHeight: 360 },
  mount(root, { services }) {
    const store = new MailboxStore(
      services.storage.app(APP_ID),
      LETTERS.map((letter) => letter.id),
    );
    const stage = el('div', { class: 'cor' });
    root.append(stage);

    let mailbox: MailboxHandle;
    let letterView: LetterViewHandle | null = null;
    let openId: string | null = null;

    const showMailbox = (focusId: string | null): void => {
      letterView?.destroy();
      letterView = null;
      openId = null;
      mailbox.refresh();
      stage.replaceChildren(mailbox.element);
      mailbox.element.classList.add('is-entering');
      root.scrollTop = 0;
      if (focusId) mailbox.focusLetter(focusId);
    };

    const showLetter = (id: string): void => {
      const letter = LETTERS.find((item) => item.id === id);
      if (!letter) return;
      store.markRead(id);
      services.audio.play('notify');
      openId = id;
      letterView = createLetterView({
        letter,
        favorite: store.isFavorite(id),
        onBack: () => showMailbox(id),
        onToggleFavorite: () => {
          const now = store.toggleFavorite(id);
          if (now) services.audio.play('notify');
          return now;
        },
      });
      stage.replaceChildren(letterView.element);
      root.scrollTop = 0;
      letterView.focus();
    };

    mailbox = createMailbox({ letters: LETTERS, store, onOpen: showLetter });
    stage.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && openId) {
        event.stopPropagation();
        showMailbox(openId);
      }
    });
    showMailbox(null);

    return { destroy: () => letterView?.destroy() };
  },
};
