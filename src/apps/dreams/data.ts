/**
 * Conteúdo do Dreams.exe. Para personalizar, edite apenas este arquivo:
 * troque, apague ou acrescente sonhos em SEED_DREAMS; nenhum componente visual muda.
 *
 * Os sonhos abaixo são sugestões de ponto de partida e não contam fatos sobre o casal.
 * Sonhos que a Lari cadastrar no próprio app ficam guardados no navegador dela.
 */

export type DreamCategory = 'aventuras' | 'momentos' | 'grandes' | 'simples';

/** Nomes dos desenhos disponíveis (veja icons.ts). */
export type DreamIcon = 'star' | 'moon' | 'heart' | 'sun' | 'camera' | 'plane' | 'cake' | 'film' | 'mountain' | 'house';

export interface Realized {
  /** Data em que foi vivido, no formato AAAA-MM-DD. */
  date?: string;
  /** Uma recordação curta sobre como foi. */
  memory?: string;
  /** Foto: caminho dentro de public/ (ex.: 'dreams/por-do-sol.jpg') ou uma imagem já em data URL. */
  photo?: string;
}

export interface Dream {
  /** Identificador estável (é a chave do estado salvo). Não mude depois de publicar. */
  id: string;
  name: string;
  category: DreamCategory;
  description: string;
  /** Pequena mensagem (opcional). */
  message?: string;
  icon: DreamIcon;
  /** Posição da estrela no céu, de 0 a 100. */
  x: number;
  y: number;
  /** Quando foi cadastrado (ISO). Os sonhos de exemplo não têm. */
  createdAt?: string;
  /** Preencha para um sonho que já foi vivido; ele já aparece como realizado. */
  realized?: Realized;
}

/** Enquanto for true, o app mostra o selo discreto "Sonhos de exemplo". */
export const PROVISIONAL = true;

export const CATEGORIES: ReadonlyArray<{ id: DreamCategory; label: string; hint: string }> = [
  { id: 'aventuras', label: 'Pequenas aventuras', hint: 'Passeios, descobertas e coisas novas.' },
  { id: 'momentos', label: 'Momentos nossos', hint: 'Experiências simples que ficam melhores a dois.' },
  { id: 'grandes', label: 'Grandes sonhos', hint: 'Desejos maiores e planos para o futuro.' },
  { id: 'simples', label: 'Sonhos simples', hint: 'Os pequenos desejos que deixam a rotina mais bonita.' },
];

export const categoryLabel = (id: DreamCategory): string => CATEGORIES.find((category) => category.id === id)?.label ?? id;

