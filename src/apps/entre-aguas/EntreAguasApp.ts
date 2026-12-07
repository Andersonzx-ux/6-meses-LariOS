import type { AppDefinition } from '../../types';

/**
 * Endereço do Entre Águas. Ajuste aqui (ou use VITE_ENTRE_AGUAS_URL no build).
 *
 * O padrão "../EntreAguas/" funciona no GitHub Pages quando os dois projetos
 * são publicados como repositórios do mesmo usuário (usuario.github.io/LariOS/
 * e usuario.github.io/EntreAguas/). Se o nome do repositório for outro, troque.
 */
export const ENTRE_AGUAS_URL: string =
  (import.meta.env.VITE_ENTRE_AGUAS_URL as string | undefined) || '../EntreAguas/';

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
