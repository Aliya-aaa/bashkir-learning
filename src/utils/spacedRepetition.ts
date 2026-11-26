import { Word, WordReview } from '../types';

const BASHKIR_NORMALIZATION_MAP: Record<string, string> = {
  'ә': 'а',
  'ө': 'о',
  'ү': 'у',
  'ғ': 'г',
  'ҡ': 'к',
  'ң': 'н',
  'ҙ': 'з',
  'ҫ': 'с',
  'һ': 'х',
};


export function normalizeBashkirText(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .split('')
    .map((char) => BASHKIR_NORMALIZATION_MAP[char] || char)
    .join('');
}


export function matchesBashkirSearch(word: Word, query: string): boolean {
  const cleanQuery = query.toLowerCase().trim();
  if (!cleanQuery) return true;

  if (
    word.bashkir.toLowerCase().includes(cleanQuery) ||
    word.russian.toLowerCase().includes(cleanQuery)
  ) {
    return true;
  }

  const normalizedWord = normalizeBashkirText(word.bashkir);
  const normalizedQuery = normalizeBashkirText(cleanQuery);
  return normalizedWord.includes(normalizedQuery);
}


export function updateWordReviewState(
  currentReview: WordReview | undefined,
  wordId: string,
  isCorrect: boolean,
  responseTimeMs: number
): WordReview {
  const now = new Date();

  const review: WordReview = currentReview
    ? { ...currentReview }
    : {
        wordId,
        attemptsCount: 0,
        correctCount: 0,
        incorrectCount: 0,
        lastReviewedAt: now.toISOString(),
        nextReviewAt: now.toISOString(),
        easeFactor: 2.5,
        intervalDays: 0,
        status: 'new',
      };

  review.attemptsCount += 1;
  review.lastReviewedAt = now.toISOString();

 let quality = 1;
  if (isCorrect) {
    review.correctCount += 1;
    if (responseTimeMs < 4000) quality = 5;
    else if (responseTimeMs < 8000) quality = 4;
    else quality = 3;
  } else {
    review.incorrectCount += 1;
    quality = 1;
  }

  if (isCorrect) {
    if (review.intervalDays === 0) {
      review.intervalDays = 1;
    } else if (review.intervalDays === 1) {
      review.intervalDays = 3;
    } else {
      review.intervalDays = Math.round(review.intervalDays * review.easeFactor);
    }

    review.easeFactor = Math.max(
      1.3,
      review.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
    );
  } else {
    review.intervalDays = 0;
    review.easeFactor = Math.max(1.3, review.easeFactor - 0.2);
  }

  const nextDate = new Date(now);
  nextDate.setDate(now.getDate() + review.intervalDays);
  review.nextReviewAt = nextDate.toISOString();

  if (!isCorrect || review.intervalDays <= 1) {
    review.status = 'review'; // Требует внимания
  } else if (review.intervalDays >= 7 && review.correctCount >= 3) {
    review.status = 'mastered'; // Надёжно усвоено
  } else {
    review.status = 'learning'; // В процессе изучения
  }

  return review;
}


export function calculateReviewUrgency(review: WordReview): number {
  const now = Date.now();
  const nextReviewTime = new Date(review.nextReviewAt).getTime();
  const overdueDays = (now - nextReviewTime) / (1000 * 60 * 60 * 24);

  const errorRate =
    review.attemptsCount > 0 ? review.incorrectCount / review.attemptsCount : 0;

  return overdueDays * 2 + errorRate * 10 + (3.0 - review.easeFactor);
}
