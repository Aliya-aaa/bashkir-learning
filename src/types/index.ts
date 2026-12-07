export const BASHKIR_SPECIAL_LETTERS = ['Ә', 'Ө', 'Ү', 'Ғ', 'Ҡ', 'Ң', 'Ҙ', 'Ҫ', 'Һ'] as const;

export type DifficultyLevel = 'A1' | 'A2' | 'B1';

export type TopicCategory =
  | 'greetings'    // Приветствия
  | 'acquaintance' // Знакомство
  | 'family'       // Семья
  | 'numbers'      // Числа и время
  | 'food'         // Еда
  | 'shopping'     // Покупки
  | 'city'         // Город и природа
  | 'university'   // Университет
  | 'daily';       // Повседневное общение

// Этап (глава) курса с растущей сложностью
export interface Stage {
  id: number;
  title: string;
  description: string;
}

// Слово в словаре и уроках
export interface Word {
  id: string;
  stage?: number;
  bashkir: string;
  russian: string;
  transcription?: string;
  exampleBashkir: string;
  exampleRussian: string;
  topic: TopicCategory;
  difficulty: DifficultyLevel;
  audioUrl?: string;
}

// Упражнение внутри урока или уровня
export type ExerciseType =
  | 'multiple-choice'
  | 'matching'
  | 'sentence-builder'
  | 'wordle'
  | 'word-search';

export interface Exercise {
  id: string;
  type: ExerciseType;
  question: string;
  targetWordId?: string;
  options?: string[];
  correctAnswer: string;
  explanation?: string;
}

// Урок в каталоге
export interface Lesson {
  id: string;
  stage?: number;
  title: string;
  topic: TopicCategory;
  topicLabel: string;
  difficulty: DifficultyLevel;
  description: string;
  wordIds: string[];
  exercises: Exercise[];
  xpReward: number;
}

// Уровень на игровой карте
export interface GameLevel {
  id: string;
  stage?: number;
  levelNumber: number;
  title: string;
  topicLabel: string;
  description: string;
  gameType: ExerciseType;
  targetWordId?: string;
  requiredXpToUnlock: number;
  xpReward: number;
  config: {
    wordleTargetWord?: string;
    wordSearchWords?: string[];
    wordSearchGridSize?: number;
    exercises?: Exercise[];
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
  stage?: number;
  title: string;
  topicLabel: string;
  difficulty: DifficultyLevel;
  bashkirText: string;
  russianTranslation: string;
  vocabularyMap: Record<string, string>;
  questions: StoryQuestion[];
  xpReward: number;
}

// Попытка выполнения задания (лог для статистики и SM-2)
export interface Attempt {
  id: string;
  timestamp: string;
  itemId: string;
  wordId?: string;
  exerciseType: ExerciseType | 'story-quiz';
  userAnswer: string;
  isCorrect: boolean;
  responseTimeMs: number;
}

// Статус интервального повторения слова
export interface WordReview {
  wordId: string;
  attemptsCount: number;
  correctCount: number;
  incorrectCount: number;
  lastReviewedAt: string;
  nextReviewAt: string;
  easeFactor: number;
  intervalDays: number;
  status: 'new' | 'learning' | 'review' | 'mastered';
}

// Достижение
export interface Achievement {
  id: string;
  title: string;
  description: string;
  iconName: string;
  conditionType: 'words_learned' | 'xp_earned' | 'streak_days' | 'games_won';
  threshold: number;
}

// Профиль пользователя и его прогресс
export interface UserProfile {
  id: string;
  name: string;
  email?: string;
  level: number;
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  learnedWordIds: string[];
  favoriteWordIds: string[];
  completedLessonIds: string[];
  completedGameLevelIds: string[];
  completedStoryIds: string[];
  unlockedAchievementIds: string[];
}