/**
 * Conteúdo do Mood. Para personalizar, edite apenas este arquivo:
 * mensagens, sentimentos novos ou removidos, listas de "mais carinho" e de surpresinhas.
 * Nenhum componente visual precisa mudar.
 *
 * Privacidade: o Mood NÃO guarda nada sobre o que a pessoa escolhe. Nada vai para o
 * armazenamento do navegador, para estatísticas, para servidores ou para notificações.
 *
 * `face` e `animation` escolhem o desenho e o movimento entre os que existem em art.ts.
 */
import type { AnimationId, FaceId } from './art';

/** Um parágrafo ou uma lista de itens (aparece como marcadores). */
export type Block = string | { list: readonly string[] };

export interface Feeling {
  /** Identificador estável. */
  id: string;
  name: string;
  /** Frase curta que aparece no cartão. */
  description: string;
  /** Carinha do personagem. */
  face: FaceId;
  /** Movimento da ilustração ao escolher o sentimento. */
  animation: AnimationId;
  /** Mensagem principal, bloco a bloco. */
  message: readonly Block[];
  /** Mensagens curtas extras, usadas em "Preciso de mais carinho." junto com COMFORT_MESSAGES. */
  extras: readonly string[];
}

export const FEELINGS: readonly Feeling[] = [
  {
    id: 'feliz',
    name: 'Feliz',
    description: 'Hoje o coração está sorrindo.',
    face: 'happy',
    animation: 'sunshine',
    message: [
      'Ahhh, que bom saber disso, meu amor! ❤️',
      'Espero que seu dia continue cheio de coisinhas boas, momentos leves e motivos para sorrir.',
      'Queria muito estar pertinho para aproveitar um pouquinho dessa felicidade com você.',
      'E não esquece: seu sorriso é uma das minhas coisas favoritas.',
    ],
    extras: [
      'Que bom ver você assim. Guarda esse sorriso com carinho, porque ele deixa tudo mais bonito.',
      'Se der vontade, divide essa alegria com quem você ama. Eu adoraria ouvir tudo.',
    ],
  },
  {
    id: 'apaixonada',
    name: 'Apaixonada',
    description: 'O coração está cheio de amor.',
    face: 'love',
    animation: 'approach',
    message: [
      'Olha só quem está com o coração cheio de amor! KKKKK.',
      'Queria que você soubesse que o meu também tem um espaço todinho seu.',
      'É muito bom poder viver essa história com você, meu amor. Que a gente nunca perca essa vontade de demonstrar o quanto é bom ter um ao outro.',
    ],
    extras: [
      'O amor fica ainda mais bonito quando a gente tem coragem de mostrar. Eu gosto muito de mostrar o meu para você.',
      'Se eu pudesse, te daria agora um abraço demorado só para dizer isso sem palavras.',
    ],
  },
  {
    id: 'saudade',
    name: 'Com saudade',
    description: 'Querendo um abraço daqueles.',
    face: 'miss',
    animation: 'hug-heart',
    message: [
      'Meu amor, queria poder diminuir qualquer distância agora e aparecer aí só para te abraçar.',
      'Sabe aqueles abraços em que a gente não precisa falar nada? É um desses que eu queria te dar.',
      'Enquanto não posso, fica aqui um pedacinho do meu carinho.',
      'Estou com você, mesmo quando não estou pertinho.',
    ],
    extras: [
      'A saudade é só o jeito do coração dizer que alguém é importante. E você é, demais.',
      'Fecha os olhos um instante e imagina o abraço. Eu estou nele, bem apertadinho.',
    ],
  },
  {
    id: 'cansadinha',
    name: 'Cansadinha',
    description: 'Precisando descansar um pouquinho.',
    face: 'tired',
    animation: 'rest',
    message: [
      'Ei, minha menina, vai com calma.',
      'Você não precisa dar conta de tudo ao mesmo tempo. Pode descansar, respirar e deixar algumas coisas para depois.',
      'Queria poder preparar um cantinho confortável para você, te dar um abraço e deixar o mundo esperar um pouquinho.',
      'Cuida de você, meu amor. Você também merece todo esse carinho.',
    ],
    extras: [
      'Hoje o mais importante é descansar. O resto pode esperar.',
      'Um copo de água, um cobertorzinho e um tempinho só seu. Você merece cada pedacinho disso.',
    ],
  },
  {
    id: 'tristinha',
    name: 'Tristinha',
    description: 'Hoje não está sendo um dia tão bom.',
    face: 'sad',
    animation: 'comfort',
    message: [
      'Meu amor, queria muito poder estar aí agora para te abraçar.',
      'Não precisa fingir que está tudo bem, nem encontrar palavras para explicar o que está sentindo.',
      'Se hoje estiver difícil, vamos com calma. Você não precisa resolver tudo agora.',
      'Só quero que lembre que é muito amada e que merece carinho também nos dias em que não consegue sorrir.',
      'Um abraço bem apertadinho para você. ❤️',
    ],
    extras: [
      'Você não precisa melhorar hoje. Só precisa se permitir sentir, e eu fico com você.',
      'Um dia difícil não diz nada sobre o quanto você é querida. E você é muito querida.',
    ],
  },
  {
    id: 'ansiosa',
    name: 'Ansiosa',
    description: 'Com a cabeça cheia de pensamentos.',
    face: 'anxious',
    animation: 'breathe',
    message: [
      'Respira um pouquinho, meu amor.',
      'Nem tudo precisa ser resolvido agora. Você pode ir devagar, um passinho de cada vez.',
      'Não precisa carregar o mundo inteiro nas costas.',
      'Queria poder segurar sua mão e te lembrar que você não precisa enfrentar cada momento com pressa.',
      'Vai ficar tudo bem um passo de cada vez.',
    ],
    extras: [
      'Sente os pés no chão e solta o ar bem devagar. Eu estou aqui do seu lado.',
      'Um passinho de cada vez já é caminho. Não tem pressa nenhuma.',
    ],
  },
  {
    id: 'carinho',
    name: 'Precisando de carinho',
    description: 'Solicitação urgente de abraços.',
    face: 'needy',
    animation: 'heart-rain',
    message: [
      'ALERTA DE PRIORIDADE MÁXIMA! ❤️',
      'Foi identificada uma necessidade urgente de:',
      { list: ['Abraços apertadinhos.', 'Beijinhos na testa.', 'Cafuné.', 'Carinho sem limite.', 'Um pouquinho de atenção extra.'] },
      'Sua solicitação foi recebida e está sendo tratada com muito amor.',
      'Se eu estivesse aí, já teria começado a cumprir tudo isso.',
    ],
    extras: [
      'Pedido aprovado com prioridade máxima: abraço apertado, beijinho e muito amor a caminho.',
      'Se eu pudesse, passava o dia inteiro te fazendo cafuné.',
    ],
  },
  {
    id: 'quietinha',
    name: 'Quietinha',
    description: 'Só querendo ficar no próprio cantinho.',
    face: 'quiet',
    animation: 'window',
    message: [
      'Então vamos deixar o mundo um pouquinho mais silencioso, meu amor.',
      'Você não precisa conversar, explicar nada ou fazer alguma coisa só para agradar alguém.',
      'Pode ficar no seu cantinho, descansar e aproveitar seu tempo.',
      'Só queria deixar um lembrete: mesmo nos momentos mais quietinhos, você continua sendo muito especial para mim.',
    ],
    extras: [
      'Fica o tempo que quiser no seu cantinho. Eu respeito o seu silêncio e continuo aqui.',
      'Não precisa responder nada. Só quero que você saiba que estou torcendo por você.',
    ],
  },
];