export const SEED_DREAMS: readonly Dream[] = [
  /* ---------------------------- Pequenas aventuras ---------------------------- */
  {
    id: 'passeio-sem-plano',
    name: 'Fazer um passeio sem planejar muito',
    category: 'aventuras',
    description: 'Sair de casa com vontade de descobrir e deixar o dia decidir o caminho.',
    message: 'Não precisa ter mapa. Com você, qualquer desvio vira parte do passeio.',
    icon: 'sun',
    x: 14,
    y: 18,
  },
  {
    id: 'restaurante-especial',
    name: 'Descobrir um restaurante especial',
    category: 'aventuras',
    description: 'Achar um lugarzinho novo, escolher o que parecer mais gostoso e dividir tudo.',
    message: 'O melhor tempero vai ser sempre a sua companhia.',
    icon: 'cake',
    x: 32,
    y: 30,
  },
  {
    id: 'cidade-nova',
    name: 'Conhecer uma cidade nova',
    category: 'aventuras',
    description: 'Chegar sem conhecer nada e ir aprendendo as ruas juntinhos.',
    message: 'Uma cidade desconhecida fica bem mais bonita com a sua mão na minha.',
    icon: 'mountain',
    x: 18,
    y: 46,
  },

  /* ------------------------------ Momentos nossos ------------------------------ */
  {
    id: 'filme-juntinhos',
    name: 'Assistir a um filme juntinhos',
    category: 'momentos',
    description: 'Escolher um filme, ficar pertinho e comentar tudo no meio, sem ninguém pedir silêncio.',
    message: 'Tanto faz qual filme. O que eu quero é a sessão com você.',
    icon: 'film',
    x: 64,
    y: 14,
  },
  {
    id: 'receita-juntos',
    name: 'Preparar uma receita juntos',
    category: 'momentos',
    description: 'Bagunçar a cozinha, errar um pouquinho e comer o resultado, bom ou não.',
    message: 'Se queimar, a gente ri. Se der certo, a gente ri também.',
    icon: 'house',
    x: 82,
    y: 28,
  },
  {
    id: 'tradicao-do-casal',
    name: 'Criar uma tradição do casal',
    category: 'momentos',
    description: 'Escolher uma coisinha só nossa para repetir sempre, do jeito que a gente inventar.',
    message: 'Toda tradição começa com uma primeira vez. Podemos escolher a nossa.',
    icon: 'heart',
    x: 70,
    y: 44,
  },

  /* -------------------------------- Grandes sonhos -------------------------------- */
  {
    id: 'viagem-especial',
    name: 'Fazer uma viagem especial',
    category: 'grandes',
    description: 'Planejar com calma, escolher o destino e viver cada dia dessa viagem como se fosse o único.',
    message: 'Com você, a ida já é metade da graça.',
    icon: 'plane',
    x: 60,
    y: 66,
  },
  {
    id: 'lugar-desejado',
    name: 'Conhecer um lugar que nós dois desejamos',
    category: 'grandes',
    description: 'Um daqueles lugares que a gente sempre comenta e ainda não visitou. Um dia a gente vai.',
    message: 'Quando a hora chegar, vou lembrar que sonhamos com isso antes.',
    icon: 'star',
    x: 78,
    y: 78,
  },
  {
    id: 'plano-importante',
    name: 'Realizar um plano importante',
    category: 'grandes',
    description: 'Um passo grande, daqueles que a gente prepara com carinho e conquista junto.',
    message: 'Seja qual for, eu quero estar do seu lado.',
    icon: 'house',
    x: 91,
    y: 60,
  },

  /* --------------------------------- Sonhos simples --------------------------------- */
  {
    id: 'por-do-sol',
    name: 'Ver o pôr do sol juntinhos',
    category: 'simples',
    description: 'Encontrar um lugar bonito, sentar pertinho e assistir o céu mudar de cor.',
    message: 'Não precisa ser um dia extraordinário. Com você, até os momentos mais simples ficam especiais.',
    icon: 'sun',
    x: 10,
    y: 64,
  },
  {
    id: 'mais-fotografias',
    name: 'Tirar mais fotografias',
    category: 'simples',
    description: 'Registrar os dias comuns também, porque são eles que a gente vai querer lembrar.',
    message: 'Quero ter muitas fotos nossas rindo de coisas bobas.',
    icon: 'camera',
    x: 26,
    y: 80,
  },
  {
    id: 'piquenique',
    name: 'Fazer um piquenique',
    category: 'simples',
    description: 'Levar uma toalha, algo gostoso para beliscar e ficar o tempo que der vontade.',
    message: 'Qualquer gramado vira o melhor lugar do mundo.',
    icon: 'cake',
    x: 40,
    y: 64,
  },
  {
    id: 'tarde-tranquila',
    name: 'Passar uma tarde tranquila',
    category: 'simples',
    description: 'Sem pressa, sem agenda, só a gente e o tempo passando devagar.',
    message: 'Descansar do lado de quem a gente ama é um dos melhores programas que existem.',
    icon: 'moon',
    x: 44,
    y: 90,
  },
];

/* ------------------------------ Pequenas surpresas ------------------------------ */

export const SURPRISES = {
  /** Estrela escondida no Céu. */
  star: {
    x: 50,
    y: 50,
    message: 'Você encontrou uma estrela escondida. Ela só queria dizer que eu adoro imaginar o futuro ao seu lado.',
  },
  /** Constelação escondida em Nosso Universo. */
  constellation: {
    points: [
      { x: 40, y: 8 },
      { x: 48, y: 12 },
      { x: 56, y: 7 },
    ],
    message: 'Se o céu inteiro virasse um mapa, eu ainda escolheria caminhar até você.',
  },
} as const;

