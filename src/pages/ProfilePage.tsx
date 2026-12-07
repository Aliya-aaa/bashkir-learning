import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Trash2,
  UserCheck,
  Flame,
  BookOpen,
  Sparkles,
  Bookmark,
  CheckCircle2,
  Lock,
  Target,
  Clock,
  LogIn,
  LogOut,
  Trophy,
  BarChart3,
  AlertCircle,
} from 'lucide-react';
import { learningService } from '../services/learningService';
import {
  INITIAL_ACHIEVEMENTS,
  INITIAL_BOOKS,
  INITIAL_GAME_LEVELS,
  INITIAL_LESSONS,
  INITIAL_STORIES,
  INITIAL_WORDS,
} from '../data/mockData';
import { Achievement, UserProfile } from '../types';
import { getLevelProgress, getRankTitle } from '../utils/progression';

function getCurrentMetric(profile: UserProfile, ach: Achievement): number {
  switch (ach.conditionType) {
    case 'words_learned':
      return profile.learnedWordIds.length;
    case 'xp_earned':
      return profile.xp;
    case 'streak_days':
      return profile.streakDays;
    case 'games_won':
      return profile.completedGameLevelIds.length;
    default:
      return 0;
  }
}

function getExerciseLabel(type: string): string {
  const map: Record<string, string> = {
    'multiple-choice': 'Тест',
    'sentence-builder': 'Конструктор фраз',
    matching: 'Ввод слова',
    wordle: 'Игра Wordle',
    'word-search': 'Филворд',
    'story-quiz': 'Чтение',
  };
  return map[type] || 'Упражнение';
}

