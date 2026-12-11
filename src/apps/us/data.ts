/**
 * Conteúdo do Us. Para personalizar, edite apenas este arquivo:
 * capítulos, momentos, fotos, datas e textos. Nenhum componente visual precisa mudar.
 *
 * Datas: a única data real informada é o início do namoro (RELATIONSHIP_START). As datas dos
 * capítulos mensais são calculadas a partir dela (sempre no mesmo dia do mês) e NÃO são fatos
 * guardados: para usar uma data diferente, preencha `date` no capítulo.
 *
 * Fotos: coloque os arquivos em public/us/ e liste em `photos`
 * (ex.: { src: 'us/primeiro-dia.jpg', alt: 'Nós dois no parque', caption: 'O primeiro passeio' }).
 *
 * Os textos de cada capítulo são mensagens-base de referência. Nada aqui conta fatos do casal.
 */
import type { IconName } from '../../types';
import type { DreamIcon } from '../dreams/data';

/** Início do namoro (AAAA-MM-DD). */
export const RELATIONSHIP_START = '2026-06-12';

/** Enquanto for true, o app mostra o selo "Conteúdo provisório" e os espaços reservados. */
export const PROVISIONAL = false;

export interface Photo {
  /** Caminho dentro de public/ (ex.: 'us/foto.jpg'). */
  src: string;
  alt: string;
  caption?: string;
  /** Data da foto (AAAA-MM-DD), se quiser mostrar. */
  date?: string;
  /** Uma mensagenzinha sobre a foto. */
  note?: string;
}

/** Ligação opcional com outro aplicativo do LariOS. */
export interface Link {
  app: 'meu-lugar-favorito' | 'correio' | 'dreams' | 'mood' | 'secret';
  text: string;
}

export type MomentCategory = 'passeios' | 'primeiras' | 'engracados' | 'conquistas' | 'datas' | 'cotidianos' | 'fotos';

export const MOMENT_CATEGORIES: ReadonlyArray<{ id: MomentCategory; label: string }> = [
  { id: 'passeios', label: 'Passeios' },
  { id: 'primeiras', label: 'Primeiras experiências' },
  { id: 'engracados', label: 'Momentos engraçados' },
  { id: 'conquistas', label: 'Pequenas conquistas' },
  { id: 'datas', label: 'Datas especiais' },
  { id: 'cotidianos', label: 'Momentos cotidianos' },
  { id: 'fotos', label: 'Fotografias favoritas' },
];

interface BaseEntry {
  /** Identificador estável. */
  id: string;
  title: string;
  /** O que aconteceu, com as suas palavras. Vazio = espaço reservado. */
  description?: string;
  /** Mensagem do capítulo, um item por parágrafo. */
  message: readonly string[];
  /** Uma mensagem pessoal extra, só sua. */
  personal?: string;
  photos?: readonly Photo[];
  links?: readonly Link[];
}

export interface Chapter extends BaseEntry {
  kind: 'chapter';
  /** Posição no álbum (1 a 7). */
  chapter: number;
  /** Data exata (AAAA-MM-DD). Se faltar, é calculada com `monthsAfter`. */
  date?: string;
  /** Meses depois do início do namoro (0 = o próprio início). */
  monthsAfter: number;
  /** Rótulo ao lado da data, ex.: "Início do namoro". */
  dateLabel?: string;
  /** Capítulo especial (o dos seis meses). */
  highlight?: boolean;
  /** O que este capítulo reserva (aparece enquanto `description` estiver vazio e PROVISIONAL for true). */
  slots: readonly string[];
  icon: DreamIcon;
}

export interface Moment extends BaseEntry {
  kind: 'moment';
  category: MomentCategory;
  /** Data do acontecimento (AAAA-MM-DD), se quiser. */
  date?: string;
  icon?: DreamIcon;
}

export type Entry = Chapter | Moment;

