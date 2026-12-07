export const BASHKIR_SPECIAL_LETTERS = ['Ә', 'Ө', 'Ү', 'Ғ', 'Ҡ', 'Ң', 'Ҙ', 'Ҫ', 'Һ'] as const;

export type DifficultyLevel = 'A1' | 'A2' | 'B1';

export type TopicCategory =
  | 'greetings'    // Приветствия
  | 'acquaintance' // Знакомство
  | 'family'       // Семья
  | 'numbers'      // Числа и время
  | 'food'         // Еда
  | 'shopping'     // Покупки
  | 'city'         // Город и транспорт
  | 'university'   // Университет
  | 'daily';       // Повседневное общение

// Слово в словаре и уроках
export interface Word {
  id: string;
  bashkir: string;          // Написание на башкирском
  russian: string;          // Перевод
  transcription?: string;   // Транскрипция
  exampleBashkir: string;   // Пример употребления
  exampleRussian: string;   // Перевод примера
  topic: TopicCategory;
  difficulty: DifficultyLevel;
  audioUrl?: string;        // Опционально для расширения
}

// Упражнение внутри урока или уровня
export type ExerciseType =
  | 'multiple-choice'       // Выбор правильного перевода
  | 'matching'              // Сопоставление пар
  | 'sentence-builder'      // Конструктор предложений / слов
  | 'wordle'                // Wordle
  | 'word-search';          // Филворд

export interface Exercise {
  id: string;
  type: ExerciseType;
  question: string;
  targetWordId?: string;    // Связь со словом для статистики повторений
  options?: string[];       // Варианты ответа или слова для сборки
  correctAnswer: string;    // Правильный ответ
  explanation?: string;     // Пояснение правила
}

// Урок в каталоге
export interface Lesson {
  id: string;
  title: string;
  topic: TopicCategory;
  topicLabel: string;
  difficulty: DifficultyLevel;
  description: string;
  wordIds: string[];        // Список ID слов, изучаемых в уроке
  exercises: Exercise[];    // Проверочные упражнения в конце урока
  xpReward: number;         // Количество XP за урок
}

// Уровень на игровой карте
export interface GameLevel {
  id: string;
  levelNumber: number;      // От 1 до 10
  title: string;
  topicLabel: string;
  description: string;
  gameType: ExerciseType;
  targetWordId?: string;    // Целевое слово уровня для SM-2 и изученных слов
  requiredXpToUnlock: number;
  xpReward: number;
  // Конфигурация конкретной игры на этом уровне
  config: {
    wordleTargetWord?: string;       // Слово из 5 букв для Wordle
    wordSearchWords?: string[];      // Слова для филворда
    wordSearchGridSize?: number;     // Размер сетки
    exercises?: Exercise[];          // Задания для смешанных уровней
  };
}

// Мини-история и проверка понимания текста
export interface StoryQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswerIndex: number;
}

export interface Story {
  id: string;
  title: string;
  topicLabel: string;
  difficulty: DifficultyLevel;
  bashkirText: string;
  russianTranslation: string;
  vocabularyMap: Record<string, string>; // Слово из текста - перевод по клику
  questions: StoryQuestion[];
  xpReward: number;
}

// Попытка выполнения задания (лог для статистики и SM-2)
export interface Attempt {
  id: string;
  timestamp: string;        // ISO дата
  itemId: string;           // ID урока, игры или истории
  wordId?: string;          // ID проверяемого слова
  exerciseType: ExerciseType | 'story-quiz';
  userAnswer: string;
  isCorrect: boolean;
  responseTimeMs: number;   // Время ответа в мс
}

// Статус интервального повторения слова
export interface WordReview {
  wordId: string;
  attemptsCount: number;
  correctCount: number;
  incorrectCount: number;
  lastReviewedAt: string;   // ISO дата
  nextReviewAt: string;     // Когда нужно повторить
  easeFactor: number;       // Коэффициент лёгкости (по умолчанию 2.5)
  intervalDays: number;     // Текущий интервал в днях
  status: 'new' | 'learning' | 'review' | 'mastered';
}

// Достижение
export interface Achievement {
  id: string;
  title: string;
  description: string;
  iconName: string;
  conditionType: 'words_learned' | 'xp_earned' | 'streak_days' | 'games_won';
  threshold: number;        // Например, 10 слов или 100 XP
}

// Профиль пользователя и его прогресс
export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  level: number;
  xp: number;
  streakDays: number;
  lastActiveDate: string;   // YYYY-MM-DD для расчёта серии дней
  learnedWordIds: string[];
  favoriteWordIds: string[];
  completedLessonIds: string[];
  completedGameLevelIds: string[];
  completedStoryIds: string[];
  unlockedAchievementIds: string[];
}