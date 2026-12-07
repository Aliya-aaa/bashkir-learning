export const BASHKIR_SPECIAL_LETTERS = ['Ә', 'Ө', 'Ү', 'Ғ', 'Ҡ', 'Ң', 'Ҙ', 'Ҫ', 'Һ'] as const;

export type DifficultyLevel = 'A1' | 'A2' | 'B1';

export type TopicCategory =
  | 'greetings'
  | 'acquaintance'
  | 'family'
  | 'numbers'
  | 'food'
  | 'shopping'
  | 'city'
  | 'university'
  | 'daily';

export interface Stage {
  id: number;
  title: string;
  description: string;
}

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

export interface Author {
  id: string;
  nameBashkir: string;
  nameRussian: string;
  years: string;
  shortBio: string;
  famousWorks: string[];
  wikipediaUrl: string;
  libraryUrl: string;
}

export interface BookEpisode {
  id: string;
  number: number;
  title: string;
  contextRu: string;
  bashkirText: string;
  russianTranslation: string;
  vocabularyMap: Record<string, string>;
  xpReward: number;
  questions: StoryQuestion[];
}

export interface Book {
  id: string;
  authorId: string;
  stage: number;
  titleBashkir: string;
  titleRussian: string;
  genre: string;
  description: string;
  isAdapted?: boolean;
  externalUrl: string;
  episodes: BookEpisode[];
}

export interface PoemLine {
  ba: string;
  ru: string;
}

export interface Poem {
  id: string;
  authorId: string;
  stage: number;
  titleBashkir: string;
  titleRussian: string;
  lines: PoemLine[];
  vocabularyMap: Record<string, string>;
}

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

export interface Achievement {
  id: string;
  title: string;
  description: string;
  iconName: string;
  conditionType: 'words_learned' | 'xp_earned' | 'streak_days' | 'games_won';
  threshold: number;
}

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
  completedBookEpisodeIds?: string[];
  unlockedAchievementIds: string[];
}