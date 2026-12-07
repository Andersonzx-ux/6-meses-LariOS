import type { AppDefinition } from '../../types';
import { el } from '../../utils/dom';
import { createAddDream } from './AddDream';
import { COPY } from './data';
import { createDetail, type DetailHandle } from './Detail';
import { createHome, type HomeHandle, type HomeView } from './Home';
import { createIntro, type IntroHandle } from './Intro';
import { DreamStore } from './store';
import './dreams.css';

const APP_ID = 'dreams';

/**
 * Dreams.exe: um céu estrelado onde cada estrela é um sonho para viver juntos.
 * Abre com uma introdução curta; depois mostra o Céu, os Cartões e Nosso Universo.
 * Os sonhos vêm de `data.ts`; o que a Lari faz com eles fica guardado no navegador.
 */
export const dreamsApp: AppDefinition = {
  id: APP_ID,
  title: COPY.title,
  description: COPY.subtitle,
  icon: 'dreams',
  status: 'available',
  desktop: true,
  menu: 'apps',
  singleInstance: true,
  window: { width: 720, height: 600, minWidth: 320, minHeight: 360 },
  mount(root, { services }) {
    const storage = services.storage.app(APP_ID);
    const store = new DreamStore(storage);
    const stage = el('div', { class: 'drm' });
    root.append(stage);

    let view: HomeView = { tab: 'ceu', filter: 'all' };
    let intro: IntroHandle | null = null;
    let home: HomeHandle | null = null;
    let detail: DetailHandle | null = null;
    /** Tela aberta agora, para o Esc saber o que fazer. */
    let screen: 'intro' | 'home' | 'detail' | 'add' = 'intro';
    let openId: string | null = null;
    let savedScroll = 0;

    const leave = (): void => {
      home?.destroy();
      detail?.destroy();
      home = null;
      detail = null;
    };

    const showHome = (focusId: string | null = null, newId: string | null = null): void => {
      leave();
      stage.classList.remove('is-intro');
      screen = 'home';
      openId = null;
      home = createHome({
        store,
        view,
        newId,
        onView: (next) => {
          view = next;
          savedScroll = 0;
          showHome();
        },
        onOpen: showDream,
        onAdd: showAdd,
      });
      home.element.classList.add('is-entering');
      stage.replaceChildren(home.element);
      root.scrollTop = newId ? 0 : savedScroll;
      if (focusId) home.focusDream(focusId);
    };

    function showDream(id: string): void {
      const dream = store.get(id);
      if (!dream) return;
      if (screen === 'home') savedScroll = root.scrollTop;
      leave();
      screen = 'detail';
      openId = id;
      detail = createDetail({
        dream,
        recollection: store.recollection(id),
        onBack: () => showHome(id),
        onWaiting: (waiting) => {
          const next = store.setWaiting(id, waiting);
          if (next?.status === 'waiting') services.audio.play('notify');
          return next;
        },
        onComplete: (input) => {
          const next = store.complete(id, input);
          if (next) services.audio.play('notify');
          return next;
        },
        onUndo: () => store.undoDone(id),
      });
      stage.replaceChildren(detail.element);
      root.scrollTop = 0;
      detail.focus();
    }

    function showAdd(): void {
      if (screen === 'home') savedScroll = root.scrollTop;
      leave();
      screen = 'add';
      const form = createAddDream({
        category: view.filter === 'all' ? undefined : view.filter,
        canAdd: store.canAdd(),
        onCancel: () => showHome(),
        onSave: (input) => {
          const created = store.add(input);
          if (!created) return;
          services.audio.play('notify');
          // O céu mostra todas as categorias, para a estrela nova aparecer.
          view = { tab: view.tab === 'cartoes' ? 'cartoes' : 'ceu', filter: 'all' };
          showHome(null, created.id);
        },
      });
      stage.replaceChildren(form.element);
      root.scrollTop = 0;
      form.focus();
    }

    stage.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape') return;
      if (screen === 'detail' || screen === 'add') {
        event.stopPropagation();
        showHome(openId);
      }
    });

    stage.classList.add('is-intro');
    intro = createIntro(storage.get<boolean>('introVista', false), () => {
      storage.set('introVista', true);
      intro?.destroy();
      showHome();
    });
    stage.append(intro.element);

    return {
      destroy: () => {
        intro?.destroy();
        leave();
      },
    };
  },
};
