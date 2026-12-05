import { SYSTEM_PHRASE } from '../../components/Boot/BootScreen';
import { icon } from '../../components/Icons/icons';
import type { AppDefinition } from '../../types';
import { el, svgToElement } from '../../utils/dom';
import './about.css';

export const aboutApp: AppDefinition = {
  id: 'about',
  title: 'Sobre o LariOS',
  description: 'Informações do sistema e janela de demonstração.',
  icon: 'about',
  status: 'available',
  desktop: true,
  menu: 'system',
  singleInstance: true,
  window: { width: 460, height: 440, minWidth: 320, minHeight: 360 },
  mount(root, { services }) {
    const openWindows = el('dd');
    const refresh = () => {
      const count = services.windows.list().length;
      openWindows.textContent = count === 1 ? '1 janela aberta' : `${count} janelas abertas`;
    };
    refresh();
    const off = services.windows.events.on('change', refresh);

    const rows: Array<[string, Node | string]> = [
      ['Sistema', 'LariOS Anniversary Edition'],
      ['Versão', '0.1.0 (Etapa 01: fundação)'],
      ['Armazenamento', services.storage.isPersistent ? 'LocalStorage deste navegador' : 'Somente nesta sessão'],
      ['Janelas', openWindows],
    ];

    const testButton = el('button', { class: 'btn', text: 'Abrir janela de teste', attrs: { type: 'button' } });
    testButton.addEventListener('click', () => services.apps.open('window-lab'));
    const notifyButton = el('button', { class: 'btn btn--primary', text: 'Testar notificação', attrs: { type: 'button' } });
    notifyButton.addEventListener('click', () =>
      services.notifications.notify({
        title: 'Tudo funcionando',
        message: 'As notificações do LariOS estão prontas para as próximas etapas.',
        icon: 'heart',
      }),
    );

    root.append(
      el(
        'div',
        { class: 'about' },
        el(
          'header',
          { class: 'about__hero' },
          el('span', { class: 'about__logo' }, svgToElement(icon('heart', 64))),
          el(
            'div',
            {},
            el('h3', { class: 'about__name', text: 'LariOS' }),
            el('p', { class: 'about__edition', text: 'Anniversary Edition' }),
          ),
        ),
        el('p', { class: 'about__phrase', text: `“${SYSTEM_PHRASE}”` }),
        el(
          'dl',
          { class: 'about__info' },
          ...rows.flatMap(([label, value]) => [
            el('dt', { text: label }),
            typeof value === 'string' ? el('dd', { text: value }) : value,
          ]),
        ),
        el('p', {
          class: 'about__note',
          text: 'Feito com carinho para a Lari. Os aplicativos chegam aos poucos.',
        }),
        el('div', { class: 'about__actions' }, testButton, notifyButton),
      ),
    );

    return { destroy: off };
  },
};
