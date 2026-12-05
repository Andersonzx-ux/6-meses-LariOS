import type { AppDefinition, WindowState } from '../../types';
import { el } from '../../utils/dom';
import './window-lab.css';

let counter = 0;

/** Janela de demonstração: mostra o estado do WindowManager em tempo real. */
export const windowLabApp: AppDefinition = {
  id: 'window-lab',
  title: 'Teste de janelas',
  description: 'Abre várias janelas para testar foco, minimizar e maximizar.',
  icon: 'window',
  status: 'available',
  menu: 'system',
  window: { width: 420, height: 340, minWidth: 300, minHeight: 240 },
  mount(root, { services, window: handle }) {
    const number = ++counter;
    handle.setTitle(`Teste de janelas ${number}`);

    const list = el('ul', { class: 'lab__list' });
    const render = () => {
      const windows = services.windows.list();
      const activeId = services.windows.getActiveId();
      list.replaceChildren(
        ...windows.map((state: WindowState) => {
          const status = state.minimized ? 'minimizada' : state.id === activeId ? 'ativa' : 'aberta';
          const flags = [status, state.maximized ? 'maximizada' : null].filter(Boolean).join(', ');
          return el(
            'li',
            { class: `lab__item${state.id === handle.id ? ' is-self' : ''}` },
            el('span', { class: 'lab__title', text: state.title }),
            el('span', { class: 'lab__state', text: `${flags} · z ${state.z}` }),
          );
        }),
      );
    };
    render();
    const off = services.windows.events.on('change', render);

    const another = el('button', { class: 'btn', text: 'Abrir outra janela', attrs: { type: 'button' } });
    another.addEventListener('click', () => services.apps.open('window-lab'));
    const closeApp = el('button', { class: 'btn', text: 'Fechar esta janela', attrs: { type: 'button' } });
    closeApp.addEventListener('click', () => handle.close());

    root.append(
      el(
        'div',
        { class: 'lab' },
        el('p', {
          class: 'lab__intro',
          text: 'Arraste pela barra de título, minimize, maximize e alterne entre as janelas pela barra de tarefas.',
        }),
        list,
        el('div', { class: 'lab__actions' }, another, closeApp),
      ),
    );
    return { destroy: off };
  },
};
