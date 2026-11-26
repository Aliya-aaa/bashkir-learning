import { Word, Lesson, GameLevel, Story, Achievement } from '../types';


export const INITIAL_WORDS: Word[] = [
  // Приветствия и Знакомство
  {
    id: 'w1',
    bashkir: 'Һаумыһығыҙ',
    russian: 'Здравствуйте',
    transcription: '[һаумыһығыҙ]',
    exampleBashkir: 'Һаумыһығыҙ, хәлдәрегеҙ нисек?',
    exampleRussian: 'Здравствуйте, как ваши дела?',
    topic: 'greetings',
    difficulty: 'A1',
  },
  {
    id: 'w2',
    bashkir: 'Сәләм',
    russian: 'Привет',
    transcription: '[сәләм]',
    exampleBashkir: 'Сәләм, дуҫым!',
    exampleRussian: 'Привет, мой друг!',
    topic: 'greetings',
    difficulty: 'A1',
  },
  {
    id: 'w3',
    bashkir: 'Рәхмәт',
    russian: 'Спасибо',
    transcription: '[рәхмәт]',
    exampleBashkir: 'Ярҙамығыҙ өсөн ҙур рәхмәт.',
    exampleRussian: 'Большое спасибо за вашу помощь.',
    topic: 'greetings',
    difficulty: 'A1',
  },
  {
    id: 'w4',
    bashkir: 'Дуҫлыҡ',
    russian: 'Дружба',
    transcription: '[дуҫлыҡ]',
    exampleBashkir: 'Беҙҙең дуҫлыҡ бик көслө.',
    exampleRussian: 'Наша дружба очень крепкая.',
    topic: 'greetings',
    difficulty: 'A1',
  },

  // Семья
  {
    id: 'w5',
    bashkir: 'Ғаилә',
    russian: 'Семья',
    transcription: '[ғаилә]',
    exampleBashkir: 'Минең ғаиләм ҙур һәм татыу.',
    exampleRussian: 'Моя семья большая и дружная.',
    topic: 'family',
    difficulty: 'A1',
  },
  {
    id: 'w6',
    bashkir: 'Әсәй',
    russian: 'Мама',
    transcription: '[әсәй]',
    exampleBashkir: 'Әсәй тәмле аш бешерә.',
    exampleRussian: 'Мама готовит вкусный суп.',
    topic: 'family',
    difficulty: 'A1',
  },
  {
    id: 'w7',
    bashkir: 'Атай',
    russian: 'Папа',
    transcription: '[атай]',
    exampleBashkir: 'Атай эштән ҡайтты.',
    exampleRussian: 'Папа вернулся с работы.',
    topic: 'family',
    difficulty: 'A1',
  },
  {
    id: 'w8',
    bashkir: 'Ҡусты',
    russian: 'Младший брат',
    transcription: '[ҡусты]',
    exampleBashkir: 'Минең ҡустым мәктәптә уҡый.',
    exampleRussian: 'Мой младший брат учится в школе.',
    topic: 'family',
    difficulty: 'A1',
  },
  {
    id: 'w9',
    bashkir: 'Өләсәй',
    russian: 'Бабушка',
    transcription: '[өләсәй]',
    exampleBashkir: 'Өләсәй беҙгә әкиәт һөйләй.',
    exampleRussian: 'Бабушка рассказывает нам сказку.',
    topic: 'family',
    difficulty: 'A1',
  },

  // Еда
  {
    id: 'w10',
    bashkir: 'Икмәк',
    russian: 'Хлеб',
    transcription: '[икмәк]',
    exampleBashkir: 'Өҫтәлдә йылы икмәк тора.',
    exampleRussian: 'На столе стоит тёплый хлеб.',
    topic: 'food',
    difficulty: 'A1',
  },
  {
    id: 'w11',
    bashkir: 'Һурпа',
    russian: 'Бульон / Суп',
    transcription: '[һурпа]',
    exampleBashkir: 'Ҡайнар һурпа бик файҙалы.',
    exampleRussian: 'Горячий бульон очень полезен.',
    topic: 'food',
    difficulty: 'A1',
  },
  {
    id: 'w12',
    bashkir: 'Еләк',
    russian: 'Ягода',
    transcription: '[еләк]',
    exampleBashkir: 'Урманда ҡыҙыл еләк бешкән.',
    exampleRussian: 'В лесу поспела красная ягода.',
    topic: 'food',
    difficulty: 'A1',
  },

  // Университет и учёба
  {
    id: 'w13',
    bashkir: 'Китап',
    russian: 'Книга',
    transcription: '[китап]',
    exampleBashkir: 'Был китап бик ҡыҙыҡлы.',
    exampleRussian: 'Эта книга очень интересная.',
    topic: 'university',
    difficulty: 'A1',
  },
  {
    id: 'w14',
    bashkir: 'Дәрес',
    russian: 'Урок / Занятие',
    transcription: '[дәрес]',
    exampleBashkir: 'Башҡорт теле дәресе башланды.',
    exampleRussian: 'Урок башкирского языка начался.',
    topic: 'university',
    difficulty: 'A1',
  },
  {
    id: 'w15',
    bashkir: 'Белем',
    russian: 'Знание',
    transcription: '[белем]',
    exampleBashkir: 'Белем — иң ҙур байлыҡ.',
    exampleRussian: 'Знание — самое большое богатство.',
    topic: 'university',
    difficulty: 'A2',
  },

  // Город, природа и время
  {
    id: 'w16',
    bashkir: 'Урам',
    russian: 'Улица',
    transcription: '[урам]',
    exampleBashkir: 'Беҙҙең урам киң һәм таҙа.',
    exampleRussian: 'Наша улица широкая и чистая.',
    topic: 'city',
    difficulty: 'A1',
  },
  {
    id: 'w17',
    bashkir: 'Ваҡыт',
    russian: 'Время',
    transcription: '[ваҡыт]',
    exampleBashkir: 'Минең буш ваҡытым бар.',
    exampleRussian: 'У меня есть свободное время.',
    topic: 'numbers',
    difficulty: 'A1',
  },
  {
    id: 'w18',
    bashkir: 'Байрам',
    russian: 'Праздник',
    transcription: '[байрам]',
    exampleBashkir: 'Бөгөн ҙур милли байрам.',
    exampleRussian: 'Сегодня большой национальный праздник.',
    topic: 'daily',
    difficulty: 'A2',
  }
];

