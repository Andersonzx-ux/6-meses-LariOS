/**
 * Conteúdo do Correio. Para personalizar as cartas, edite apenas este arquivo:
 * nenhum componente visual precisa mudar.
 *
 * - `body`: um item por parágrafo.
 * - `stamp`: o selinho do envelope (veja `StampName` em envelope.ts).
 * - `signature.closing`: a despedida; `SENDER_NAME` (abaixo) vai logo depois, se existir.
 *
 * Os textos atuais são versões iniciais de referência e não trazem nenhum fato pessoal.
 */
import type { StampName } from './envelope';

export type LetterCategory = 'saudade' | 'conforto' | 'amor' | 'alegria' | 'sem-motivo' | 'futuro';

export interface Letter {
  /** Identificador estável: é a chave usada para guardar "lida" e "favorita". Não mude depois de publicar. */
  id: string;
  title: string;
  /** Frase curta que aparece no envelope. */
  description: string;
  /** Parágrafos da carta. */
  body: readonly string[];
  stamp: StampName;
  category: LetterCategory;
  signature: { closing: string };
}

/** Nome (ou apelido) que assina as cartas. Vazio = só a despedida e um coraçãozinho. */
export const SENDER_NAME = '';

/** Enquanto for true, a caixa mostra o selo discreto "Textos provisórios". Passe para false quando os textos forem os definitivos. */
export const PROVISIONAL = true;

export const CATEGORY_LABEL: Readonly<Record<LetterCategory, string>> = {
  saudade: 'Saudade',
  conforto: 'Conforto',
  amor: 'Amor',
  alegria: 'Alegria',
  'sem-motivo': 'Sem motivo',
  futuro: 'Futuro',
};

export const LETTERS: readonly Letter[] = [
  {
    id: 'saudade',
    title: 'Para quando sentir saudade',
    description: 'Quando a distância apertar um pouquinho.',
    stamp: 'moon',
    category: 'saudade',
    body: [
      'Meu amor, se você está lendo isso porque bateu saudade, queria muito poder aparecer aí agora e te dar aquele abraço que faz o resto do mundo ficar quietinho por alguns instantes.',
      'Enquanto não posso, quero que lembre que você está presente em tantos pedacinhos do meu dia. Às vezes em uma música, em uma lembrança, em alguma coisa engraçada que eu queria te contar.',
      'A saudade só me lembra o quanto é bom ter você na minha vida.',
    ],
    signature: { closing: 'Com saudade e carinho,' },
  },
  {
    id: 'dia-ruim',
    title: 'Para quando o dia não estiver bom',
    description: 'Um abraço em forma de palavras.',
    stamp: 'cloud',
    category: 'conforto',
    body: [
      'Ei, meu amor. Respira um pouquinho.',
      'Você não precisa estar bem o tempo inteiro, nem precisa resolver tudo de uma vez. Existem dias que simplesmente pesam mais, e tudo bem precisar parar um pouquinho.',
      'Queria poder estar pertinho para cuidar de você, mas, enquanto isso, espero que estas palavras te lembrem de que você merece carinho, paciência e amor em todos os seus dias.',
    ],
    signature: { closing: 'Com um abraço bem apertado,' },
  },
  {
    id: 'amada',
    title: 'Para quando duvidar do quanto é amada',
    description: 'Uma lembrança do tamanho do meu carinho.',
    stamp: 'heart',
    category: 'amor',
    body: [
      'Se algum dia você esquecer o quanto é especial para mim, volte aqui.',
      'Eu amo ter você na minha vida, amo as pequenas coisas que fazem você ser quem é e amo a história que estamos construindo.',
      'Não quero que você precise fazer nada extraordinário para merecer meu amor. Você é importante simplesmente por ser você.',
    ],
    signature: { closing: 'Com todo o meu amor,' },
  },
  {
    id: 'sorrir',
    title: 'Para quando quiser sorrir',
    description: 'Uma tentativa de arrancar um sorrisinho.',
    stamp: 'smile',
    category: 'alegria',
    body: [
      'Oi, minha menina!',
      'Esta carta tem uma missão muito importante: conseguir pelo menos um sorrisinho seu.',
      'Se conseguiu, missão cumprida! Se não conseguiu, vou precisar comparecer pessoalmente para tentar de novo, com direito a abraço, beijinho e provavelmente alguma besteirinha para te fazer rir.',
    ],
    signature: { closing: 'Com muitos beijinhos,' },
  },
  {
    id: 'sem-motivo',
    title: 'Uma carta sem motivo',
    description: 'Porque amar você não precisa de ocasião.',
    stamp: 'sparkle',
    category: 'sem-motivo',
    body: [
      'Não aconteceu nada de especial hoje.',
      'Não é aniversário, não é uma data comemorativa e não existe nenhum motivo específico para esta carta.',
      'É só que, em algum momento do meu dia, pensei em você e senti vontade de deixar registrado mais uma vez o quanto sou feliz por ter você comigo.',
      'Às vezes, o motivo é simplesmente você.',
    ],
    signature: { closing: 'Com carinho, sem motivo nenhum,' },
  },
  {
    id: 'futuro',
    title: 'Uma carta para o nosso futuro',
    description: 'Para lembrar de tudo que ainda queremos viver.',
    stamp: 'star',
    category: 'futuro',
    body: [
      'Meu amor, ainda existem tantos lugares para conhecer, tantas histórias para viver e tantos momentos que nem imaginamos como serão.',
      'Não sei exatamente como serão os próximos capítulos, mas sei que tenho muita vontade de continuar construindo essa história com você.',
      'Que a gente nunca perca a vontade de descobrir coisas novas, de rir juntos e de cuidar um do outro.',
    ],
    signature: { closing: 'Até os próximos capítulos,' },
  },
];

/** Textos da interface (não são cartas). */
export const COPY = {
  title: 'Correio',
  subtitle: 'Mensagens guardadas com carinho.',
  greeting: 'Oi, meu amor.',
  intro: [
    'Separei algumas palavrinhas para você. Algumas são para os dias felizes, outras para aqueles dias em que tudo parece um pouquinho mais difícil.',
    'Não existe uma ordem para abrir. Escolha a que seu coração estiver precisando.',
  ],
  boxTitle: 'Caixa de cartas',
  filterAll: 'Todas',
  filterFavorites: 'Favoritas',
  filtersLabel: 'Mostrar',
  readCount: (read: number, total: number) => `${read} de ${total} ${total === 1 ? 'carta lida' : 'cartas lidas'}`,
  unread: 'Nova',
  read: 'Lida',
  favoriteMark: 'No coração',
  emptyFavoritesTitle: 'Nenhuma carta no coração ainda',
  emptyFavoritesText: 'Quando uma carta tocar você, guarde-a no coração e ela aparece aqui.',
  open: 'Abrir',
  back: 'Voltar à caixa',
  close: 'Fechar carta',
  favorite: 'Guardar no coração',
  favorited: 'Guardada no coração',
  favoriteMessage: 'Essa cartinha agora tem um lugar especial.',
  unfavoritedAnnounce: 'Carta tirada do coração.',
  provisional: 'Textos provisórios',
  provisionalHint: 'As cartas são versões iniciais. Edite src/apps/correio/data.ts.',
} as const;
