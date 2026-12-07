import {
  Word,
  Lesson,
  GameLevel,
  Story,
  UserProfile,
  Attempt,
  WordReview,
} from '../types';

import {
  INITIAL_WORDS,
  INITIAL_LESSONS,
  INITIAL_GAME_LEVELS,
  INITIAL_STORIES,
  INITIAL_ACHIEVEMENTS,
} from '../data/mockData';

import {
  updateWordReviewState,
  calculateReviewUrgency,
} from '../utils/spacedRepetition';
import { getLevelFromXp } from '../utils/progression';

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  name: string;
  level: number;
  xp: number;
  streakDays: number;
  learnedWordsCount: number;
  completedLessonsCount: number;
  isCurrentUser: boolean;
}

export interface LeaderboardResponse {
  sortBy: 'level' | 'streak';
  currentUserRank: number | null;
  totalParticipants: number;
  items: LeaderboardEntry[];
}

const STORAGE_KEYS = {
  PROFILE: 'bashkir_app_profile_v1',
  ATTEMPTS: 'bashkir_app_attempts_v1',
  REVIEWS: 'bashkir_app_reviews_v1',
  SIMULATE_ERROR: 'bashkir_app_simulate_error',
  AUTH_TOKEN: 'bashkir_app_jwt_token_v1',
  AUTH_EMAIL: 'bashkir_app_user_email_v1',
};

const API_BASE =
  (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_API_URL ||
  (typeof window !== 'undefined' && window.location.port === '5173'
    ? 'http://localhost:8000/api'
    : '/api');

function createDefaultProfile(): UserProfile {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Уҡыусы (Гость)',
    level: 1,
    xp: 0,
    streakDays: 1,
    lastActiveDate: new Date().toISOString().split('T')[0],
    learnedWordIds: [],
    favoriteWordIds: [],
    completedLessonIds: [],
    completedGameLevelIds: [],
    completedStoryIds: [],
    completedBookEpisodeIds: [],
    unlockedAchievementIds: [],
  };
}

function normalizeProfile(raw: UserProfile, localEpisodes: string[] = []): UserProfile {
  const mergedEpisodes = Array.from(
    new Set([...(raw.completedBookEpisodeIds || []), ...localEpisodes])
  );
  const validAchIds = new Set(INITIAL_ACHIEVEMENTS.map((a) => a.id));
  const cleanedAchievements = (raw.unlockedAchievementIds || []).filter((id) =>
    validAchIds.has(id)
  );

  return {
    ...raw,
    level: getLevelFromXp(raw.xp),
    completedBookEpisodeIds: mergedEpisodes,
    unlockedAchievementIds: cleanedAchievements,
  };
}

function mergeById<T extends { id: string }>(remote: T[], localFallback: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of localFallback) {
    map.set(item.id, item);
  }
  for (const item of remote) {
    const existing = map.get(item.id);
    map.set(item.id, existing ? { ...existing, ...item } : item);
  }
  return Array.from(map.values());
}

let pendingSync: Promise<void> = Promise.resolve();

function enqueueSync(task: () => Promise<unknown>): void {
  pendingSync = pendingSync
    .then(async () => {
      await task();
    })
    .catch((err) => {
      console.warn('[learningService sync error]:', err);
    });
}

function notifyProgressUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('bashkir-progress-updated'));
  }
}

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const shouldFail = localStorage.getItem(STORAGE_KEYS.SIMULATE_ERROR) === 'true';
  if (shouldFail) {
    throw new Error('Не удалось загрузить данные с сервера. Проверьте подключение к сети.');
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
  });

  if (!res.ok) {
    let detail = `Ошибка сервера (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) detail = String(errBody.detail);
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }

  return (await res.json()) as T;
}

async function fetchWithFallback<T>(apiFn: () => Promise<T>, fallbackFn: () => T): Promise<T> {
  const shouldFail = localStorage.getItem(STORAGE_KEYS.SIMULATE_ERROR) === 'true';
  if (shouldFail) {
    await new Promise((r) => setTimeout(r, 250));
    throw new Error('Не удалось загрузить данные с сервера. Проверьте подключение к сети.');
  }

  try {
    return await apiFn();
  } catch {
    return fallbackFn();
  }
}

function ensureLocalWordReview(wordId: string): void {
  const reviews = learningService.getReviewsSync();
  if (!reviews[wordId]) {
    const now = new Date().toISOString();
    reviews[wordId] = {
      wordId,
      attemptsCount: 1,
      correctCount: 1,
      incorrectCount: 0,
      lastReviewedAt: now,
      nextReviewAt: now,
      easeFactor: 2.5,
      intervalDays: 1,
      status: 'learning',
    };
    localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
  }
}

function buildFallbackLeaderboard(sortBy: 'level' | 'streak'): LeaderboardResponse {
  const me = learningService.getProfileSync();
  const demoUsers = [
    { userId: 'demo-2', name: 'Айгуль И.', level: getLevelFromXp(980), xp: 980, streakDays: 14, learnedWordsCount: 36, completedLessonsCount: 8, isCurrentUser: false },
    { userId: 'demo-3', name: 'Тимур Р.', level: getLevelFromXp(640), xp: 640, streakDays: 21, learnedWordsCount: 28, completedLessonsCount: 6, isCurrentUser: false },
    { userId: 'demo-4', name: 'Лейсан К.', level: getLevelFromXp(420), xp: 420, streakDays: 9, learnedWordsCount: 20, completedLessonsCount: 5, isCurrentUser: false },
    { userId: 'demo-5', name: 'Артур С.', level: getLevelFromXp(240), xp: 240, streakDays: 17, learnedWordsCount: 12, completedLessonsCount: 3, isCurrentUser: false },
    {
      userId: me.id,
      name: me.name,
      level: me.level,
      xp: me.xp,
      streakDays: me.streakDays,
      learnedWordsCount: me.learnedWordIds.length,
      completedLessonsCount: me.completedLessonIds.length,
      isCurrentUser: true,
    },
  ];

  demoUsers.sort((a, b) =>
    sortBy === 'level'
      ? b.xp - a.xp || b.streakDays - a.streakDays
      : b.streakDays - a.streakDays || b.xp - a.xp
  );

  const items: LeaderboardEntry[] = demoUsers.map((u, idx) => ({
    rank: idx + 1,
    ...u,
  }));

  return {
    sortBy,
    currentUserRank: items.find((i) => i.isCurrentUser)?.rank ?? null,
    totalParticipants: items.length,
    items,
  };
}

export const learningService = {
  isErrorSimulationEnabled(): boolean {
    return localStorage.getItem(STORAGE_KEYS.SIMULATE_ERROR) === 'true';
  },

  setErrorSimulation(enabled: boolean): void {
    localStorage.setItem(STORAGE_KEYS.SIMULATE_ERROR, String(enabled));
  },

  // === АУТЕНТИФИКАЦИЯ ===

  isAuthenticated(): boolean {
    return Boolean(localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN));
  },

  getAuthEmail(): string | null {
    return localStorage.getItem(STORAGE_KEYS.AUTH_EMAIL);
  },

  async register(name: string, email: string, password: string): Promise<UserProfile> {
    const data = await apiRequest<{
      accessToken: string;
      profile: UserProfile & { email?: string };
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });

    const normalized = normalizeProfile(data.profile);
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, data.accessToken);
    localStorage.setItem(STORAGE_KEYS.AUTH_EMAIL, normalized.email || email);
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(normalized));
    notifyProgressUpdated();
    return normalized;
  },

  async login(email: string, password: string): Promise<UserProfile> {
    const data = await apiRequest<{
      accessToken: string;
      profile: UserProfile & { email?: string };
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });

    const normalized = normalizeProfile(data.profile);
    localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, data.accessToken);
    localStorage.setItem(STORAGE_KEYS.AUTH_EMAIL, normalized.email || email);
    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(normalized));
    notifyProgressUpdated();
    return normalized;
  },

  logout(): void {
    localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.AUTH_EMAIL);
    localStorage.removeItem(STORAGE_KEYS.PROFILE);
    localStorage.removeItem(STORAGE_KEYS.ATTEMPTS);
    localStorage.removeItem(STORAGE_KEYS.REVIEWS);
    notifyProgressUpdated();
  },

  // === РЕЙТИНГ ===

  async fetchLeaderboard(sortBy: 'level' | 'streak' = 'level'): Promise<LeaderboardResponse> {
    await pendingSync;
    return fetchWithFallback(
      () => apiRequest<LeaderboardResponse>(`/leaderboard?sort_by=${sortBy}`),
      () => buildFallbackLeaderboard(sortBy)
    );
  },

  // === ПРОФИЛЬ И ЛОКАЛЬНЫЙ КЭШ ===

  getProfileSync(): UserProfile {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (!raw) {
        const fresh = createDefaultProfile();
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(fresh));
        return fresh;
      }
      return normalizeProfile(JSON.parse(raw) as UserProfile);
    } catch {
      return createDefaultProfile();
    }
  },

  async fetchProfile(): Promise<UserProfile> {
    await pendingSync;
    const localEpisodes = this.getProfileSync().completedBookEpisodeIds || [];
    return fetchWithFallback(
      async () => {
        const remote = await apiRequest<UserProfile>('/profile');
        const normalized = normalizeProfile(remote, localEpisodes);
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(normalized));
        notifyProgressUpdated();
        return normalized;
      },
      () => this.getProfileSync()
    );
  },

  saveProfileSync(profile: UserProfile): UserProfile {
    let prevName: string | null = null;
    try {
      const prevRaw = localStorage.getItem(STORAGE_KEYS.PROFILE);
      if (prevRaw) {
        prevName = (JSON.parse(prevRaw) as UserProfile).name;
      }
    } catch {
      prevName = null;
    }

    profile.level = getLevelFromXp(profile.xp);
    profile.completedBookEpisodeIds = profile.completedBookEpisodeIds || [];

    const today = new Date().toISOString().split('T')[0];
    if (profile.lastActiveDate !== today) {
      const lastDate = new Date(`${profile.lastActiveDate}T00:00:00`);
      const currDate = new Date(`${today}T00:00:00`);
      const diffDays = Math.round(
        (currDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
      );
      if (diffDays === 1) {
        profile.streakDays += 1;
      } else if (diffDays > 1) {
        profile.streakDays = 1;
      }
      profile.lastActiveDate = today;
    }

    const validAchIds = new Set(INITIAL_ACHIEVEMENTS.map((a) => a.id));
    profile.unlockedAchievementIds = profile.unlockedAchievementIds.filter((id) =>
      validAchIds.has(id)
    );

    for (const ach of INITIAL_ACHIEVEMENTS) {
      if (profile.unlockedAchievementIds.includes(ach.id)) continue;

      let unlocked = false;
      if (ach.conditionType === 'words_learned' && profile.learnedWordIds.length >= ach.threshold) {
        unlocked = true;
      } else if (ach.conditionType === 'xp_earned' && profile.xp >= ach.threshold) {
        unlocked = true;
      } else if (ach.conditionType === 'streak_days' && profile.streakDays >= ach.threshold) {
        unlocked = true;
      } else if (ach.conditionType === 'games_won' && profile.completedGameLevelIds.length >= ach.threshold) {
        unlocked = true;
      }

      if (unlocked) {
        profile.unlockedAchievementIds.push(ach.id);
      }
    }

    localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
    notifyProgressUpdated();

    if (prevName !== null && prevName !== profile.name) {
      enqueueSync(() =>
        apiRequest('/profile', {
          method: 'PATCH',
          body: JSON.stringify({ name: profile.name }),
        })
      );
    }

    return profile;
  },

  getAttemptsSync(): Attempt[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ATTEMPTS);
      return raw ? (JSON.parse(raw) as Attempt[]) : [];
    } catch {
      return [];
    }
  },

  getReviewsSync(): Record<string, WordReview> {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.REVIEWS);
      return raw ? (JSON.parse(raw) as Record<string, WordReview>) : {};
    } catch {
      return {};
    }
  },

  // === ЧТЕНИЕ ДАННЫХ ===

  async fetchDashboardData() {
    await pendingSync;
    const localEpisodes = this.getProfileSync().completedBookEpisodeIds || [];
    return fetchWithFallback(
      async () => {
        const [remoteProfile, remoteLessons, remoteGameLevels, remoteDictionary, recommendations] =
          await Promise.all([
            apiRequest<UserProfile>('/profile'),
            apiRequest<Lesson[]>('/lessons'),
            apiRequest<GameLevel[]>('/games/levels'),
            apiRequest<Word[]>('/dictionary'),
            apiRequest<{ word: Word; review: WordReview; urgency: number }[]>(
              '/recommendations?limit=5'
            ),
          ]);

        const profile = normalizeProfile(remoteProfile, localEpisodes);
        const lessons = mergeById(remoteLessons, INITIAL_LESSONS);
        const gameLevels = mergeById(remoteGameLevels, INITIAL_GAME_LEVELS).sort(
          (a, b) => a.levelNumber - b.levelNumber
        );
        const dictionary = mergeById(remoteDictionary, INITIAL_WORDS);

        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(profile));
        notifyProgressUpdated();

        return {
          profile,
          lessons,
          gameLevels,
          achievements: INITIAL_ACHIEVEMENTS,
          recommendedWords: recommendations,
          totalWordsCount: dictionary.length,
        };
      },
      () => {
        const profile = this.getProfileSync();
        const recommendedWords = this.getRecommendedWordsForReviewSync(5);
        return {
          profile,
          lessons: INITIAL_LESSONS,
          gameLevels: INITIAL_GAME_LEVELS,
          achievements: INITIAL_ACHIEVEMENTS,
          recommendedWords,
          totalWordsCount: INITIAL_WORDS.length,
        };
      }
    );
  },

  async fetchLessons(): Promise<Lesson[]> {
    return fetchWithFallback(
      async () => mergeById(await apiRequest<Lesson[]>('/lessons'), INITIAL_LESSONS),
      () => INITIAL_LESSONS
    );
  },

  async fetchLessonById(lessonId: string): Promise<{ lesson: Lesson; words: Word[] } | null> {
    return fetchWithFallback(
      async () => {
        try {
          return await apiRequest<{ lesson: Lesson; words: Word[] }>(`/lessons/${lessonId}`);
        } catch {
          const localLesson = INITIAL_LESSONS.find((l) => l.id === lessonId);
          if (!localLesson) return null;
          const words = INITIAL_WORDS.filter((w) => localLesson.wordIds.includes(w.id));
          return { lesson: localLesson, words };
        }
      },
      () => {
        const lesson = INITIAL_LESSONS.find((l) => l.id === lessonId);
        if (!lesson) return null;
        const words = INITIAL_WORDS.filter((w) => lesson.wordIds.includes(w.id));
        return { lesson, words };
      }
    );
  },

  async fetchGameLevels(): Promise<GameLevel[]> {
    return fetchWithFallback(
      async () =>
        mergeById(await apiRequest<GameLevel[]>('/games/levels'), INITIAL_GAME_LEVELS).sort(
          (a, b) => a.levelNumber - b.levelNumber
        ),
      () => INITIAL_GAME_LEVELS
    );
  },

  async fetchGameLevelById(levelId: string): Promise<GameLevel | null> {
    return fetchWithFallback(
      async () => {
        const levels = mergeById(
          await apiRequest<GameLevel[]>('/games/levels'),
          INITIAL_GAME_LEVELS
        );
        return levels.find((l) => l.id === levelId) || null;
      },
      () => INITIAL_GAME_LEVELS.find((l) => l.id === levelId) || null
    );
  },

  async fetchStories(): Promise<Story[]> {
    return fetchWithFallback(
      async () => mergeById(await apiRequest<Story[]>('/stories'), INITIAL_STORIES),
      () => INITIAL_STORIES
    );
  },

  async fetchStoryById(storyId: string): Promise<Story | null> {
    return fetchWithFallback(
      async () => {
        try {
          return await apiRequest<Story>(`/stories/${storyId}`);
        } catch {
          return INITIAL_STORIES.find((s) => s.id === storyId) || null;
        }
      },
      () => INITIAL_STORIES.find((s) => s.id === storyId) || null
    );
  },

  async fetchDictionary(): Promise<Word[]> {
    return fetchWithFallback(
      async () => mergeById(await apiRequest<Word[]>('/dictionary'), INITIAL_WORDS),
      () => INITIAL_WORDS
    );
  },

  async fetchWordById(wordId: string): Promise<{ word: Word; review?: WordReview } | null> {
    return fetchWithFallback(
      async () => {
        try {
          const data = await apiRequest<{ word: Word; review?: WordReview | null }>(
            `/dictionary/${wordId}`
          );
          return { word: data.word, review: data.review || undefined };
        } catch {
          const word = INITIAL_WORDS.find((w) => w.id === wordId);
          if (!word) return null;
          const reviews = this.getReviewsSync();
          return { word, review: reviews[wordId] };
        }
      },
      () => {
        const word = INITIAL_WORDS.find((w) => w.id === wordId);
        if (!word) return null;
        const reviews = this.getReviewsSync();
        return { word, review: reviews[wordId] };
      }
    );
  },

  // === ЗАПИСЬ ДЕЙСТВИЙ ===

  toggleFavoriteWord(wordId: string): UserProfile {
    const profile = this.getProfileSync();
    const exists = profile.favoriteWordIds.includes(wordId);
    profile.favoriteWordIds = exists
      ? profile.favoriteWordIds.filter((id) => id !== wordId)
      : [...profile.favoriteWordIds, wordId];
    const saved = this.saveProfileSync(profile);

    enqueueSync(() => apiRequest(`/favorites/${wordId}`, { method: 'POST' }));
    return saved;
  },

  markWordAsLearned(wordId: string): UserProfile {
    const profile = this.getProfileSync();
    if (!profile.learnedWordIds.includes(wordId)) {
      profile.learnedWordIds.push(wordId);
      profile.xp += 5;
    }
    ensureLocalWordReview(wordId);
    const saved = this.saveProfileSync(profile);

    enqueueSync(() => apiRequest(`/words/${wordId}/learn`, { method: 'POST' }));
    return saved;
  },

  recordAttempt(params: {
    itemId: string;
    wordId?: string;
    exerciseType: Attempt['exerciseType'];
    userAnswer: string;
    isCorrect: boolean;
    responseTimeMs: number;
  }): void {
    const attempts = this.getAttemptsSync();
    const newAttempt: Attempt = {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...params,
    };
    attempts.unshift(newAttempt);
    localStorage.setItem(STORAGE_KEYS.ATTEMPTS, JSON.stringify(attempts.slice(0, 500)));

    if (params.wordId) {
      const reviews = this.getReviewsSync();
      reviews[params.wordId] = updateWordReviewState(
        reviews[params.wordId],
        params.wordId,
        params.isCorrect,
        params.responseTimeMs
      );
      localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
    }

    const body: Record<string, unknown> = {
      wordId: params.wordId ?? null,
      exerciseType: params.exerciseType,
      userAnswer: params.userAnswer,
      isCorrect: params.isCorrect,
      responseTimeMs: Math.max(0, Math.round(params.responseTimeMs)),
    };
    if (params.itemId.startsWith('lesson-')) body.lessonId = params.itemId;
    else if (params.itemId.startsWith('level-')) body.gameLevelId = params.itemId;
    else if (params.itemId.startsWith('story-')) body.storyId = params.itemId;

    enqueueSync(() =>
      apiRequest('/attempts', {
        method: 'POST',
        body: JSON.stringify(body),
      })
    );
  },

  completeLesson(lessonId: string, xpReward: number, learnedWordIds: string[]): UserProfile {
    const profile = this.getProfileSync();
    if (!profile.completedLessonIds.includes(lessonId)) {
      profile.completedLessonIds.push(lessonId);
      profile.xp += xpReward;
    }
    for (const wId of learnedWordIds) {
      if (!profile.learnedWordIds.includes(wId)) {
        profile.learnedWordIds.push(wId);
      }
      ensureLocalWordReview(wId);
    }
    const saved = this.saveProfileSync(profile);
    const localEpisodes = saved.completedBookEpisodeIds || [];

    enqueueSync(async () => {
      const resp = await apiRequest<{ profile?: UserProfile }>('/complete', {
        method: 'POST',
        body: JSON.stringify({ targetType: 'lesson', targetId: lessonId }),
      });
      if (resp?.profile) {
        const normalized = normalizeProfile(resp.profile, localEpisodes);
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(normalized));
        notifyProgressUpdated();
      }
    });

    return saved;
  },

  completeGameLevel(levelId: string, xpReward: number): UserProfile {
    const profile = this.getProfileSync();
    if (!profile.completedGameLevelIds.includes(levelId)) {
      profile.completedGameLevelIds.push(levelId);
      profile.xp += xpReward;
    }

    const level = INITIAL_GAME_LEVELS.find((l) => l.id === levelId);
    const levelWordIds = new Set<string>();

    if (level?.targetWordId) {
      levelWordIds.add(level.targetWordId);
    }
    if (level?.config.wordleTargetWord) {
      const targetUpper = level.config.wordleTargetWord.toUpperCase();
      const matched = INITIAL_WORDS.find((w) => w.bashkir.toUpperCase() === targetUpper);
      if (matched) levelWordIds.add(matched.id);
    }
    if (level?.config.wordSearchWords) {
      for (const wordText of level.config.wordSearchWords) {
        const matched = INITIAL_WORDS.find(
          (w) => w.bashkir.toUpperCase() === wordText.toUpperCase()
        );
        if (matched) levelWordIds.add(matched.id);
      }
    }
    if (level?.config.exercises) {
      for (const ex of level.config.exercises) {
        if (ex.targetWordId) levelWordIds.add(ex.targetWordId);
      }
    }

    for (const wId of levelWordIds) {
      if (!profile.learnedWordIds.includes(wId)) {
        profile.learnedWordIds.push(wId);
      }
      ensureLocalWordReview(wId);
    }

    const saved = this.saveProfileSync(profile);
    const localEpisodes = saved.completedBookEpisodeIds || [];

    enqueueSync(async () => {
      const resp = await apiRequest<{ profile?: UserProfile }>('/complete', {
        method: 'POST',
        body: JSON.stringify({ targetType: 'game_level', targetId: levelId }),
      });
      if (resp?.profile) {
        const normalized = normalizeProfile(resp.profile, localEpisodes);
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(normalized));
        notifyProgressUpdated();
      }
    });

    return saved;
  },

  completeStory(storyId: string, xpReward: number): UserProfile {
    const profile = this.getProfileSync();
    if (!profile.completedStoryIds.includes(storyId)) {
      profile.completedStoryIds.push(storyId);
      profile.xp += xpReward;
    }
    const saved = this.saveProfileSync(profile);
    const localEpisodes = saved.completedBookEpisodeIds || [];

    enqueueSync(async () => {
      const resp = await apiRequest<{ profile?: UserProfile }>('/complete', {
        method: 'POST',
        body: JSON.stringify({ targetType: 'story', targetId: storyId }),
      });
      if (resp?.profile) {
        const normalized = normalizeProfile(resp.profile, localEpisodes);
        localStorage.setItem(STORAGE_KEYS.PROFILE, JSON.stringify(normalized));
        notifyProgressUpdated();
      }
    });

    return saved;
  },

  completeBookEpisode(episodeId: string, xpReward: number): UserProfile {
    const profile = this.getProfileSync();
    const list = profile.completedBookEpisodeIds || [];
    if (!list.includes(episodeId)) {
      profile.completedBookEpisodeIds = [...list, episodeId];
      profile.xp += xpReward;
    }
    return this.saveProfileSync(profile);
  },

  getRecommendedWordsForReviewSync(limit = 6): { word: Word; review: WordReview; urgency: number }[] {
    const reviews = this.getReviewsSync();
    const profile = this.getProfileSync();
    const reviewItems: { word: Word; review: WordReview; urgency: number }[] = [];

    for (const word of INITIAL_WORDS) {
      const review = reviews[word.id];
      if (review) {
        const urgency = calculateReviewUrgency(review);
        if (
          review.incorrectCount > 0 ||
          review.status === 'review' ||
          review.status === 'learning' ||
          urgency > 0.5
        ) {
          reviewItems.push({ word, review, urgency });
        }
      } else if (profile.learnedWordIds.includes(word.id)) {
        const now = new Date().toISOString();
        const defaultReview: WordReview = {
          wordId: word.id,
          attemptsCount: 0,
          correctCount: 0,
          incorrectCount: 0,
          lastReviewedAt: now,
          nextReviewAt: now,
          easeFactor: 2.5,
          intervalDays: 0,
          status: 'learning',
        };
        reviewItems.push({ word, review: defaultReview, urgency: 1.0 });
      }
    }

    return reviewItems.sort((a, b) => b.urgency - a.urgency).slice(0, limit);
  },

  resetAllProgress(): UserProfile {
    localStorage.removeItem(STORAGE_KEYS.PROFILE);
    localStorage.removeItem(STORAGE_KEYS.ATTEMPTS);
    localStorage.removeItem(STORAGE_KEYS.REVIEWS);
    enqueueSync(() => apiRequest('/profile/reset', { method: 'POST' }));
    notifyProgressUpdated();
    return this.getProfileSync();
  },
};