export const WORDLE_DICTIONARY_5_LETTERS: { word: string; translation: string }[] = [
  { word: 'СӘЛӘМ', translation: 'Привет' },
  { word: 'ҒАИЛӘ', translation: 'Семья' },
  { word: 'ҠУСТЫ', translation: 'Младший брат' },
  { word: 'ИКМӘК', translation: 'Хлеб' },
  { word: 'ҺУРПА', translation: 'Бульон / суп' },
  { word: 'КИТАП', translation: 'Книга' },
  { word: 'ДӘРЕС', translation: 'Урок' },
  { word: 'БЕЛЕМ', translation: 'Знание' },
  { word: 'ВАҠЫТ', translation: 'Время' },
  { word: 'БАҠСА', translation: 'Сад' },
  { word: 'ЙЫЛҒА', translation: 'Река' },
  { word: 'УРМАН', translation: 'Лес' },
  { word: 'ҠАЛАҠ', translation: 'Ложка' },
  { word: 'ТАУЫШ', translation: 'Голос / звук' },
  { word: 'ЙӨРӘК', translation: 'Сердце' },
  { word: 'КҮҢЕЛ', translation: 'Душа / настроение' },
];

export const INITIAL_LESSONS: Lesson[] = [
  {
    id: 'lesson-1',
    title: 'Первые слова и приветствия',
    topic: 'greetings',
    topicLabel: 'Приветствия',
    difficulty: 'A1',
    description: 'Научитесь здороваться, благодарить и начинать дружеский разговор на башкирском языке.',
    wordIds: ['w1', 'w2', 'w3', 'w4'],
    xpReward: 50,
    exercises: [
      {
        id: 'ex-1-1',
        type: 'multiple-choice',
        question: 'Как сказать «Здравствуйте» на башкирском языке?',
        targetWordId: 'w1',
        options: ['Һаумыһығыҙ', 'Рәхмәт', 'Ғаилә', 'Китап'],
        correctAnswer: 'Һаумыһығыҙ',
        explanation: 'Форма «Һаумыһығыҙ» используется при уважительном обращении или к нескольким людям.'
      },
      {
        id: 'ex-1-2',
        type: 'multiple-choice',
        question: 'Выберите правильный перевод слова «Рәхмәт»:',
        targetWordId: 'w3',
        options: ['Привет', 'Спасибо', 'Дружба', 'Урок'],
        correctAnswer: 'Спасибо',
      },
      {
        id: 'ex-1-3',
        type: 'sentence-builder',
        question: 'Соберите фразу: «Привет, мой друг!»',
        targetWordId: 'w2',
        options: ['дуҫым!', 'Сәләм,', 'ҙур', 'китап'],
        correctAnswer: 'Сәләм, дуҫым!',
      }
    ]
  },
  {
    id: 'lesson-2',
    title: 'Моя семья (Минең ғаиләм)',
    topic: 'family',
    topicLabel: 'Семья',
    difficulty: 'A1',
    description: 'Изучите названия членов семьи и научитесь рассказывать о своих близких.',
    wordIds: ['w5', 'w6', 'w7', 'w8', 'w9'],
    xpReward: 60,
    exercises: [
      {
        id: 'ex-2-1',
        type: 'multiple-choice',
        question: 'Что означает слово «Әсәй»?',
        targetWordId: 'w6',
        options: ['Мама', 'Папа', 'Бабушка', 'Семья'],
        correctAnswer: 'Мама',
      },
      {
        id: 'ex-2-2',
        type: 'multiple-choice',
        question: 'Как по-башкирски будет «Семья»?',
        targetWordId: 'w5',
        options: ['Ғаилә', 'Ҡусты', 'Өләсәй', 'Урам'],
        correctAnswer: 'Ғаилә',
      },
      {
        id: 'ex-2-3',
        type: 'sentence-builder',
        question: 'Соберите предложение: «Мама готовит вкусный суп»',
        targetWordId: 'w6',
        options: ['аш', 'Әсәй', 'бешерә.', 'тәмле'],
        correctAnswer: 'Әсәй тәмле аш бешерә.',
      }
    ]
  },
  {
    id: 'lesson-3',
    title: 'Традиционная еда и угощения',
    topic: 'food',
    topicLabel: 'Еда',
    difficulty: 'A1',
    description: 'Базовая лексика о еде, хлебе, бульоне и лесных ягодах.',
    wordIds: ['w10', 'w11', 'w12'],
    xpReward: 50,
    exercises: [
      {
        id: 'ex-3-1',
        type: 'multiple-choice',
        question: 'Выберите перевод слова «Икмәк»:',
        targetWordId: 'w10',
        options: ['Хлеб', 'Суп', 'Ягода', 'Время'],
        correctAnswer: 'Хлеб',
      },
      {
        id: 'ex-3-2',
        type: 'multiple-choice',
        question: 'Как переводится слово «Һурпа»?',
        targetWordId: 'w11',
        options: ['Бульон / Суп', 'Праздник', 'Книга', 'Улица'],
        correctAnswer: 'Бульон / Суп',
      }
    ]
  },
  {
    id: 'lesson-4',
    title: 'Университет и знания',
    topic: 'university',
    topicLabel: 'Университет',
    difficulty: 'A2',
    description: 'Слова для учёбы, чтения книг и занятий в университете.',
    wordIds: ['w13', 'w14', 'w15'],
    xpReward: 70,
    exercises: [
      {
        id: 'ex-4-1',
        type: 'multiple-choice',
        question: 'Как переводится слово «Белем»?',
        targetWordId: 'w15',
        options: ['Знание', 'Книга', 'Урок', 'Время'],
        correctAnswer: 'Знание',
      },
      {
        id: 'ex-4-2',
        type: 'sentence-builder',
        question: 'Соберите фразу: «Эта книга очень интересная»',
        targetWordId: 'w13',
        options: ['бик', 'китап', 'Был', 'ҡыҙыҡлы.'],
        correctAnswer: 'Был китап бик ҡыҙыҡлы.',
      }
    ]
  }
];

