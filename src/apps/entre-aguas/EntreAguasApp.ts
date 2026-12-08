import type { AppDefinition } from '../../types';

/**
 * Endereço do Entre Águas, publicado no GitHub Pages. Para usar outro endereço, troque aqui
 * ou defina VITE_ENTRE_AGUAS_URL no build.
 *
 * Com duplo clique no ícone (ou um toque, no celular), o jogo abre em outra guia, mas só depois
 * que ela abriu todos os outros aplicativos (veja ENTRE_AGUAS_REQUIRES).
 */
export const ENTRE_AGUAS_URL: string =
  (import.meta.env.VITE_ENTRE_AGUAS_URL as string | undefined) || 'https://andersonzx-ux.github.io/entre-aguas/';
/** Aplicativos que ela precisa ter aberto antes de o Entre Águas liberar. */
export const ENTRE_AGUAS_REQUIRES: readonly string[] = [
  'meu-lugar-favorito',
  'correio',
  'dreams',
  'mood',
  'secret',
  'us',
];

export const entreAguasApp: AppDefinition = {
  id: 'entre-aguas',
  title: 'Entre Águas',
  description: 'Aquele dia, guardado em fotos.',
  icon: 'falls',
  status: 'available',
  desktop: true,
  menu: 'apps',
  href: ENTRE_AGUAS_URL,
  requires: ENTRE_AGUAS_REQUIRES,
};