export const CHAPTERS: readonly Chapter[] = [
  {
    kind: 'chapter',
    id: 'cap-1',
    photos: [{ src: 'us/cap-1.jpg', alt: 'Nós dois juntinhos em uma selfie à noite, ela mostrando a língua.' }],
    chapter: 1,
    title: 'Onde tudo começou',
    monthsAfter: 0,
    dateLabel: 'Início do namoro',
    icon: 'sun',
    slots: ['Como a história começou', 'Primeiras conversas ou aproximações', 'A primeira fotografia, se existir', 'O que esse começo significa para você'],
    message: [
      'Todas as histórias têm um começo.',
      'E, olhando para trás, acho bonito pensar que tudo que vivemos hoje começou em algum momento que talvez nem imaginássemos o quanto se tornaria especial.',
      'Ainda bem que nossos caminhos se encontraram.',
    ],
  },
  {
    kind: 'chapter',
    id: 'cap-2',
    photos: [{ src: 'us/cap-2.jpg', alt: 'Um beijo no rosto, em uma selfie no espelho com luz vermelha.' }],
    chapter: 2,
    title: 'Nosso primeiro mês',
    monthsAfter: 1,
    icon: 'heart',
    slots: ['Data da comemoração', 'Fotografias', 'Momentos marcantes', 'Uma pequena descrição'],
    message: [
      'Um mês de nós.',
      'O primeiro pedacinho dessa história que começamos a construir juntos.',
      'Talvez ainda estivéssemos descobrindo tantas coisas um sobre o outro, mas já existiam motivos de sobra para querer continuar vivendo tudo isso.',
    ],
  },
  {
    kind: 'chapter',
    id: 'cap-3',
    photos: [{ src: 'us/cap-3.jpg', alt: 'Nós dois de camisa do Flamengo, no Maracanã.' }],
    chapter: 3,
    title: 'Dois meses de nós',
    monthsAfter: 2,
    icon: 'camera',
    slots: ['Fotografias', 'Experiências compartilhadas', 'Pequenas lembranças', 'Uma mensagem pessoal'],
    message: [
      'Mais um mês de histórias, descobertas e momentos que foram ficando guardados com carinho.',
      'Aos pouquinhos, nossa história foi ganhando novos capítulos.',
    ],
    links: [{ app: 'meu-lugar-favorito', text: 'Existe um cantinho favorito guardado em Meu Lugar Favorito.' }],
  },
  {
    kind: 'chapter',
    id: 'cap-4',
    photos: [{ src: 'us/cap-4.jpg', alt: 'Nós dois de cabeça encostada, sorrindo, em uma praça de alimentação.' }],
    chapter: 4,
    title: 'Três meses de nós',
    monthsAfter: 3,
    icon: 'mountain',
    slots: ['Momentos importantes', 'Fotografias', 'Passeios', 'Pequenas conquistas', 'Uma mensagem especial'],
    message: [
      'Três meses.',
      'E pensar que já existem tantas lembranças que consigo revisitar com um sorriso.',
      'Gosto de perceber como cada momento, até os mais simples, vai construindo algo tão nosso.',
    ],
    links: [{ app: 'secret', text: 'Nem tudo está à vista: tem segredinhos esperando no Secret.' }],
  },
  {
    kind: 'chapter',
    id: 'cap-5',
    photos: [{ src: 'us/cap-5.jpg', alt: 'Nós dois sorrindo juntinhos, em um restaurante.' }],
    chapter: 5,
    title: 'Quatro meses de nós',
    monthsAfter: 4,
    icon: 'film',
    slots: ['Fotografias', 'Passeios', 'Momentos cotidianos', 'Lembranças especiais', 'Uma mensagem pessoal'],
    message: [
      'Quatro meses de uma história que continua me dando vontade de descobrir novos capítulos.',
      'Que a gente continue encontrando felicidade nas pequenas coisas e motivos para escolher estar pertinho.',
    ],
    links: [{ app: 'mood', text: 'Quando quiser um carinho, o Mood está esperando.' }],
  },
  {
    kind: 'chapter',
    id: 'cap-6',
    photos: [{ src: 'us/cap-6.jpg', alt: 'Nós dois sentados lado a lado, ele com a camisa do Flamengo.' }],
    chapter: 6,
    title: 'Cinco meses de nós',
    monthsAfter: 5,
    icon: 'moon',
    slots: ['Fotografias', 'Momentos importantes', 'Experiências compartilhadas', 'Uma mensagem especial'],
    message: ['Cinco meses de nós.', 'Mais um pedacinho da nossa história, mais lembranças guardadas e mais motivos para agradecer por ter você comigo.'],
    links: [{ app: 'correio', text: 'Tem cartinhas guardadas no Correio para os dias de saudade.' }],
  },
  {
    kind: 'chapter',
    id: 'cap-7',
    photos: [{ src: 'us/cap-7.jpg', alt: 'Nós dois dentro da água de um rio, em um dia de sol.' }],
    chapter: 7,
    title: 'Seis meses de nós',
    monthsAfter: 6,
    dateLabel: 'Seis meses',
    highlight: true,
    icon: 'cake',
    slots: ['Uma fotografia especial', 'Uma retrospectiva dos momentos vividos', 'Uma declaração pessoal'],
    message: [
      'Seis meses de nós.',
      'Quando olho para o calendário, vejo apenas alguns meses. Mas quando penso em tudo que vivemos, percebo quantas lembranças conseguimos construir nesse tempo.',
      'Não quero guardar apenas as datas importantes. Quero guardar os abraços, as risadas, os passeios, as conversas, os pequenos gestos e todos aqueles momentos que talvez pareçam simples para o mundo, mas que significam tanto para mim.',
      'Sou feliz por ter você na minha história.',
      'E, se esses foram apenas os primeiros seis meses, fico imaginando com carinho tudo que ainda vamos viver.',
      'Feliz seis meses para nós, meu amor.',
      'Que nossa história continue encontrando novos motivos para ser lembrada.',
    ],
    links: [{ app: 'dreams', text: 'Os sonhos que ainda esperam por nós estão no Dreams.exe.' }],
  },
];

