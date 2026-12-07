import {
  Word,
  Lesson,
  GameLevel,
  Story,
  Achievement,
  Stage,
} from '../types';

import stagesData from './content/stages.json';
import wordsData from './content/words.json';
import wordleData from './content/wordle.json';
import lessonsData from './content/lessons.json';
import levelsData from './content/levels.json';
import achievementsData from './content/achievements.json';

export const COURSE_STAGES: Stage[] = stagesData as Stage[];
export const INITIAL_WORDS: Word[] = wordsData as Word[];
export const WORDLE_DICTIONARY_5_LETTERS: { word: string; translation: string }[] =
  wordleData as { word: string; translation: string }[];
export const INITIAL_LESSONS: Lesson[] = lessonsData as Lesson[];
export const INITIAL_GAME_LEVELS: GameLevel[] = levelsData as GameLevel[];
export const INITIAL_ACHIEVEMENTS: Achievement[] = achievementsData as Achievement[];

export const INITIAL_STORIES: Story[] = [
  {
    id: 'story-1',
    stage: 2,
    title: 'Татыу ғаилә (Дружная семья)',
    topicLabel: 'Семья',
    difficulty: 'A1',
    bashkirText:
      'Сәләм! Минең исемем Айбулат. Минең ғаиләм ҙур һәм татыу. Өйҙә әсәй тәмле һурпа һәм йылы икмәк бешерә. Атай эштән ҡайтты. Кисен өләсәй беҙгә ҡыҙыҡлы китап уҡый.',
    russianTranslation:
      'Привет! Меня зовут Айбулат. Моя семья большая и дружная. Дома мама готовит вкусный суп и печёт тёплый хлеб. Папа вернулся с работы. Вечером бабушка читает нам интересную книгу.',
    vocabularyMap: {
      'Сәләм!': 'Привет!',
      Минең: 'Моё / моя',
      исемем: 'моё имя',
      ғаиләм: 'моя семья',
      ҙур: 'большая',
      'татыу.': 'дружная',
      Өйҙә: 'Дома',
      әсәй: 'мама',
      тәмле: 'вкусный',
      һурпа: 'бульон / суп',
      икмәк: 'хлеб',
      'бешерә.': 'готовит / печёт',
      Атай: 'Папа',
      өләсәй: 'бабушка',
      ҡыҙыҡлы: 'интересную',
      китап: 'книгу',
      'уҡый.': 'читает',
    },
    xpReward: 40,
    questions: [
      {
        id: 'sq-1',
        question: 'Что готовит мама (әсәй) дома?',
        options: [
          'Вкусный суп и тёплый хлеб (һурпа һәм икмәк)',
          'Собирает лесные ягоды (еләк)',
          'Читает интересную книгу (китап)',
        ],
        correctAnswerIndex: 0,
      },
      {
        id: 'sq-2',
        question: 'Кто вечером читает интересную книгу?',
        options: ['Папа (Атай)', 'Бабушка (Өләсәй)', 'Младший брат (Ҡусты)'],
        correctAnswerIndex: 1,
      },
      {
        id: 'sq-3',
        question: 'Какая семья у Айбулата согласно тексту?',
        options: [
          'Большая и дружная (ҙур һәм татыу)',
          'Маленькая (бәләкәй)',
          'В тексте об этом не говорится',
        ],
        correctAnswerIndex: 0,
      },
    ],
  },
  {
    id: 'story-2',
    stage: 6,
    title: 'Университетта көн (День в университете)',
    topicLabel: 'Университет',
    difficulty: 'A2',
    bashkirText:
      'Бөгөн иртән башҡорт теле дәресе башланды. Беҙ яңы һүҙҙәр өйрәнәбеҙ һәм китап уҡыйбыҙ. Уҡытыусы әйтә: «Белем — иң ҙур байлыҡ». Дәрестән һуң минең буш ваҡытым бар.',
    russianTranslation:
      'Сегодня утром начался урок башкирского языка. Мы учим новые слова и читаем книгу. Учитель говорит: «Знание — самое большое богатство». После урока у меня есть свободное время.',
    vocabularyMap: {
      Бөгөн: 'Сегодня',
      иртән: 'утром',
      дәресе: 'урок',
      'башланды.': 'начался',
      яңы: 'новые',
      һүҙҙәр: 'слова',
      китап: 'книга',
      Белем: 'Знание',
      'байлыҡ».': 'богатство',
      буш: 'свободное',
      ваҡытым: 'моё время',
    },
    xpReward: 45,
    questions: [
      {
        id: 'sq-2-1',
        question: 'Какой урок начался сегодня утром?',
        options: [
          'Урок башкирского языка (башҡорт теле дәресе)',
          'Урок математики',
          'Урок истории',
        ],
        correctAnswerIndex: 0,
      },
      {
        id: 'sq-2-2',
        question: 'Как переводится пословица «Белем — иң ҙур байлыҡ»?',
        options: [
          'Дружба — главная сила',
          'Знание — самое большое богатство',
          'Время — деньги',
        ],
        correctAnswerIndex: 1,
      },
      {
        id: 'sq-2-3',
        question: 'Что есть у героя после урока (дәрестән һуң)?',
        options: [
          'Свободное время (буш ваҡыт)',
          'Новый экзамен',
          'Поездка домой',
        ],
        correctAnswerIndex: 0,
      },
    ],
  },
];