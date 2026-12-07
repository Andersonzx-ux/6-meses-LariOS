import type { AppDefinition } from '../../types';
import { el } from '../../utils/dom';
import { createAlbum, type AlbumHandle } from './Album';
import { INTRO_LINES } from './data';
import { createIntro, type IntroHandle } from './Intro';
import { ShelfStore } from './store';
import './meu-lugar-favorito.css';

const APP_ID = 'meu-lugar-favorito';

/**
 * Meu Lugar Favorito: um pequeno álbum digital de uma lembrança.
 * Abre com uma introdução curta e depois mostra a fotografia, os textos e a estante
 * de lembranças guardadas. O conteúdo vem de `data.ts`.
 */
export const meuLugarFavoritoApp: AppDefinition = {
  id: APP_ID,
  title: 'Meu Lugar Favorito',
  description: 'Um cantinho só nosso.',
  icon: 'pin',
  status: 'available',
  desktop: true,
  menu: 'apps',
  singleInstance: true,
  window: { width: 680, height: 560, minWidth: 320, minHeight: 360 },
  mount(root, { services }) {
    const storage = services.storage.app(APP_ID);
    const store = new ShelfStore(storage);
    const stage = el('div', { class: 'mlf' });
    root.append(stage);

    let intro: IntroHandle | null = null;
    let album: AlbumHandle | null = null;

    const showAlbum = (): void => {
      storage.set('introVista', true);
      intro?.destroy();
      album = createAlbum({
        saved: store.list(),
        onSave: () => {
          const next = store.add();
          services.audio.play('notify');
          return next;
        },
      });
      album.element.classList.add('is-entering');
      stage.replaceChildren(album.element);
    };

    intro = createIntro(INTRO_LINES, storage.get<boolean>('introVista', false), showAlbum);
    stage.append(intro.element);

    return {
      destroy: () => {
        intro?.destroy();
        album?.destroy();
      },
    };
  },
};
