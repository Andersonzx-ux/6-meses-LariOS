/**
 * Conteúdo do app "Meu Lugar Favorito".
 *
 * COMO PERSONALIZAR (só este arquivo):
 *  1. Coloque a fotografia em `public/memories/` (jpg, png ou webp) e preencha
 *     `photo.src` com o caminho relativo, por exemplo 'memories/lugar-favorito.jpg'.
 *  2. Troque `place`, `date`, `description` e `message` pelos textos de verdade.
 *  3. Quando tudo estiver preenchido, mude `provisional` para `false`:
 *     o selo "Conteúdo provisório" some.
 *
 * Tudo o que está abaixo é PROVISÓRIO: são espaços reservados que não citam
 * nenhum lugar, data ou acontecimento real.
 */

export interface MemoryPhoto {
  /** Caminho dentro de `public/` (ex.: 'memories/lugar-favorito.jpg'). */
  src: string;
  /** Texto alternativo, para leitores de tela. */
  alt: string;
}

export interface MemoryContent {
  /** Enquanto for `true`, o app mostra o selo "Conteúdo provisório". */
  provisional: boolean;
  /** Etiqueta no topo do álbum. */
  tag: string;
  title: string;
  subtitle: string;
  /** Nome do lugar. */
  place: string;
  /** Texto livre, por exemplo "12 de março de 2025". */
  date: string;
  description: string;
  message: string;
  /** Ausente: o app mostra um estado vazio bonito no lugar da foto. */
  photo?: MemoryPhoto;
}

export const MEMORY: MemoryContent = {
  provisional: true,
  tag: 'Nossa lembrança',
  title: 'Meu Lugar Favorito',
  subtitle: 'Um cantinho só nosso.',
  place: 'Nome do lugar',
  date: 'Data a preencher',
  description: 'Aqui entra uma pequena descrição deste lugar: o que ele tem de especial.',
  message: 'Aqui entra a mensagem pessoal, escrita com carinho.',
  photo: undefined,
};

/** Introdução: uma frase por linha, reveladas uma a uma. */
export const INTRO_LINES: readonly string[] = [
  'Existem lugares que são especiais por sua beleza.',
  'Outros, pelo que fazem a gente sentir.',
  'E existem aqueles que se tornam inesquecíveis simplesmente porque estivemos juntos.',
];

/** Mensagem exibida ao guardar mais uma lembrança. */
export const SAVE_MESSAGE = 'Que a gente ainda tenha muitos lugares para chamar de nossos.';

/** Textos fixos da interface (separados dos componentes). */
export const COPY = {
  open: 'Abrir lembrança',
  skipHint: 'Toque para continuar',
  place: 'Lugar',
  date: 'Data',
  messageLabel: 'Mensagem',
  provisional: 'Conteúdo provisório',
  provisionalHint: 'Os textos e a foto deste álbum ainda serão substituídos pelos de verdade.',
  zoom: 'Ampliar a fotografia',
  close: 'Fechar',
  emptyTitle: 'Aqui vai a nossa foto',
  emptyText: 'A fotografia ainda vai chegar. Quando ela vier, dá para ampliar com um toque.',
  shelfTitle: 'Nosso álbum',
  shelfEmpty: 'Nenhuma lembrança guardada ainda.',
  shelfCount: (n: number) => (n === 1 ? '1 lembrança guardada' : `${n} lembranças guardadas`),
  save: 'Guardar mais uma lembrança',
  saving: 'Guardando…',
} as const;

/** URL pública da foto, respeitando a base de publicação (GitHub Pages em subpasta). */
export function photoUrl(photo: MemoryPhoto | undefined): string | null {
  if (!photo?.src) return null;
  return `${import.meta.env.BASE_URL}${photo.src.replace(/^\//, '')}`;
}
