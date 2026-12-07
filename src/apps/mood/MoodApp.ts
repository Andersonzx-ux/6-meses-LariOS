import type { AppDefinition } from '../../types';
import { el } from '../../utils/dom';
import { createChoose, type ChooseHandle } from './Choose';
import { COMFORT_MESSAGES, COPY, FEELINGS, SURPRISE_MESSAGES } from './data';
import { createPicker, type Picker } from './picker';
import { createResponse, type ResponseHandle } from './Response';
import './mood.css';

const APP_ID = 'mood';

/**
 * Mood: "Como você está hoje?". Ela escolhe um sentimento e recebe uma mensagem de carinho.
 *
 * Privacidade: este app não usa o armazenamento do navegador. O sentimento escolhido existe
 * só enquanto a janela está aberta, não vira histórico, não aparece em notificações e não
 * sai do aparelho. Os textos e os desenhos ficam em `data.ts` e `art.ts`.
 */
export const moodApp: AppDefinition = {
  id: APP_ID,
  title: COPY.title,
  description: COPY.subtitle,
  icon: 'mood',
  status: 'available',
  desktop: true,
  menu: 'apps',
  singleInstance: true,
  window: { width: 700, height: 600, minWidth: 320, minHeight: 360 },
  mount(root, { services, window: win }) {
    const stage = el('div', { class: 'mood' });
    root.append(stage);

    // Sorteios só na memória, para não repetir a mesma frase em seguida.
    const surprises = createPicker(SURPRISE_MESSAGES);
    const comfort = new Map<string, Picker>();
    const comfortFor = (id: string, extras: readonly string[]): Picker => {
      let picker = comfort.get(id);
      if (!picker) {
        picker = createPicker([...extras, ...COMFORT_MESSAGES]);
        comfort.set(id, picker);
      }
      return picker;
    };

    let choose: ChooseHandle | null = null;
    let response: ResponseHandle | null = null;
    let screen: 'choose' | 'response' = 'choose';
    let current: string | null = null;

    const leave = (): void => {
      choose?.destroy();
      response?.destroy();
      choose = null;
      response = null;
    };

    const showChoose = (focusId: string | null = null): void => {
      leave();
      screen = 'choose';
      current = null;
      choose = createChoose({
        feelings: FEELINGS,
        onPick: showResponse,
        nextSurprise: () => {
          services.audio.play('notify');
          return surprises.next();
        },
      });
      choose.element.classList.add('is-entering');
      stage.replaceChildren(choose.element);
      root.scrollTop = 0;
      if (focusId) choose.focusFeeling(focusId);
    };

    function showResponse(id: string): void {
      const feeling = FEELINGS.find((item) => item.id === id);
      if (!feeling) return;
      leave();
      screen = 'response';
      current = id;
      response = createResponse({
        feeling,
        nextComfort: () => {
          services.audio.play('notify');
          return comfortFor(feeling.id, feeling.extras).next();
        },
        nextSurprise: () => {
          services.audio.play('notify');
          return surprises.next();
        },
        onBack: () => showChoose(id),
        onDesktop: () => win.close(),
      });
      stage.replaceChildren(response.element);
      root.scrollTop = 0;
      response.focus();
    }

    stage.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && screen === 'response') {
        event.stopPropagation();
        showChoose(current);
      }
    });

    showChoose();

    return { destroy: leave };
  },
};