/** Respostas curtas de "Preciso de mais carinho." (valem para qualquer sentimento). */
export const COMFORT_MESSAGES: readonly string[] = [
  'Se eu pudesse, te colocaria no abraço mais apertadinho do mundo agora.',
  'Você é uma das partes mais bonitas da minha vida.',
  'Não esquece de se tratar com o mesmo carinho que merece receber.',
  'Um beijinho na testa, um abraço demorado e todo o meu amor para você.',
];

/** Mensagens de "Uma surpresinha?". */
export const SURPRISE_MESSAGES: readonly string[] = [
  'Você é meu pensamento favorito em muitos momentos do dia.',
  'Se eu pudesse escolher um lugar para estar agora, provavelmente seria pertinho de você.',
  'Passando para lembrar que você é muito especial para mim.',
  'Espero que você nunca esqueça o quanto merece ser feliz.',
];

export const COPY = {
  title: 'Mood',
  subtitle: 'Como você está hoje?',
  greeting: 'Oi, meu amor! ❤️',
  intro: [
    'Como está esse coração hoje?',
    'Não precisa escolher a resposta perfeita. Pode escolher o que mais combina com você agora. Seja qual for o sentimento, preparei um carinho para você.',
  ],
  gridLabel: 'Sentimentos',
  closing: 'Todos os seus sentimentos têm espaço aqui. Você é amada em todos eles.',
  mainMessage: 'Você não precisa estar bem o tempo inteiro para continuar sendo amada.',
  moreLove: 'Preciso de mais carinho.',
  surprise: 'Uma surpresinha?',
  noteMoreLove: 'Mais um carinho',
  noteSurprise: 'Surpresinha',
  another: 'Escolher outro sentimento',
  toDesktop: 'Voltar para o desktop',
  backTop: 'Escolher outro sentimento',
} as const;
