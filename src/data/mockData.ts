import {
  Word,
  Lesson,
  GameLevel,
  Story,
  Achievement,
  Stage,
  Author,
  Book,
  Poem,
} from '../types';

import stagesData from './content/stages.json';
import wordsData from './content/words.json';
import wordleData from './content/wordle.json';
import lessonsData from './content/lessons.json';
import levelsData from './content/levels.json';
import storiesData from './content/stories.json';
import authorsData from './content/authors.json';
import booksData from './content/books.json';
import poemsData from './content/poems.json';
import achievementsData from './content/achievements.json';

export const COURSE_STAGES: Stage[] = stagesData as unknown as Stage[];
export const INITIAL_WORDS: Word[] = wordsData as unknown as Word[];
export const WORDLE_DICTIONARY_5_LETTERS: { word: string; translation: string }[] =
  wordleData as unknown as { word: string; translation: string }[];
export const INITIAL_LESSONS: Lesson[] = lessonsData as unknown as Lesson[];
export const INITIAL_GAME_LEVELS: GameLevel[] = levelsData as unknown as GameLevel[];
export const INITIAL_STORIES: Story[] = storiesData as unknown as Story[];
export const INITIAL_AUTHORS: Author[] = authorsData as unknown as Author[];
export const INITIAL_BOOKS: Book[] = booksData as unknown as Book[];
export const INITIAL_POEMS: Poem[] = poemsData as unknown as Poem[];
export const INITIAL_ACHIEVEMENTS: Achievement[] =
  achievementsData as unknown as Achievement[];