/**
 * Momentos que não precisam estar ligados a um mês: passeios, primeiras vezes, risadas...
 * Começa vazio de propósito (nada de inventar lembranças). Exemplo:
 *
 *   { kind: 'moment', id: 'passeio-1', category: 'passeios', title: 'Nosso primeiro passeio',
 *     date: '2026-07-04', description: '...', message: ['...'], photos: [{ src: 'us/passeio.jpg', alt: '...' }] }
 */
export const MOMENTS: readonly Moment[] = [];

/** A foto especial da capa (opcional). */
export const COVER_PHOTO: Photo | undefined = undefined;

export const COPY = {
  title: 'Us',
  subtitle: 'A nossa história.',
  introLines: [
    'Oi, meu amor.',
    'Preparei este cantinho para guardar um pouquinho da nossa história.',
    'Aqui estão alguns dos momentos que fizeram esses seis meses serem tão especiais.',
    'Talvez algumas lembranças sejam grandes, outras pareçam pequenas, mas todas têm uma coisa em comum: fazem parte de nós.',
    'Pode entrar. Esse pedacinho do mundo é nosso.',
  ],
  introOpen: 'Entrar',
  coverTitle: 'US',
  coverSubtitle: 'Nossa história.',
  coverTagline: 'Seis meses de nós.',
  coverQuote: 'Essa é a nossa história. E eu amo cada pedacinho dela.',
  coverOpen: 'Abrir o álbum',
  coverPlaceholder: 'Aqui vai a nossa foto especial.',
  provisional: 'Conteúdo provisório',
  provisionalHint: 'Os textos são mensagens-base e as datas dos meses são calculadas. Edite src/apps/us/data.ts.',
  chapterOf: (n: number, total: number) => `Capítulo ${n} de ${total}`,
  prev: 'Anterior',
  next: 'Próximo',
  index: 'Índice',
  random: 'Me surpreenda com uma lembrança.',
  randomBanner: 'Olha só o que nossa história resolveu lembrar hoje.',
  photoPlaceholder: 'Aqui vai a nossa foto.',
  photoPlaceholderHint: 'Coloque a foto em public/us/ e liste em data.ts.',
  slotsTitle: 'Espaço reservado para',
  personalLabel: 'Só nosso',
  descriptionLabel: 'O que aconteceu',
  linksLabel: 'Por perto no LariOS',
  linkOpen: 'Abrir',
  retrospectiveTitle: 'Uma olhada para trás',
  retrospectiveHint: 'Toque em um capítulo para rever.',
  zoom: 'Ampliar a foto',
  closeZoom: 'Fechar',
  photoPrev: 'Foto anterior',
  photoNext: 'Próxima foto',
  indexTitle: 'Índice do álbum',
  indexChapters: 'Capítulos',
  indexMoments: 'Momentos especiais',
  indexEmpty: 'Os momentos que não cabem em um mês só (passeios, primeiras vezes, risadas…) aparecem aqui.',
  indexEmptyHint: 'Para adicionar, edite MOMENTS em src/apps/us/data.ts.',
  indexClose: 'Voltar ao álbum',
  backToIndex: 'Voltar ao índice',
  momentOf: 'Momento',
  continuesTitle: 'A história continua...',
  continuesLines: [
    'Este álbum não está completo.',
    'E acho que essa é justamente a parte mais bonita.',
    'Ainda existem fotografias que não tiramos, lugares que não conhecemos, risadas que ainda vamos dar e momentos que nem imaginamos.',
    'Nossa história continua sendo escrita, um dia de cada vez.',
  ],
  continuesBlank: 'A próxima página ainda está em branco.',
  finalLine: 'Seis meses já fazem parte da nossa história. E eu quero continuar escrevendo todos os próximos capítulos com você.',
  backToStart: 'Voltar à capa',
  toDesktop: 'Voltar ao desktop',
} as const;

/** Ícones do LariOS usados nos atalhos para outros apps. */
export const APP_ICONS: Readonly<Record<Link['app'], IconName>> = {
  'meu-lugar-favorito': 'pin',
  correio: 'mail',
  dreams: 'dreams',
  mood: 'mood',
  secret: 'lock',
};
