/**
 * Conteúdo do Correio. Para personalizar as cartas, edite apenas este arquivo:
 * nenhum componente visual precisa mudar.
 *
 * - `body`: um item por parágrafo.
 * - `stamp`: o selinho do envelope (veja `StampName` em envelope.ts).
 * - `signature.closing`: a despedida; `SENDER_NAME` (abaixo) vai logo depois, se existir.
 *
 * - Trechos entre **asteriscos duplos** aparecem em negrito na carta.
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
export const PROVISIONAL = false;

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
      'Oiiii, meu amorrrrr! ❤️',
      'Se você está lendo isso, é porque a saudade bateu, né? Queria muito poder estar aí agora, te dar um abraço bem apertado, encher você de beijinhos e ficar juntinho sem me preocupar com mais nada.',
      'Quero que você lembre de uma coisinha: cada presentinho que fiz para você, desde o nosso primeiro mês até o LariOS, foi uma maneira que encontrei de demonstrar o quanto você é especial pra mim.',
      'Cada música, cada cantinho, cada história e cada detalhe foram pensados com muito carinho, porque amo criar coisas que sejam nossas e que guardem um pouquinho da nossa história.',
      'Mas sabe o que eu mais quero? Que ainda tenhamos muitos momentos para guardar, muitos sonhos para realizar e muitos motivos para sorrir juntos.',
      'Então, quando sentir minha falta, volte aqui e lembre que existe alguém que te ama muito, que pensa em você e que queria estar pertinho agora.',
      'Queria que você pudesse sentir meu abraço através dessas palavras.',
      'Eu te amo muito, minha menina. E estou contando os dias para te abraçar de novo. ❤️',
    ],
    signature: { closing: 'Com amor, do seu menino.' },
  },
  {
    id: 'dia-ruim',
    title: 'Para quando o dia não estiver bom',
    description: 'Um abraço em forma de palavras.',
    stamp: 'cloud',
    category: 'conforto',
    body: [
      'Oiiii, minha princesaaa! ❤️',
      'Ei, meu amor, sei que nem todos os dias são fáceis e que às vezes as coisas simplesmente não saem como a gente gostaria.',
      'Queria muito estar aí agora para te abraçar, fazer um carinho, encher você de beijinhos e tentar arrancar pelo menos um sorrisinho desse rostinho lindo.',
      'Mas, mesmo não estando pertinho, quero que saiba que pode contar comigo, tá? Se quiser conversar, me manda uma mensagem. Se quiser ouvir minha voz, me liga. Se precisar desabafar, reclamar do mundo, chorar ou simplesmente falar sobre qualquer coisa, eu vou estar aqui para te ouvir.',
      'Não precisa guardar tudo só pra você e muito menos fingir que está tudo bem comigo. Você não precisa estar feliz o tempo todo, meu amor. Quero estar ao seu lado nos dias bons e também naqueles em que tudo parece dar errado.',
      'Não esquece o quanto você é incrível e especial pra mim. Um dia ruim não muda nada disso.',
      'Então respira, vai no seu tempinho e não se cobre tanto. E, se precisar de mim, me chama. Mesmo de longe, vou fazer o possível para te dar todo o carinho do mundo.',
      'Estou aqui por você, sempre. ❤️',
      'Eu te amo muito, minha gatinhaaa. ❤️',
    ],
    signature: { closing: 'Com amor, Anderson, seu namorado que te ama demaiss.' },
  },
  {
    id: 'amada',
    title: 'Para quando duvidar do quanto é amada',
    description: 'Uma lembrança do tamanho do meu carinho.',
    stamp: 'heart',
    category: 'amor',
    body: [
      'Quero que você nunca se esqueça de uma coisa: eu te amo muito, muito mesmo! E nunca quero que você tenha dúvidas disso.',
      'Eu quero fazer de tudo por você, dar sempre o meu máximo e me dedicar todos os dias para cuidar de nós dois e fazer você feliz. Quero te ver sorrindo, realizar seus desejos, apoiar seus sonhos, cuidar de você e demonstrar de todas as formas possíveis o quanto é importante pra mim.',
      'Não quero que você precise ficar procurando motivos para se sentir amada, porque quero te mostrar isso todos os dias, nas pequenas atitudes, nos detalhes, nas surpresas e até nas coisas mais simples.',
      'Sei que não sou perfeito e que nem sempre vou acertar em tudo, mas pode ter certeza de que nunca vai me faltar vontade de melhorar, aprender e ser alguém cada vez melhor para você e por nós.',
      'Quero ser seu namorado, seu melhor amigo, seu companheiro e alguém com quem você sempre possa contar.',
      'Você merece ser amada, cuidada, valorizada e feliz. E eu quero fazer o meu melhor para te proporcionar tudo isso, hoje e em todos os dias que ainda vamos viver juntos.',
      'Então, quando bater qualquer dúvida, volta aqui e lembra: eu escolho você, quero você e vou continuar me esforçando para fazer nosso amor cada dia mais bonito.',
      'Amo você, meu amorrr.',
    ],
    signature: { closing: 'Eu te amo demais, vidaaaaaa. Nunca se esqueça disso! ❤️' },
  },
  {
    id: 'sorrir',
    title: 'Para quando quiser sorrir',
    description: 'Uma tentativa de arrancar um sorrisinho.',
    stamp: 'smile',
    category: 'alegria',
    body: [
      'OIIII, minha meninaaaa ❤️',
      'Se você abriu essa cartinha, espero que esteja preparada, porque seu palhaço particular chegou! KKKKKKK',
      'Lembra daquele dia em que perguntei se eu tinha cara de palhaço e ainda pedi pra você apertar meu nariz? KKKKKKKK Pois é, às vezes acho que minha palhaçada não tem limites.',
      'E quando eu resolvo fingir que sou mudo? KKKKKKK Do nada começo com minhas atuações, minhas brincadeiras sem sentido e minhas histórias que provavelmente só fazem sentido dentro da minha cabeça.',
      'E não podemos esquecer das figurinhas que mando no WhatsApp! Acho que já devo ter mandado cada imagem sem contexto que você deve até se perguntar de onde eu tiro essas coisas. KKKKKKK',
      'A verdade é que adoro essas nossas bobeiras. Gosto de poder ser esse menino brincalhão com você, falar besteira, inventar histórias e fazer graça por qualquer coisinha.',
      'Quero continuar colecionando esses momentos, criando piadas internas e fazendo você rir até da coisa mais sem graça do mundo.',
      'E se algum dia você estiver tristinha, lembre-se de que existe um palhaço por aí que faria qualquer palhaçada só pra ver você sorrir. ❤️',
      'Ah, e não esquece de apertar meu nariz quando estivermos juntinhos de novo, viu? KKKKKKK',
      'Eu te amo, meu amorrr!',
    ],
    signature: { closing: 'Assinado: seu palhaço particular, seu ator mudinho e o fornecedor oficial de figurinhas sem contexto. 🤡❤️' },
  },
  {
    id: 'sem-motivo',
    title: 'Uma carta sem motivo',
    description: 'Porque amar você não precisa de ocasião.',
    stamp: 'sparkle',
    category: 'sem-motivo',
    body: [
      'Oi, minha menina!',
      'Acho que nunca vou conseguir explicar completamente o tamanho do amor que sinto por você, mas quero tentar mais uma vez.',
      'Você me faz tão feliz, meu amor. Até os dias mais comuns ficam melhores quando tenho você comigo. Gosto de conversar com você, de rir das nossas besteiras, de compartilhar minha vida e de saber que tenho alguém tão especial ao meu lado.',
      'E sabe de uma coisa? Quando penso no meu futuro, você está em todos os meus planos. Não consigo imaginar as coisas que ainda quero conquistar, os lugares que quero conhecer e os momentos que quero viver sem pensar em você comigo. Quero dividir tudo isso com você.',
      'Também sinto sua falta o tempo todo. Às vezes, basta passar alguns minutinhos longe para eu já querer seu abraço, seu carinho e sua companhia. Queria poder te ter pertinho muito mais vezes.',
      'Quero continuar escolhendo você, construindo nossa história e descobrindo novas maneiras de te fazer feliz.',
      'Obrigado por ser minha menina, por fazer meus dias tão mais felizes e por ser alguém com quem eu quero viver tanta coisa.',
      '**Eu te amo mais do que consigo colocar nessas palavras. E, se depender de mim, ainda vamos ter uma vida inteira de histórias para contar.** ❤️',
    ],
    signature: { closing: 'Com todo o amor, do seu menino.' },
  },
  {
    id: 'futuro',
    title: 'Uma carta para o nosso futuro',
    description: 'Para lembrar de tudo que ainda queremos viver.',
    stamp: 'star',
    category: 'futuro',
    body: [
      'Oi, meu amor! ❤️',
      'Sabe uma coisa que eu penso muito? No nosso futuro.',
      'Às vezes fico imaginando como vai ser acordar de manhã e ter você deitadinha ao meu lado, olhar pra você, dar um beijinho e sorrir só por saber que tenho a mulher da minha vida comigo.',
      'Quero passar minha vida ao seu lado, meu amor. Quero realizar nossos planos, conhecer lugares novos, conquistar nossas coisas, viver nossas aventuras e também aproveitar aqueles dias simples, em que tudo que precisamos é estar juntinhos.',
      'Quero ver você realizando seus sonhos, estar na primeira fila torcendo por cada conquista sua e fazer o possível para que nunca faltem motivos para você sorrir.',
      'E sabe? Quando penso em família, também imagino você comigo. Imagino nossa casa, nossas histórias, nossos filhos, nossas bagunças e tudo aquilo que ainda nem conseguimos imaginar. Quero construir uma vida linda com você, cheia de amor, carinho e momentos que vamos guardar para sempre.',
      'Não sei exatamente como será o nosso futuro, nem tudo que vamos enfrentar pelo caminho, mas sei de uma coisa: é com você que quero descobrir tudo isso.',
      'Quero continuar sendo seu namorado, seu companheiro, seu melhor amigo e, um dia, olhar pra trás e perceber que realizamos tantos daqueles sonhos que hoje compartilhamos.',
      'Eu amo essa mulher, meu Deus! KKKKK ❤️',
      'E se existe algo que tenho certeza, é que não quero apenas viver momentos bonitos com você. Quero construir uma vida inteira de momentos ao seu lado.',
      '**Que nosso futuro seja tão bonito quanto tudo aquilo que sonho viver com você.**',
      'Eu te amo, minha futura esposa. ❤️',
    ],
    signature: { closing: 'Com todo o amor do seu futuro marido.' },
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