export const INITIAL_GAME_LEVELS: GameLevel[] = [
  {
    id: 'level-1',
    levelNumber: 1,
    title: 'Уровень 1: Приветствия',
    topicLabel: 'Базовые слова и Wordle',
    description: 'Отгадайте базовое слово приветствия из 5 букв в игре Wordle.',
    gameType: 'wordle',
    requiredXpToUnlock: 0,
    xpReward: 40,
    config: { wordleTargetWord: 'СӘЛӘМ' }
  },
  {
    id: 'level-2',
    levelNumber: 2,
    title: 'Уровень 2: Знакомство',
    topicLabel: 'Выбор правильного перевода',
    description: 'Закрепите базовые слова вежливости и знакомства.',
    gameType: 'multiple-choice',
    requiredXpToUnlock: 30,
    xpReward: 45,
    config: {
      exercises: [
        {
          id: 'lvl2-ex1',
          type: 'multiple-choice',
          question: 'Что означает «Рәхмәт»?',
          targetWordId: 'w3',
          options: ['Спасибо', 'Привет', 'Семья', 'Хлеб'],
          correctAnswer: 'Спасибо'
        },
        {
          id: 'lvl2-ex2',
          type: 'multiple-choice',
          question: 'Как сказать «Дружба»?',
          targetWordId: 'w4',
          options: ['Дуҫлыҡ', 'Ваҡыт', 'Белем', 'Дәрес'],
          correctAnswer: 'Дуҫлыҡ'
        }
      ]
    }
  },
  {
    id: 'level-3',
    levelNumber: 3,
    title: 'Уровень 3: Семья',
    topicLabel: 'Филворд и карточки',
    description: 'Найдите в сетке букв слова по теме «Семья».',
    gameType: 'word-search',
    requiredXpToUnlock: 70,
    xpReward: 60,
    config: {
      wordSearchWords: ['ҒАИЛӘ', 'ӘСӘЙ', 'АТАЙ', 'ҠУСТЫ'],
      wordSearchGridSize: 7
    }
  },
  {
    id: 'level-4',
    levelNumber: 4,
    title: 'Уровень 4: Числа и время',
    topicLabel: 'Wordle: Время',
    description: 'Угадайте башкирское слово, означающее «Время».',
    gameType: 'wordle',
    requiredXpToUnlock: 120,
    xpReward: 50,
    config: { wordleTargetWord: 'ВАҠЫТ' }
  },
  {
    id: 'level-5',
    levelNumber: 5,
    title: 'Уровень 5: Еда и гостеприимство',
    topicLabel: 'Филворд: Традиционный стол',
    description: 'Отыщите в филворде названия блюд и продуктов.',
    gameType: 'word-search',
    requiredXpToUnlock: 170,
    xpReward: 60,
    config: {
      wordSearchWords: ['ИКМӘК', 'ҺУРПА', 'ЕЛӘК'],
      wordSearchGridSize: 7
    }
  },
  {
    id: 'level-6',
    levelNumber: 6,
    title: 'Уровень 6: Покупки и диалоги',
    topicLabel: 'Конструктор предложений',
    description: 'Соберите правильные предложения из предложенных слов.',
    gameType: 'sentence-builder',
    requiredXpToUnlock: 220,
    xpReward: 65,
    config: {
      exercises: [
        {
          id: 'lvl6-ex1',
          type: 'sentence-builder',
          question: 'Соберите: «Большое спасибо за вашу помощь»',
          targetWordId: 'w3',
          options: ['рәхмәт.', 'Ярҙамығыҙ', 'ҙур', 'өсөн'],
          correctAnswer: 'Ярҙамығыҙ өсөн ҙур рәхмәт.'
        }
      ]
    }
  },
  {
    id: 'level-7',
    levelNumber: 7,
    title: 'Уровень 7: Город и природа',
    topicLabel: 'Wordle: Природа Башкортостана',
    description: 'Отгадайте слово из 5 букв («Река» по-башкирски).',
    gameType: 'wordle',
    requiredXpToUnlock: 280,
    xpReward: 70,
    config: { wordleTargetWord: 'ЙЫЛҒА' }
  },
  {
    id: 'level-8',
    levelNumber: 8,
    title: 'Уровень 8: Университет',
    topicLabel: 'Филворд: Учёба',
    description: 'Найдите слова, связанные с университетом и знаниями.',
    gameType: 'word-search',
    requiredXpToUnlock: 340,
    xpReward: 75,
    config: {
      wordSearchWords: ['КИТАП', 'ДӘРЕС', 'БЕЛЕМ'],
      wordSearchGridSize: 7
    }
  },
  {
    id: 'level-9',
    levelNumber: 9,
    title: 'Уровень 9: Повседневные ситуации',
    topicLabel: 'Смешанные задания',
    description: 'Составьте фразы для ежедневного общения.',
    gameType: 'sentence-builder',
    requiredXpToUnlock: 400,
    xpReward: 80,
    config: {
      exercises: [
        {
          id: 'lvl9-ex1',
          type: 'sentence-builder',
          question: 'Соберите: «Урок башкирского языка начался»',
          targetWordId: 'w14',
          options: ['теле', 'Башҡорт', 'башланды.', 'дәресе'],
          correctAnswer: 'Башҡорт теле дәресе башланды.'
        }
      ]
    }
  },
  {
    id: 'level-10',
    levelNumber: 10,
    title: 'Уровень 10: Итоговое повторение',
    topicLabel: 'Финальный Wordle',
    description: 'Финальное испытание первого модуля: угадайте слово «Знание».',
    gameType: 'wordle',
    requiredXpToUnlock: 470,
    xpReward: 100,
    config: { wordleTargetWord: 'БЕЛЕМ' }
  }
];