export const ProfilePage: React.FC = () => {
  const [profile, setProfile] = useState<UserProfile>(() => learningService.getProfileSync());
  const [nameInput, setNameInput] = useState(profile.name);
  const [savedMsg, setSavedMsg] = useState(false);
  const [achFilter, setAchFilter] = useState<'all' | 'unlocked' | 'in_progress'>('all');

  const isAuth = learningService.isAuthenticated();
  const authEmail = learningService.getAuthEmail();
  const attempts = learningService.getAttemptsSync();
  const reviews = learningService.getReviewsSync();

  useEffect(() => {
    learningService.fetchProfile().then((fresh) => {
      setProfile(fresh);
      setNameInput(fresh.name);
    });

    const sync = () => {
      const updated = learningService.getProfileSync();
      setProfile(updated);
      setNameInput(updated.name);
    };
    window.addEventListener('bashkir-progress-updated', sync);
    return () => window.removeEventListener('bashkir-progress-updated', sync);
  }, []);

  const favoriteWords = useMemo(
    () => INITIAL_WORDS.filter((w) => profile.favoriteWordIds.includes(w.id)),
    [profile.favoriteWordIds]
  );

  const problematicWords = useMemo(
    () =>
      Object.values(reviews)
        .filter((r) => r.incorrectCount > 0)
        .sort((a, b) => b.incorrectCount - a.incorrectCount)
        .slice(0, 5)
        .map((r) => ({
          review: r,
          word: INITIAL_WORDS.find((w) => w.id === r.wordId),
        }))
        .filter((item) => item.word !== undefined),
    [reviews]
  );

  const accuracyStats = useMemo(() => {
    const total = attempts.length;
    const correct = attempts.filter((a) => a.isCorrect).length;
    const avgMs =
      total > 0
        ? Math.round(attempts.reduce((sum, a) => sum + a.responseTimeMs, 0) / total)
        : 0;
    return {
      total,
      correct,
      accuracy: total > 0 ? Math.round((correct / total) * 100) : 0,
      avgSec: (avgMs / 1000).toFixed(1),
    };
  }, [attempts]);

  const totalBookEpisodes = useMemo(
    () => INITIAL_BOOKS.reduce((sum, b) => sum + b.episodes.length, 0),
    []
  );

  const unlockedCount = useMemo(
    () =>
      INITIAL_ACHIEVEMENTS.filter((ach) =>
        profile.unlockedAchievementIds.includes(ach.id)
      ).length,
    [profile.unlockedAchievementIds]
  );

  const filteredAchievements = useMemo(() => {
    return INITIAL_ACHIEVEMENTS.filter((ach) => {
      const unlocked = profile.unlockedAchievementIds.includes(ach.id);
      if (achFilter === 'unlocked') return unlocked;
      if (achFilter === 'in_progress') return !unlocked;
      return true;
    });
  }, [achFilter, profile.unlockedAchievementIds]);

  const levelProgress = getLevelProgress(profile.xp);
  const initials = profile.name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    const updated = learningService.saveProfileSync({
      ...profile,
      name: nameInput.trim(),
    });
    setProfile({ ...updated });
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  };

  const handleLogout = () => {
    learningService.logout();
    const guest = learningService.getProfileSync();
    setProfile(guest);
    setNameInput(guest.name);
  };

  const handleReset = () => {
    if (
      window.confirm(
        'Вы уверены, что хотите сбросить весь учебный прогресс? Это очистит статистику и покажет приветственный экран с нуля.'
      )
    ) {
      const fresh = learningService.resetAllProgress();
      setProfile({ ...fresh });
      setNameInput(fresh.name);
    }
  };

  const chartAttempts = attempts.slice(0, 12).reverse();
  const completedEpisodesCount = (profile.completedBookEpisodeIds || []).length;

  return (
    <div className="space-y-6">
      {/* 1. Шапка профиля */}
      <div className="rounded-3xl bg-gradient-to-br from-[#2D4F3E] to-[#3E6B54] p-6 sm:p-8 text-white shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-2xl font-bold backdrop-blur-xs border border-white/25">
              {initials || 'У'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold">{profile.name}</h1>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold">
                  Уровень {levelProgress.level}
                </span>
              </div>
              <p className="text-sm text-white/85 mt-0.5">
                {getRankTitle(levelProgress.level)}
              </p>
              <p className="text-xs text-white/70 mt-1">
                {isAuth && authEmail
                  ? `Аккаунт: ${authEmail}`
                  : 'Гостевой режим (локальное сохранение)'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/leaderboard"
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/25 transition"
            >
              <Trophy className="h-4 w-4" />
              Рейтинг
            </Link>
            {isAuth ? (
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/20 transition"
              >
                <LogOut className="h-4 w-4" />
                Выйти
              </button>
            ) : (
              <Link
                to="/auth"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#2D4F3E] hover:bg-[#F7F6F2] transition"
              >
                <LogIn className="h-4 w-4" />
                Войти / Регистрация
              </Link>
            )}
          </div>
        </div>

        {/* Нелинейная шкала опыта */}
        <div className="mt-6 rounded-2xl bg-black/15 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium mb-1.5">
            <span>
              Прогресс до уровня {levelProgress.level + 1} (осталось {levelProgress.xpRemaining} XP)
            </span>
            <span>
              {levelProgress.xpIntoLevel} / {levelProgress.xpForNextStep} XP (всего {profile.xp} XP)
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-white/20">
            <div
              className="h-2.5 rounded-full bg-amber-300 transition-all"
              style={{ width: `${levelProgress.progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* 2. Сводная статистика */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#5A655E] mb-2">
            <span>Словарный запас</span>
            <BookOpen className="h-4 w-4 text-[#2D4F3E]" />
          </div>
          <div className="text-2xl font-bold text-[#1F2924]">
            {profile.learnedWordIds.length}{' '}
            <span className="text-sm font-normal text-[#5A655E]">/ {INITIAL_WORDS.length}</span>
          </div>
          <div className="mt-1 text-xs text-[#5A655E]">
            В избранном: {profile.favoriteWordIds.length}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#5A655E] mb-2">
            <span>Уроки и чтение</span>
            <CheckCircle2 className="h-4 w-4 text-[#2D4F3E]" />
          </div>
          <div className="text-2xl font-bold text-[#1F2924]">
            {profile.completedLessonIds.length}{' '}
            <span className="text-sm font-normal text-[#5A655E]">/ {INITIAL_LESSONS.length}</span>
          </div>
          <div className="mt-1 text-xs text-[#5A655E]">
            Историй: {profile.completedStoryIds.length}/{INITIAL_STORIES.length} • Эпизодов:{' '}
            {completedEpisodesCount}/{totalBookEpisodes}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#5A655E] mb-2">
            <span>Игры и серия</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-[#1F2924]">{profile.streakDays} дн.</div>
          <div className="mt-1 text-xs text-[#5A655E]">
            Уровней игр: {profile.completedGameLevelIds.length} / {INITIAL_GAME_LEVELS.length}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#5A655E] mb-2">
            <span>Точность и скорость</span>
            <Target className="h-4 w-4 text-[#2D4F3E]" />
          </div>
          <div className="text-2xl font-bold text-[#1F2924]">{accuracyStats.accuracy}%</div>
          <div className="mt-1 text-xs text-[#5A655E]">
            Верно: {accuracyStats.correct} из {accuracyStats.total} • ~{accuracyStats.avgSec} с
          </div>
        </div>
      </div>

      {/* 3. Достижения */}
      <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#2D4F3E]" />
            <h2 className="text-lg font-bold text-[#1F2924]">
              Достижения ({unlockedCount} из {INITIAL_ACHIEVEMENTS.length})
            </h2>
          </div>

          <div className="flex gap-1.5 rounded-xl bg-[#F7F6F2] p-1">
            {[
              { id: 'all', label: 'Все' },
              { id: 'unlocked', label: `Полученные (${unlockedCount})` },
              {
                id: 'in_progress',
                label: `В процессе (${INITIAL_ACHIEVEMENTS.length - unlockedCount})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setAchFilter(tab.id as typeof achFilter)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  achFilter === tab.id
                    ? 'bg-[#2D4F3E] text-white'
                    : 'text-[#5A655E] hover:text-[#1F2924]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredAchievements.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D5D2C8] bg-[#F7F6F2]/60 p-6 text-center text-sm text-[#5A655E]">
            {achFilter === 'unlocked'
              ? 'Пока нет полученных наград. Пройдите первый урок или игровой уровень!'
              : 'Поздравляем! Все доступные достижения уже получены.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredAchievements.map((ach) => {
              const unlocked = profile.unlockedAchievementIds.includes(ach.id);
              const current = getCurrentMetric(profile, ach);
              const progressPct = Math.min(100, Math.round((current / ach.threshold) * 100));

              return (
                <div
                  key={ach.id}
                  className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                    unlocked
                      ? 'border-[#2D4F3E]/50 bg-[#E6EFEA]/55'
                      : 'border-[#E2E0D8] bg-[#F7F6F2]/50'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F2924]">
                        {unlocked ? (
                          <Sparkles className="h-4 w-4 shrink-0 text-amber-500" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-[#8C9690]" />
                        )}
                        {ach.title}
                      </span>
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                          unlocked
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-white text-[#5A655E] border border-[#E2E0D8]'
                        }`}
                      >
                        {unlocked
                          ? 'Получено'
                          : `${Math.min(current, ach.threshold)} / ${ach.threshold}`}
                      </span>
                    </div>
                    <p className="text-xs text-[#5A655E] mb-3">{ach.description}</p>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-[#E2E0D8]">
                    <div
                      className={`h-1.5 rounded-full transition-all ${
                        unlocked ? 'bg-emerald-600' : 'bg-[#2D4F3E]'
                      }`}
                      style={{ width: `${unlocked ? 100 : progressPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. График динамики последних ответов */}
      <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6">
        <div className="flex items-center justify-between gap-2 mb-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#2D4F3E]" />
            <h2 className="text-lg font-bold text-[#1F2924]">Динамика последних ответов</h2>
          </div>
          <div className="flex items-center gap-3 text-xs text-[#5A655E]">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#2D4F3E]" /> Верно
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-red-500" /> Ошибка
            </span>
          </div>
        </div>
        <p className="text-xs text-[#5A655E] mb-6">
          Высота столбца показывает время раздумья в секундах (до 15 с).
        </p>

        {chartAttempts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D5D2C8] bg-[#F7F6F2]/50 p-6 text-center text-xs text-[#5A655E]">
            Пройдите хотя бы одно упражнение в уроках или играх, чтобы появился график скорости и точности ответов.
          </div>
        ) : (
          <div className="flex h-48 items-end gap-3 border-b border-[#E2E0D8] pb-2 pt-4 px-2">
            {chartAttempts.map((att) => {
              const sec = Math.min(15, Math.max(0.5, att.responseTimeMs / 1000));
              const barHeightPx = Math.max(18, Math.round((sec / 15) * 130));
              return (
                <div
                  key={att.id}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                  title={`${getExerciseLabel(att.exerciseType)}: ${att.userAnswer} (${sec.toFixed(1)} с)`}
                >
                  <span className="text-[11px] font-medium text-[#5A655E]">
                    {sec.toFixed(1)}с
                  </span>
                  <div
                    className={`w-full max-w-[40px] rounded-t-lg transition-all ${
                      att.isCorrect ? 'bg-[#2D4F3E]' : 'bg-red-500'
                    }`}
                    style={{ height: `${barHeightPx}px` }}
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5. Сложные слова, Избранное и Последняя активность */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-amber-600" />
            <h2 className="text-base font-bold text-[#1F2924]">Сложные слова</h2>
          </div>

          {problematicWords.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#D5D2C8] bg-[#F7F6F2]/50 p-5 text-center text-xs text-[#5A655E]">
              Слов с регулярными ошибками пока нет. Отличный результат!
            </p>
          ) : (
            <div className="space-y-2.5">
              {problematicWords.map(({ word, review }) => (
                <Link
                  key={word!.id}
                  to={`/dictionary/${word!.id}`}
                  className="flex items-center justify-between rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-3 text-xs hover:border-[#2D4F3E]"
                >
                  <div>
                    <span className="font-bold text-[#1F2924]">{word!.bashkir}</span>
                    <span className="text-[#5A655E]"> — {word!.russian}</span>
                  </div>
                  <span className="rounded-md bg-red-100 px-2 py-0.5 font-semibold text-red-800">
                    Ошибок: {review.incorrectCount}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bookmark className="h-5 w-5 text-amber-500" />
              <h2 className="text-base font-bold text-[#1F2924]">
                Избранное ({favoriteWords.length})
              </h2>
            </div>
            <Link to="/dictionary" className="text-xs font-semibold text-[#2D4F3E] hover:underline">
              В словарь →
            </Link>
          </div>

          {favoriteWords.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#D5D2C8] bg-[#F7F6F2]/50 p-5 text-center text-xs text-[#5A655E]">
              Отмечайте важные слова закладкой в уроках и словаре — они появятся здесь.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {favoriteWords.slice(0, 12).map((word) => (
                <Link
                  key={word.id}
                  to={`/dictionary/${word.id}`}
                  className="rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] px-3 py-2 text-xs transition hover:border-[#2D4F3E] hover:bg-white"
                >
                  <span className="font-bold text-[#2D4F3E]">{word.bashkir}</span>
                  <span className="text-[#5A655E]"> — {word.russian}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-[#2D4F3E]" />
            <h2 className="text-base font-bold text-[#1F2924]">Последние задания</h2>
          </div>

          {attempts.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#D5D2C8] bg-[#F7F6F2]/50 p-5 text-center text-xs text-[#5A655E]">
              История попыток пока пуста. Выполните упражнения в уроках или сыграйте в Wordle.
            </p>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {attempts.slice(0, 6).map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between rounded-xl border border-[#E2E0D8] bg-[#F7F6F2]/60 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 pr-2">
                    <span className="block font-semibold text-[#1F2924]">
                      {getExerciseLabel(att.exerciseType)}
                    </span>
                    <span className="block text-[#5A655E] truncate">
                      {att.userAnswer || '—'}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                      att.isCorrect
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {att.isCorrect ? 'Верно' : 'Ошибка'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 6. Настройки имени и сброс */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSaveName}
          className="lg:col-span-7 rounded-3xl border border-[#E2E0D8] bg-white p-6 space-y-3"
        >
          <h2 className="text-base font-bold text-[#1F2924]">Личные данные</h2>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="flex-1 rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-4 py-2.5 text-sm text-[#1F2924] focus:border-[#2D4F3E] focus:bg-white focus:outline-none"
              placeholder="Ваше имя"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2D4F3E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#223C2F]"
            >
              <UserCheck className="h-4 w-4" />
              Сохранить
            </button>
          </div>
          {savedMsg && (
            <p className="text-xs font-semibold text-emerald-700">
              Имя профиля успешно обновлено!
            </p>
          )}
        </form>

        <div className="lg:col-span-5 rounded-3xl border border-red-200 bg-white p-6 flex flex-col justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-red-900">Сброс прогресса</h3>
            <p className="text-xs text-[#5A655E] mt-1">
              Очистит статистику и вернёт начальный экран (Empty State) для демонстрации с нуля.
            </p>
          </div>
          <button
            onClick={handleReset}
            className="inline-flex w-fit items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
          >
            <Trash2 className="h-4 w-4" />
            Сбросить прогресс
          </button>
        </div>
      </div>
    </div>
  );
};