/* ---------------------------------- Textos ---------------------------------- */

export const COPY = {
  title: 'Dreams.exe',
  subtitle: 'Sonhos para viver juntos.',
  introLines: [
    'Existem sonhos que a gente guarda só para si. E existem aqueles que ficam ainda mais bonitos quando imaginamos viver juntinhos.',
    'Aqui estão alguns pedacinhos do futuro que eu quero descobrir ao seu lado.',
  ],
  introOpen: 'Ver o céu',
  provisional: 'Sonhos de exemplo',
  provisionalHint: 'São sugestões. Edite src/apps/dreams/data.ts para colocar os sonhos de vocês.',

  tabSky: 'Céu',
  tabCards: 'Cartões',
  tabUniverse: 'Nosso Universo',
  tabsLabel: 'Ver',
  filterAll: 'Todos',
  filtersLabel: 'Categorias',
  addDream: 'Novo sonho',
  skyHint: 'Toque em uma estrela para abrir o sonho.',
  summary: (total: number, done: number) =>
    `${total} ${total === 1 ? 'sonho guardado' : 'sonhos guardados'}${done > 0 ? ` · ${done} ${done === 1 ? 'já virou lembrança' : 'já viraram lembrança'}` : ''}`,

  universePhrase: 'Talvez o futuro seja só um monte de pequenos momentos que ainda não vivemos. E eu quero descobrir cada um deles com você.',
  tagline: 'Seis meses de histórias, e um universo inteiro de sonhos pela frente.',
  newStar: 'Uma estrela nova acendeu no céu de vocês.',

  statusDream: 'Sonhando',
  statusWaiting: 'Nos espera',
  statusDone: 'Realizado',

  back: 'Voltar ao céu',
  waitButton: 'Esse sonho ainda nos espera.',
  waitMessage: 'Um dia, a gente transforma essa estrelinha em lembrança.',
  waitOff: 'Tudo bem, a estrela continua aqui, sem pressa.',
  doneButton: 'Já vivemos este sonho',
  doneMessage: 'Olha só... um sonho a menos na lista e uma lembrança a mais na nossa história.',
  memoryTitle: 'Nossa lembrança',
  memoryEmpty: 'Ainda sem recordação escrita. Quando quiser, conte como foi.',
  editMemory: 'Editar lembrança',
  undoDone: 'Voltar a sonhar',
  formDate: 'Quando foi?',
  formMemory: 'Como foi viver esse momento?',
  formMemoryHint: 'Opcional, só umas linhas.',
  formPhoto: 'Foto',
  formPhotoPick: 'Escolher uma foto',
  formPhotoChange: 'Trocar foto',
  formPhotoRemove: 'Tirar foto',
  formPhotoError: 'Não consegui usar essa imagem. Tente outra foto.',
  formSave: 'Guardar lembrança',
  formCancel: 'Cancelar',

  addTitle: 'Um sonho novo',
  addIntro: 'Escreva do seu jeito. Só o nome é obrigatório.',
  fieldName: 'Nome do sonho',
  fieldNamePlaceholder: 'Ex.: Ver uma chuva de estrelas',
  fieldCategory: 'Categoria',
  fieldDescription: 'Descrição',
  fieldDescriptionPlaceholder: 'Como você imagina esse momento?',
  fieldMessage: 'Mensagem (opcional)',
  fieldMessagePlaceholder: 'Um recado carinhoso para esse sonho',
  fieldIcon: 'Desenho',
  nameRequired: 'Dê um nome ao sonho para acender a estrela.',
  addSave: 'Acender no céu',
  addCancel: 'Cancelar',
  full: 'O céu está cheio por enquanto. Que lindo problema!',
} as const;

/** Limites de tamanho dos textos digitados. */
export const LIMITS = { name: 60, description: 280, message: 280, memory: 600, custom: 60 } as const;