export const INITIAL_STORIES: Story[] = [
  {
    id: 'story-1',
    title: 'Татыу ғаилә (Дружная семья)',
    topicLabel: 'Семья',
    difficulty: 'A1',
    bashkirText: 'Сәләм! Минең исемем Айбулат. Минең ғаиләм ҙур һәм татыу. Өйҙә әсәй тәмле һурпа һәм йылы икмәк бешерә. Атай эштән ҡайтты. Киисен өләсәй беҙгә ҡыҙыҡлы китап уҡый.',
    russianTranslation: 'Привет! Меня зовут Айбулат. Моя семья большая и дружная. Дома мама готовит вкусный суп и печёт тёплый хлеб. Папа вернулся с работы. Вечером бабушка читает нам интересную книгу.',
    vocabularyMap: {
      'Сәләм!': 'Привет!',
      'Минең': 'Моё / моя',
      'исемем': 'моё имя',
      'ғаиләм': 'моя семья',
      'ҙур': 'большая',
      'татыу.': 'дружная',
      'Өйҙә': 'Дома',
      'әсәй': 'мама',
      'тәмле': 'вкусный',
      'һурпа': 'бульон / суп',
      'икмәк': 'хлеб',
      'бешерә.': 'готовит / печёт',
      'Атай': 'Папа',
      'өләсәй': 'бабушка',
      'ҡыҙыҡлы': 'интересную',
      'китап': 'книгу',
      'уҡый.': 'читает'
    },
    xpReward: 60,
    questions: [
      {
        id: 'sq-1',
        question: 'Что готовит мама (әсәй) дома?',
        options: [
          'Вкусный суп и тёплый хлеб (һурпа һәм икмәк)',
          'Собирает лесные ягоды (еләк)',
          'Читает интересную книгу (китап)'
        ],
        correctAnswerIndex: 0
      },
      {
        id: 'sq-2',
        question: 'Кто вечером читает интересную книгу?',
        options: [
          'Папа (Атай)',
          'Бабушка (Өләсәй)',
          'Младший брат (Ҡусты)'
        ],
        correctAnswerIndex: 1
      },
      {
        id: 'sq-3',
        question: 'Какая семья у Айбулата согласно тексту?',
        options: [
          'Большая и дружная (ҙур һәм татыу)',
          'Маленькая (бәләкәй)',
          'В тексте об этом не говорится'
        ],
        correctAnswerIndex: 0
      }
    ]
  },
  {
    id: 'story-2',
    title: 'Университетта көн (День в университете)',
    topicLabel: 'Университет',
    difficulty: 'A2',
    bashkirText: 'Бөгөн иртән башҡорт теле дәресе башланды. Беҙ яңы һүҙҙәр өйрәнәбеҙ һәм китап уҡыйбыҙ. Уҡытыусы әйтә: «Белем — иң ҙур байлыҡ». Дәрестән һуң минең буш ваҡытым бар.',
    russianTranslation: 'Сегодня утром начался урок башкирского языка. Мы учим новые слова и читаем книгу. Учитель говорит: «Знание — самое большое богатство». После урока у меня есть свободное время.',
    vocabularyMap: {
      'Бөгөн': 'Сегодня',
      'иртән': 'утром',
      'дәресе': 'урок',
      'башланды.': 'начался',
      'яңы': 'новые',
      'һүҙҙәр': 'слова',
      'китап': 'книга',
      'Белем': 'Знание',
      'байлыҡ».': 'богатство',
      'буш': 'свободное',
      'ваҡытым': 'моё время'
    },
    xpReward: 70,
    questions: [
      {
        id: 'sq-2-1',
        question: 'Какой урок начался сегодня утром?',
        options: [
          'Урок башкирского языка (башҡорт теле дәресе)',
          'Урок математики',
          'Урок истории'
        ],
        correctAnswerIndex: 0
      },
      {
        id: 'sq-2-2',
        question: 'Как переводится пословица «Белем — иң ҙур байлыҡ»?',
        options: [
          'Дружба — главная сила',
          'Знание — самое большое богатство',
          'Время — деньги'
        ],
        correctAnswerIndex: 1
      },
      {
        id: 'sq-2-3',
        question: 'Что есть у героя после урока (дәрестән һуң)?',
        options: [
          'Свободное время (буш ваҡыт)',
          'Новый экзамен',
          'Поездка домой'
        ],
        correctAnswerIndex: 0
      }
    ]
  }
];

