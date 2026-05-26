import { BookSummary } from "./types";

export interface CuratedItem {
  id: string;
  title: string;
  author: string;
  tagline: string;
  category: string;
  coverColor: string;
  coverImage?: string;
  authorImage?: string;
  durationMin: number;
  summary: BookSummary;
  quiz: {
    question: string;
    options: string[];
    answer: number;
    explanation: string;
  }[];
}

export const curatedBooks: CuratedItem[] = [
  {
    id: "habitos-atomicos",
    title: "Hábitos Atômicos",
    author: "James Clear",
    tagline: "Pequenas mudanças, resultados extraordinários.",
    category: "Desenvolvimento Pessoal",
    coverColor: "from-blue-700 to-teal-900",
    coverImage: "https://books.google.com/books/content?id=8beWDwAAQBAJ&printsec=frontcover&img=1&zoom=1",
    authorImage: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=300&h=300",
    durationMin: 12,
    summary: {
      title: "Hábitos Atômicos",
      author: "James Clear",
      tagline: "Pequenas mudanças, resultados extraordinários.",
      category: "Desenvolvimento Pessoal",
      coverColor: "from-blue-700 to-teal-900",
      coverImage: "https://books.google.com/books/content?id=8beWDwAAQBAJ&printsec=frontcover&img=1&zoom=1",
      authorImage: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=300&h=300",
      durationMin: 12,
      overview: "James Clear apresenta um método prático e científico para criar bons hábitos e eliminar os ruins. A tese central é de que pequenas melhorias contínuas de apenas 1% todos os dias acumulam-se e geram transformações massivas ao longo do tempo. O autor desmistifica o conceito de que é preciso ter força de vontade inabalável, focando no design do ambiente e na compreensão de como nosso cérebro responde a estímulos e recompensas.",
      mainPoints: [
        {
          title: "O Poder dos 1% ao Dia",
          content: "Pequenas melhorias diárias parecem insignificantes isoladamente, mas criam um efeito composto gigantesco a longo prazo. Fazer 1% melhor todos os dias por um ano torna você 37 vezes melhor no final.",
          icon: "trending-up"
        },
        {
          title: "Foque em Sistemas, Não em Metas",
          content: "As metas estabelecem a direção, mas os sistemas são os processos que levam aos resultados. Vencedores e perdedores têm as mesmas metas; a diferença real está nos sistemas que cada um executa.",
          icon: "target"
        },
        {
          title: "Mudança Baseada em Identidade",
          content: "A verdadeira mudança de comportamento ocorre quando você muda quem você acredita que é. Em vez de focar no que deseja alcançar (resultados), mude as crenças sobre sua identidade (quem você é).",
          icon: "brain"
        },
        {
          title: "As Quatro Leis da Mudança de Hábito",
          content: "Para criar um bom hábito: torne-o Claro (estímulo), Atraente (desejo), Fácil (resposta) e Satisfatório (recompensa). Para eliminar um hábito ruim, faça exatamente o oposto.",
          icon: "book-open"
        }
      ],
      focusPoints: [
        {
          theme: "Acoplamento de Hábitos e Design de Ambiente",
          insights: "O autor ensina que a força de vontade é superestimada em relação ao ambiente físico. É muito mais fácil praticar bons hábitos quando os gatilhos estão visíveis diante de nós, e mais fácil cessar os ruins quando ocultamos esses gatilhos da nossa visão direta."
        },
        {
          theme: "O Platô de Potencial Latente",
          insights: "Muitas vezes, as pessoas abandonam novos hábitos na fase inicial porque esperam uma evolução linear. Na verdade, os resultados são retardados e frequentemente surgem de forma abrupta após cruzarmos o platô de esforço acumulado."
        }
      ],
      authorParallels: [
        {
          lifeEvent: "Sobrevivente de um Acidente Grave de Beisebol",
          bookConnection: " James Clear sofreu uma lesão cerebral gravíssima no ensino médio que o colocou em coma induzido. Sua reabilitação meticulosa exigiu que ele criasse mini-hábitos diários minúsculos de descanso, estudo e fisioterapia física para retomar o controle de sua vida académica e atlética, provando na prática sua teoria."
        }
      ],
      keyQuotes: [
        "Você não atinge o nível de suas metas. Você cai ao nível de seus sistemas.",
        "Os hábitos são os juros compostos do autoaperfeiçoamento.",
        "A verdadeira mudança de hábito não é sobre ter, mas sobre se tornar."
      ],
      actionPlan: [
        "Escreva seu diário de hábitos atual para identificar quais são automáticos.",
        "Use o acoplamento: 'Depois de [Hábito Atual], eu farei [Novo Hábito]'.",
        "Redesenhe seu quarto colocando a garrafa de água na mesa ou escondendo o controle da TV.",
        "Aplique a regra dos 2 minutos: comece o hábito em um formato que leve menos de 2 minutos para fazer."
      ]
    },
    quiz: [
      {
        question: "Qual é a diferença fundamental entre Metas e Sistemas segundo James Clear?",
        options: [
          "Metas servem para vencer e Sistemas apenas para registrar os dados.",
          "Metas definem a direção do seu progresso, enquanto Sistemas são os processos diários para alcançá-la.",
          "Sistemas são menos importantes do que foco e obstinação extrema em bater metas.",
          "As Metas cuidam do dia a dia enquanto Sistemas são feitos no planejamento anual."
        ],
        answer: 1,
        explanation: "As metas nos guiam, mas só alcançamos o sucesso executando e otimizando os processos cotidianos, que são os sistemas."
      },
      {
        question: "Quais são as quatro etapas do loop do hábito defendidas no livro?",
        options: [
          "Gatilho, Desejo, Resposta e Recompensa.",
          "Ação, Reação, Reflexão e Punição.",
          "Planejamento, Força de Vontade, Execução e Descanso.",
          "Rotina, Insistência, Saturação e Glória."
        ],
        answer: 0,
        explanation: "O cérebro processa hábitos em quatro estágios simples: Gatilho (estímulo), Desejo (motivação), Resposta (ação) e Recompensa (prazer/satisfação)."
      }
    ]
  },
  {
    id: "o-alquimista",
    title: "O Alquimista",
    author: "Paulo Coelho",
    tagline: "Quando você quer alguma coisa, todo o universo conspira.",
    category: "Ficção & Filosofia",
    coverColor: "from-amber-600 to-yellow-950",
    coverImage: "https://books.google.com/books/content?id=jN25DwAAQBAJ&printsec=frontcover&img=1&zoom=1",
    authorImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300&h=300",
    durationMin: 10,
    summary: {
      title: "O Alquimista",
      author: "Paulo Coelho",
      tagline: "Quando você quer alguma coisa, todo o universo conspira.",
      category: "Ficção & Filosofia",
      coverColor: "from-amber-600 to-yellow-950",
      coverImage: "https://books.google.com/books/content?id=jN25DwAAQBAJ&printsec=frontcover&img=1&zoom=1",
      authorImage: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=300&h=300",
      durationMin: 10,
      overview: "O Alquimista conta a história do jovem pastor espanhol Santiago, que parte de sua terra natal na Andaluzia em direção ao deserto do Egito em busca de um tesouro escondido perto das Pirâmides. No caminho, ele descobre o conceito da Lenda Pessoal — o verdadeiro propósito de vida de um indivíduo — e aprende a ler os sinais do Universo, a ouvir o próprio coração e a compreender a Alma do Mundo.",
      mainPoints: [
        {
          title: "A Jornada da Lenda Pessoal",
          content: "A Lenda Pessoal representa a única e verdadeira missão de cada pessoa na Terra. Seguir esse instinto exige coragem para abandonar o conforto da rotina comum.",
          icon: "compass"
        },
        {
          title: "A Linguagem dos Sinais",
          content: "O universo comunica-se através de presságios e sinais cotidianos. Para o atento, pequenos eventos fortuitos funcionam como guias invisíveis no caminho correto.",
          icon: "lightbulb"
        },
        {
          title: "A Alma do Mundo",
          content: "Tudo na Terra faz parte de uma única energia unificada primordial. Quando desejamos algo de forma pura e profunda, entramos em sintonia direta com essa força cósmica.",
          icon: "heart"
        }
      ],
      focusPoints: [
        {
          theme: "O Medo do Fracasso como Obstáculo",
          insights: "O pastor é constantemente tentado a parar a jornada espiritual para viver uma vida confortável como pastor ou comerciante. O alquimista ensina que o medo de sofrer é pior do que o próprio sofrimento."
        }
      ],
      authorParallels: [
        {
          lifeEvent: "A Peregrinação a Santiago de Compostela",
          bookConnection: "Antes de escrever este best-seller internacional, Paulo Coelho cruzou o Caminho de Santiago a pé nos anos 80. Essa longa jornada mística de autodescoberta e solidão serviu de inspiração direta para a caminhada física e existencial de Santiago no deserto."
        }
      ],
      keyQuotes: [
        "Quando você quer alguma coisa, todo o Universo conspira para que você realize seu desejo.",
        "Só existe uma coisa que torna um sonho impossível: o medo de fracassar.",
        "Escute o seu coração. Ele conhece todas as coisas."
      ],
      actionPlan: [
        "Identifique qual é o seu principal objetivo reprimido por medo de julgamento dos outros.",
        "Preste atenção ativa a três sincronicidades cotidianas e anote-as.",
        "Reserve 10 minutos de silêncio absoluto para acalmar a mente e 'escutar o próprio coração'.",
        "Aceite que as mudanças de rumo inesperadas na vida servem para direcionar você à sua meta."
      ]
    },
    quiz: [
      {
        question: "Qual é o termo usado no livro para definir o verdadeiro propósito ou chamado de vida de uma pessoa?",
        options: [
          "Destino Supremo",
          "Alquimia do Ser",
          "Lenda Pessoal",
          "Destinação Oculta"
        ],
        answer: 2,
        explanation: "A Lenda Pessoal é a missão que Deus e o Universo reservam para a realização máxima do indivíduo na Terra."
      }
    ]
  },
  {
    id: "dom-casmurro",
    title: "Dom Casmurro",
    author: "Machado de Assis",
    tagline: "A dúvida eterna que espelha as contradições da alma humana.",
    category: "Clássicos da Literatura",
    coverColor: "from-stone-800 to-rose-950",
    coverImage: "https://static.wixstatic.com/media/5801fd_4de6ed5dc5ea458094e4268b05378b79~mv2.jpg/v1/fill/w_640,h_1000,al_c,q_85,usm_0.66_1.00_0.01/5801fd_4de6ed5dc5ea458094e4268b05378b79~mv2.jpg",
    authorImage: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=300&h=300",
    durationMin: 15,
    summary: {
      title: "Dom Casmurro",
      author: "Machado de Assis",
      tagline: "A dúvida eterna que espelha as contradições da alma humana.",
      category: "Clássicos da Literatura",
      coverColor: "from-stone-800 to-rose-950",
      coverImage: "https://static.wixstatic.com/media/5801fd_4de6ed5dc5ea458094e4268b05378b79~mv2.jpg/v1/fill/w_640,h_1000,al_c,q_85,usm_0.66_1.00_0.01/5801fd_4de6ed5dc5ea458094e4268b05378b79~mv2.jpg",
      authorImage: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=300&h=300",
      durationMin: 15,
      overview: "Narrado em primeira pessoa pelo amargurado e idoso Bento Santiago (Bentinho), Dom Casmurro reconstrói as memórias de sua infância no Rio de Janeiro do século XIX, seu seminário religioso e, acima de tudo, o avassalador amor de sua vida por Capitu. A obra gira inteiramente em torno do ciúme e da paranoia psicológica do protagonista, que se convence de que Capitu manteve um relacionamento extraconjugal com seu melhor amigo Escobar, deixando para o leitor a eterna decisão sobre a traição ou o delírio paranoico do narrador.",
      mainPoints: [
        {
          title: "A Perspectiva Narrativa Unilateral",
          content: "Bentinho escreve sua autobiografia como advogado de acusação contra Capitu. Toda a trama é filtrada pelo seu ceticismo doentio, o que o torna um narrador eminentemente não confiável.",
          icon: "lock"
        },
        {
          title: "Olhos de Ressaca",
          content: "Capitu é descrita com 'olhos de ressaca, que trazem uma força que arrasta para dentro, como a ressaca do mar'. Ela representa a complexidade e a força feminina em um ambiente patriarcal rígido.",
          icon: "award"
        },
        {
          title: "A Obsessão e a Ruína das Relações",
          content: "A ruína espiritual de de Bentinho decorre não de uma confirmação real da traição, mas de sua obsessão crônica em enxergar padrões e semelhanças que alimentam seu ciúme patológico.",
          icon: "shield"
        }
      ],
      focusPoints: [
        {
          theme: "Dualidade de Sentimentos e Realidade Subjetiva",
          insights: "Machado de Assis constrói um quebra-cabeça existencial. O livro não é sobre adultério, mas sobre a facilidade com que o ser humano molda a realidade para se justificar por suas próprias fraquezas e inseguranças internas."
        }
      ],
      authorParallels: [
        {
          lifeEvent: "Epilepsia, Gagueira e Origem Humilde de Machado",
          bookConnection: "Machado de Assis cresceu com poucos recursos, sofria de gagueira and ataques epiléticos frequentes. Essa posição de observador marginalizado e estigmatizado socialmente deu a ele um olhar profundamente clínico, irônico, cético e desconfiado sobre o comportamento refinado, mas hipócrita, da elite carioca representada por Bentinho."
        }
      ],
      keyQuotes: [
        "Capitu, apesar daqueles olhos de ressaca, era uma criatura de gênio alegre.",
        "O ciúme é um monstro que se cria a si mesmo, e de si mesmo nasce.",
        "A vida é uma ópera, Bentinho..."
      ],
      actionPlan: [
        "Identifique situações em que sua interpretação de um fato foi distorcida pelo medo.",
        "Evite tomar decisões sérias baseado estritamente em intuições de desconfiança unilateral.",
        "Pratique escutar o ponto de vista oposto ativamente antes de formular suas teses.",
        "Reconheça a subjetividade humana: aquilo que consideramos verdade absoluta costuma ser apenas nossa própria versão dos fatos."
      ]
    },
    quiz: [
      {
        question: "Por que Bento Santiago é classificado como um 'narrador não confiável'?",
        options: [
          "Porque ele escreveu o livro bêbado.",
          "Porque a história é inteiramente contada de seu ponto de vista ciumento, sem que possamos ouvir o lado de Capitu.",
          "Porque ele esqueceu de vários capítulos importantes devido à idade avançada.",
          "Porque Capitu era advogada e provou que ele mentia no tribunal."
        ],
        answer: 1,
        explanation: "Sendo Bentinho o único narrador e um homem imensamente ciumento, suas memórias de traição são altamente subjetivas e carecem de testemunhas objetivas imparciais."
      }
    ]
  }
];
