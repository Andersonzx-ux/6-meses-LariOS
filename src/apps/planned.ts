import type { AppDefinition } from '../types';

/**
 * Aplicativos das próximas etapas. Estão registrados só como atalhos:
 * sem `mount`, o AppManager avisa que ainda não estão disponíveis.
 * Para implementar um deles, troque `status` por 'available' e adicione `mount`.
 */
export const PLANNED_APPS: readonly AppDefinition[] = [
  {
    id: 'meu-lugar-favorito',
    title: 'Meu Lugar Favorito',
    description: 'Um cantinho só nosso.',
    icon: 'pin',
    status: 'planned',
    desktop: true,
    menu: 'apps',
  },
  {
    id: 'correio',
    title: 'Correio',
    description: 'Mensagens guardadas com carinho.',
    icon: 'mail',
    status: 'planned',
    desktop: true,
    menu: 'apps',
  },
  {
    id: 'dreams',
    title: 'Dreams.exe',
    description: 'Sonhos para viver juntos.',
    icon: 'dreams',
    status: 'planned',
    desktop: true,
    menu: 'apps',
  },
  {
    id: 'mood',
    title: 'Mood',
    description: 'Como você está hoje?',
    icon: 'mood',
    status: 'planned',
    desktop: true,
    menu: 'apps',
  },
  {
    id: 'secret',
    title: 'Secret',
    description: 'Nem tudo está à vista.',
    icon: 'lock',
    status: 'planned',
    desktop: true,
    menu: 'apps',
  },
  {
    id: 'us',
    title: 'Us',
    description: 'A nossa história.',
    icon: 'us',
    status: 'planned',
    desktop: true,
    menu: 'apps',
  },
];