export const INITIAL_ACHIEVEMENTS: Achievement[] = [
  {
    id: 'ach-first-words',
    title: 'Тәүге аҙым (Первый шаг)',
    description: 'Изучите первые 5 башкирских слов.',
    iconName: 'BookOpen',
    conditionType: 'words_learned',
    threshold: 5
  },
  {
    id: 'ach-polyglot',
    title: 'Һүҙ оҫтаһы (Мастер слова)',
    description: 'Изучите 12 башкирских слов.',
    iconName: 'Award',
    conditionType: 'words_learned',
    threshold: 12
  },
  {
    id: 'ach-xp-100',
    title: 'Алдынғы уҡыусы (Прилежный ученик)',
    description: 'Наберите 100 очков опыта (XP).',
    iconName: 'Zap',
    conditionType: 'xp_earned',
    threshold: 100
  },
  {
    id: 'ach-xp-300',
    title: 'Башҡорт теле белгесе (Знаток языка)',
    description: 'Наберите 300 очков опыта (XP).',
    iconName: 'Trophy',
    conditionType: 'xp_earned',
    threshold: 300
  },
  {
    id: 'ach-games-3',
    title: 'Уйынсы (Игрок)',
    description: 'Пройдите 3 игровых уровня на карте.',
    iconName: 'Gamepad2',
    conditionType: 'games_won',
    threshold: 3
  }
];
