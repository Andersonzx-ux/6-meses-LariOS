import type { AppDefinition } from '../../types';
import { el } from '../../utils/dom';
import { createPicker } from '../mood/picker';
import { createCover } from './Cover';
import { createContinues } from './Continues';
import { COPY } from './data';
import { createIndex } from './Index';
import { createIntro } from './Intro';
import { createAlbum, findEntry, indexInSequence, memoryPool, sequence, type Album, type PageRef } from './model';
import { createEntryPage } from './Page';
import './us.css';

const APP_ID = 'us';

type Direction = 'next' | 'prev' | 'jump';

/** Cria o app a partir de um álbum (por padrão, o de data.ts). Os testes usam isso com dados próprios. */
export function buildUsApp(album: Album = createAlbum()): AppDefinition {
  return {
    id: APP_ID,
    title: COPY.title,
    description: COPY.subtitle,
    icon: 'us',
    status: 'available',
    desktop: true,
    menu: 'apps',
    singleInstance: true,
    window: { width: 720, height: 620, minWidth: 320, minHeight: 360 },
    mount(root, { services, window: win }) {
      const storage = services.storage.app(APP_ID);
      const stage = el('div', { class: 'us' });
      root.append(stage);

      const pages = sequence(album);
      const pool = memoryPool(album);
      const randomPicker = createPicker(pool.map((entry) => entry.id));

      let current: PageRef = { type: 'cover' };
      let returnTo: PageRef = current;
      let screen: 'intro' | 'page' | 'index' = 'intro';
      let teardown: (() => void) | null = null;

      const mountScreen = (node: HTMLElement, focus: () => void, direction: Direction, destroy?: () => void): void => {
        teardown?.();
        teardown = destroy ?? null;
        node.classList.add(direction === 'next' ? 'is-turning-next' : direction === 'prev' ? 'is-turning-prev' : 'is-entering');
        stage.replaceChildren(node);
        root.scrollTop = 0;
        focus();
      };

      const step = (offset: number): void => {
        const at = indexInSequence(album, current);
        const target = pages[at + offset];
        if (at >= 0 && target) show(target, offset > 0 ? 'next' : 'prev');
      };

      const showIndex = (): void => {
        if (screen === 'page') returnTo = current;
        screen = 'index';
        const view = createIndex({ album, onOpen: (id) => show({ type: 'entry', id }, 'jump'), onClose: () => show(returnTo, 'jump') });
        mountScreen(view.element, () => view.focus(), 'jump');
      };

      const random = (): void => {
        const currentId = current.type === 'entry' ? current.id : null;
        let id = randomPicker.next();
        if (id === currentId && pool.length > 1) id = randomPicker.next();
        if (!id) return;
        services.audio.play('notify');
        show({ type: 'entry', id }, 'jump', true);
      };

      function show(ref: PageRef, direction: Direction = 'jump', banner = false): void {
        screen = 'page';
        current = ref;
        const canRandom = pool.length > 0;
        const common = { onIndex: showIndex, ...(canRandom ? { onRandom: random } : {}) };

        if (ref.type === 'cover') {
          const cover = createCover({ onOpen: () => step(1), onIndex: showIndex, onRandom: random, canRandom });
          mountScreen(cover.element, () => cover.focus(), direction, () => cover.destroy());
          return;
        }

        if (ref.type === 'continues') {
          const end = createContinues({ onPrev: () => step(-1), onCover: () => show({ type: 'cover' }, 'prev'), onDesktop: () => win.close(), onIndex: showIndex, ...(canRandom ? { onRandom: random } : {}) });
          mountScreen(end.element, () => end.focus(), direction);
          return;
        }

        const entry = findEntry(album, ref.id);
        if (!entry) {
          show({ type: 'cover' });
          return;
        }
        const inSequence = indexInSequence(album, ref) >= 0;
        const page = createEntryPage({
          entry,
          album,
          banner,
          bar: inSequence ? { ...common, onPrev: () => step(-1), onNext: () => step(1) } : { ...common, extra: { label: COPY.backToIndex, onClick: showIndex } },
          onJump: (id) => show({ type: 'entry', id }, 'jump'),
          onOpenApp: (app) => void services.apps.open(app),
          canOpenApp: (app) => services.apps.get(app)?.status === 'available',
        });
        mountScreen(page.element, () => page.focus(), direction, () => page.destroy());
      }

      stage.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && screen === 'index') {
          event.stopPropagation();
          show(returnTo, 'jump');
          return;
        }
        const target = event.target as HTMLElement | null;
        if (screen !== 'page' || target?.closest('dialog, input, textarea')) return;
        if (event.key === 'ArrowRight') step(1);
        else if (event.key === 'ArrowLeft') step(-1);
      });

      const intro = createIntro(storage.get<boolean>('introVista', false), () => {
        storage.set('introVista', true);
        stage.classList.remove('is-intro');
        show({ type: 'cover' }, 'jump');
      });
      stage.classList.add('is-intro');
      stage.append(intro.element);

      return {
        destroy: () => {
          intro.destroy();
          teardown?.();
        },
      };
    },
  };
}

/**
 * Us: "A nossa história". Um álbum que se folheia: capa, sete capítulos e um final aberto,
 * mais um índice com momentos avulsos. Todo o conteúdo fica em `data.ts`.
 */
export const usApp: AppDefinition = buildUsApp();
