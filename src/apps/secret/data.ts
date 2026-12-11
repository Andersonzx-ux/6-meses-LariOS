/**
 * Conteúdo do Secret. Para personalizar, edite apenas este arquivo:
 * textos dos segredos, espaços pessoais, a surpresa e a mensagem final.
 * Nenhum componente visual precisa mudar.
 *
 * Os trechos pessoais e a surpresa (segredo 04) usam lembranças das cartas do Correio
 * e as fotos do Meu Lugar Favorito.
 */

/** O desenho do objeto no baú (veja art.ts). */
export type SecretKind = 'envelope' | 'photo' | 'padlock' | 'gift' | 'heart' | 'star' | 'special';

/** Um espaço para algo real, que só quem preparou o presente pode escrever. */
export interface Personal {
  /** Título do trecho quando for preenchido. */
  label: string;
  /** Lembrete para quem está editando (aparece só enquanto o texto estiver vazio e PROVISIONAL for true). */
  hint: string;
  /** O trecho de verdade. Vazio = o espaço fica reservado. */
  text?: string;
}

export interface Secret {
  /** Identificador estável (é a chave do progresso salvo). Não mude depois de publicar. */
  id: string;
  title: string;
  description: string;
  kind: SecretKind;
  /** Parágrafos da mensagem. */
  body: readonly string[];
  personal?: Personal;
  /** Segredo-surpresa: aceita foto, ilustração e mensagem. */
  surprise?: boolean;
  /** Foto ou ilustração: caminho dentro de public/ (ex.: 'secret/surpresa.jpg'). */
  image?: { src: string; alt: string };
  /** É o último segredo, "Tem mais uma coisinha...". */
  special?: boolean;
}

/** Enquanto for true, o app mostra o selo "Conteúdo provisório" e os espaços reservados. */
export const PROVISIONAL = false;

export const SECRETS: readonly Secret[] = [
  {
    id: 'admiro',
    title: 'Uma coisa que admiro em você',
    description: 'Talvez você nem perceba, mas existe algo em você que eu admiro muito.',
    kind: 'envelope',
    body: [
      'Uma das coisas mais bonitas em você é a maneira como consegue ser você mesma.',
      'Existem detalhes no seu jeito, nas suas atitudes e na forma como você enxerga as coisas que fazem você ser tão especial para mim.',
      'Talvez você nem perceba quantas pequenas coisas suas conseguem deixar meu dia melhor.',
    ],
    personal: {
      label: 'E tem uma coisa em especial',
      hint: 'Espaço reservado: escreva aqui uma característica real da Lari que você admira.',
      text: 'Eu amo o seu jeitinho de ser: estressada, risonha, bem inteligente e dedicada a mim e a si mesma. E amo o jeito como você me deixa ser exatamente quem eu sou. Você ri das minhas palhaçadas, entra nas minhas atuações de mudinho e aguenta minhas figurinhas sem contexto sem nunca me fazer sentir bobo por isso. Com você, até a coisa mais sem graça do mundo vira motivo para sorrir.',
    },
  },
  {
    id: 'memoria',
    title: 'Um detalhe que guardo na memória',
    description: 'Uma pequena coisa que talvez você nem imagine que eu lembro.',
    kind: 'photo',
    body: [
      'Às vezes, são justamente os detalhes mais simples que ficam guardados na memória.',
      'Uma frase, um gesto, uma risada ou alguma coisinha que aconteceu sem nenhuma intenção especial.',
      'Talvez você nem lembre desse momento, mas eu guardo com carinho.',
    ],
    personal: {
      label: 'Esse momento',
      hint: 'Espaço reservado: escreva aqui uma lembrança verdadeira do relacionamento.',
      text: 'Aquele dia em que eu perguntei se eu tinha cara de palhaço e ainda pedi pra você apertar meu nariz. KKKKKKK Pode parecer só uma besteirinha, mas eu guardo esse momento com carinho, porque foi um daqueles em que percebi o quanto amo ser bobo do seu lado. Ah, e o pedido continua de pé: quando a gente estiver juntinho de novo, aperta meu nariz, viu?',
    },
  },
  {
    id: 'promessa',
    title: 'Uma promessa',
    description: 'Uma coisinha que quero continuar fazendo por nós.',
    kind: 'padlock',
    body: [
      'Prometo continuar cuidando da nossa história.',
      'Quero continuar tendo vontade de te ouvir, te conhecer cada vez mais, compartilhar momentos e encontrar maneiras de demonstrar o quanto você é importante para mim.',
      'Não prometo que todos os dias serão perfeitos, mas quero continuar fazendo minha parte para que a gente tenha uma história bonita de viver.',
    ],
  },
  {
    id: 'surpresa',
    title: 'Uma surpresa',
    description: 'Tem alguma coisinha especial escondida aqui.',
    kind: 'gift',
    surprise: true,
    image: { src: 'memories/album/lembranca-02.jpg', alt: 'Um beijo no rosto, com um fundo verde.' },
    body: [
      'Achou! Essa é uma das minhas fotos favoritas da gente.',
      'Toda vez que eu olho pra ela, só consigo pensar uma coisa:',
      'Eu amo essa mulher, meu Deus! KKKKK ❤️',
      'Você é o meu lugar favorito.',
    ],
  },
  {
    id: 'so-porque-sim',
    title: 'Só porque sim',
    description: 'Não existe motivo. Eu só queria deixar isso aqui.',
    kind: 'heart',
    body: [
      'Oi, meu amor.',
      'Passando por aqui só para lembrar que você é uma das partes mais bonitas da minha vida.',
      'Não precisa ter uma data especial, uma ocasião importante ou um motivo enorme para eu querer demonstrar meu carinho.',
      'Às vezes, eu só penso em você e sinto vontade de dizer que te amo.',
    ],
  },
  {
    id: 'futuro',
    title: 'Um pedacinho do futuro',
    description: 'Uma pequena mensagem sobre tudo que ainda quero viver com você.',
    kind: 'star',
    body: [
      'Se ainda existem tantos momentos que não vivemos, imagina quantas lembranças ainda podemos criar.',
      'Quero continuar descobrindo lugares, vivendo experiências, colecionando fotografias e encontrando motivos para sorrir ao seu lado.',
      'Ainda tem muito de nós esperando para acontecer.',
    ],
  },
];

