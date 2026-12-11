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
  /**
   * Fotos da estante, na ordem em que aparecem ao guardar cada lembrança.
   * Ausente ou vazio: todas as lembranças usam photo.
   */
  album?: readonly MemoryPhoto[];
}

export const MEMORY: MemoryContent = {
  provisional: false,
  tag: 'Nossa lembrança',
  title: 'Meu Lugar Favorito',
  subtitle: 'O lugar onde eu sempre quero estar.',
  place: 'Você',
  date: 'Sempre',
  description:
    'Esse lugar não tem endereço nem aparece em mapa nenhum. É onde o tempo passa mais devagar, onde eu rio sem perceber e onde qualquer dia comum vira um dia bom.',
  message:
    'Eu poderia estar em qualquer lugar do mundo e, ainda assim, escolheria estar do seu lado. Você é o meu lugar favorito: onde eu me sinto em paz, em casa e para onde eu quero voltar todos os dias.',
  photo: { src: 'memories/lugar.jpg', alt: 'Nós dois, juntos e sorrindo, em uma foto tirada à noite.' },
  album: [
    { src: 'memories/lugar.jpg', alt: 'Nós dois, juntos e sorrindo, em uma foto tirada à noite.' },
    { src: 'memories/album/lembranca-01.jpg', alt: 'Nós dois sorrindo, de cabeça encostada, em um lugar com luzes rosadas.' },
    { src: 'memories/album/lembranca-02.jpg', alt: 'Um beijo no rosto, com um fundo verde.' },
    { src: 'memories/album/lembranca-03.jpg', alt: 'Um beijo no rosto, dentro de casa.' },
    { src: 'memories/album/lembranca-04.jpg', alt: 'Nós dois sentados lado a lado, sorrindo, em uma varanda.' },
    { src: 'memories/album/lembranca-05.jpg', alt: 'Nós dois com camisas amarelas, de cabeça encostada.' },
    { src: 'memories/album/lembranca-06.jpg', alt: 'Um beijo no rosto, diante de um mural verde de cartazes.' },
    { src: 'memories/album/lembranca-07.jpg', alt: 'Um beijo no rosto, em uma praça de alimentação.' },
  ],
};

/** Introdução: uma frase por linha, reveladas uma a uma. */
export const INTRO_LINES: readonly string[] = [
  'Existem lugares que são especiais por sua beleza.',
  'Outros, pelo que fazem a gente sentir.',
  'E existe um que não aparece em mapa nenhum, porque ele é uma pessoa: você.',
];

/** Mensagem exibida ao guardar mais uma lembrança. */
export const SAVE_MESSAGE = 'Que eu continue voltando para você todos os dias.';

/** Textos fixos da interface (separados dos componentes). */
export const COPY = {
  open: 'Abrir lembrança',
  skipHint: 'Toque para continuar',
  place: 'Lugar',
  date: 'Quando',
  messageLabel: 'Mensagem',
  provisional: 'Conteúdo provisório',
  provisionalHint: 'Os textos e a foto deste álbum ainda serão substituídos pelos de verdade.',
  zoom: 'Ampliar a fotografia',
  zoomSaved: 'Ver a foto da lembrança guardada em',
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