/** O último segredo. Não depende dos outros: está disponível desde o início. */
export const LAST_SECRET: Secret = {
  id: 'mais-uma',
  title: 'Tem mais uma coisinha...',
  description: 'Uma caixinha diferente das outras.',
  kind: 'special',
  special: true,
  body: [
    'Você chegou até aqui e descobriu cada pedacinho que deixei escondido.',
    'Mas tem uma coisa que nunca precisaria de cadeado, senha ou segredo:',
    'O carinho que sinto por você.',
    'Esse nunca vai precisar ser encontrado. Quero continuar demonstrando todos os dias.',
  ],
};

/** Descobertas opcionais, escondidas na interface. */
export type HiddenKind = 'heart' | 'star' | 'key';

export interface Hidden {
  id: string;
  kind: HiddenKind;
  message: string;
}

export const HIDDEN: readonly Hidden[] = [
  { id: 'escondido-coracao', kind: 'heart', message: 'Você encontrou um carinho que estava escondidinho. ❤️' },
  { id: 'escondido-estrela', kind: 'star', message: 'Se eu pudesse guardar uma coisa em um potinho, seria a sensação boa de estar com você.' },
  { id: 'escondido-chave', kind: 'key', message: 'Essa chavinha não abre nenhuma porta. Ela só queria lembrar que o seu lugar no meu coração está sempre destrancado.' },
];

export const COPY = {
  title: 'Secret',
  subtitle: 'Nem tudo está à vista.',
  introLines: [
    'Shhhh... 🤫',
    'Você encontrou um cantinho que preparei especialmente para você.',
    'Existem algumas coisinhas escondidas por aqui. Algumas são pequenas, outras talvez façam seu coração sorrir.',
    'Pode explorar sem pressa. Cada descoberta guarda um pouquinho do meu carinho.',
  ],
  provisional: 'Conteúdo provisório',
  provisionalHint: 'Os textos são versões iniciais e alguns espaços esperam conteúdo real. Edite src/apps/secret/data.ts.',
  chestLabel: 'O baú de segredos',
  progress: (found: number, total: number) => `${found} de ${total} ${total === 1 ? 'segredo descoberto' : 'segredos descobertos'}`,
  hiddenFound: (n: number) => `${n} ${n === 1 ? 'escondidinho encontrado' : 'escondidinhos encontrados'}`,
  newBadge: 'Segredo descoberto!',
  back: 'Voltar ao baú',
  another: 'Descobrir outra coisinha',
  toDesktop: 'Voltar ao desktop',
  surpriseEmptyTitle: 'Aqui entra a surpresa',
  surpriseEmptyText: 'Uma foto, uma ilustração ou uma mensagem especial vai ficar neste cantinho.',
  stateNew: 'Ainda fechado',
  stateFound: 'Já descoberto',
} as const;
