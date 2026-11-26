import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Gamepad2,
  Sparkles,
  CheckCircle2,
  Circle,
  ArrowRight,
  RotateCcw,
  Award,
  Flame,
} from 'lucide-react';
import { learningService } from '../services/learningService';
import { LoadingState, ErrorState } from '../components/common/AsyncStateView';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<Awaited<
    ReturnType<typeof learningService.fetchDashboardData>
  > | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await learningService.fetchDashboardData();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Неизвестная ошибка');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingState lines={3} />;
  if (error || !data) {
    return (
      <ErrorState
        message={error || 'Данные не получены'}
        onRetry={loadDashboard}
      />
    );
  }

  const {
    profile,
    lessons,
    gameLevels,
    achievements,
    recommendedWords,
    totalWordsCount,
  } = data;

  const isNewUser =
    profile.xp === 0 &&
    profile.learnedWordIds.length === 0 &&
    profile.completedLessonIds.length === 0;

  // Определяем следующий незавершённый урок и игровой уровень для быстрого старта
  const nextLesson =
    lessons.find((l) => !profile.completedLessonIds.includes(l.id)) || lessons[0];
  const nextGameLevel =
    gameLevels.find((g) => !profile.completedGameLevelIds.includes(g.id)) ||
    gameLevels[0];

  // Ежедневные задания (вычисляются динамически из прогресса)
  const dailyQuests = [
    {
      id: 'q1',
      title: 'Выучить минимум 3 башкирских слова',
      done: profile.learnedWordIds.length >= 3,
      link: `/lessons/${nextLesson.id}`,
    },
    {
      id: 'q2',
      title: 'Пройти 1 игровой уровень (Wordle или Филворд)',
      done: profile.completedGameLevelIds.length >= 1,
      link: '/games',
    },
    {
      id: 'q3',
      title: 'Набрать первые 50 очков опыта (XP)',
      done: profile.xp >= 50,
      link: '/lessons',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Приветственный экран для нового пользователя (Требование п. 3.1 ТЗ) */}
      {isNewUser ? (
        <div className="rounded-3xl bg-gradient-to-br from-[#2D4F3E] to-[#3E6B54] p-6 sm:p-8 text-white shadow-md">
          <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold tracking-wide uppercase mb-3">
            Рәхим итегеҙ! • Добро пожаловать!
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">
            Начните изучение башкирского языка сегодня
          </h1>
          <p className="text-white/85 max-w-2xl text-sm sm:text-base mb-6">
            У вас пока нет сохранённого прогресса. Пройдите первый интерактивный урок
            по теме «Приветствия» или сыграйте в башкирский Wordle, чтобы заработать
            первые очки опыта!
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => navigate(`/lessons/${lessons[0].id}`)}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#2D4F3E] shadow-xs transition hover:bg-[#F7F6F2]"
            >
              Начать первый урок
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => navigate('/games')}
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              Открыть игровую карту
            </button>
          </div>
        </div>
      ) : (
        /* Шапка прогресса для активного пользователя */
        <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#1F2924]">
                Һаумыһығыҙ, {profile.name}!
              </h1>
              <p className="text-sm text-[#5A655E]">
                Ваш текущий уровень: <strong className="text-[#2D4F3E]">Уровень {profile.level}</strong> • До следующего уровня осталось {100 - (profile.xp % 100)} XP
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to={`/lessons/${nextLesson.id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2D4F3E] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#223C2F]"
              >
                <BookOpen className="h-4 w-4" />
                Продолжить: {nextLesson.topicLabel}
              </Link>
              <Link
                to="/games"
                className="inline-flex items-center gap-2 rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-4 py-2.5 text-sm font-semibold text-[#1F2924] transition hover:bg-[#EAE7DF]"
              >
                <Gamepad2 className="h-4 w-4 text-[#2D4F3E]" />
                Уровень #{nextGameLevel.levelNumber}
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Карточки ключевых показателей (4 метрики из п. 3.1 ТЗ) */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#5A655E] mb-2">
            <span>Очки опыта (XP)</span>
            <Sparkles className="h-4 w-4 text-[#2D4F3E]" />
          </div>
          <div className="text-2xl font-bold text-[#1F2924]">{profile.xp} XP</div>
          <div className="mt-1 text-xs text-[#5A655E]">Уровень обучения: {profile.level}</div>
        </div>

        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#5A655E] mb-2">
            <span>Изучено слов</span>
            <BookOpen className="h-4 w-4 text-[#2D4F3E]" />
          </div>
          <div className="text-2xl font-bold text-[#1F2924]">
            {profile.learnedWordIds.length} <span className="text-sm font-normal text-[#5A655E]">/ {totalWordsCount}</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-[#EFECE6]">
            <div
              className="h-1.5 rounded-full bg-[#2D4F3E] transition-all"
              style={{
                width: `${Math.min(100, Math.round((profile.learnedWordIds.length / totalWordsCount) * 100))}%`,
              }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#5A655E] mb-2">
            <span>Пройдено уроков</span>
            <CheckCircle2 className="h-4 w-4 text-[#2D4F3E]" />
          </div>
          <div className="text-2xl font-bold text-[#1F2924]">
            {profile.completedLessonIds.length} <span className="text-sm font-normal text-[#5A655E]">/ {lessons.length}</span>
          </div>
          <div className="mt-1 text-xs text-[#5A655E]">
            Игровых уровней: {profile.completedGameLevelIds.length} / {gameLevels.length}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#5A655E] mb-2">
            <span>Серия и награды</span>
            <Flame className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-[#1F2924]">
            {profile.streakDays} дн.
          </div>
          <div className="mt-1 text-xs text-[#5A655E]">
            Достижений: {profile.unlockedAchievementIds.length} / {achievements.length}
          </div>
        </div>
      </div>

      {/* Основная сетка: Ежедневные задания + Интеллектуальное повторение */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Блок ежедневных заданий (5 колонок) */}
        <div className="lg:col-span-5 rounded-2xl border border-[#E2E0D8] bg-white p-6">
          <h2 className="text-lg font-bold text-[#1F2924] mb-1">
            Ежедневные задания
          </h2>
          <p className="text-xs text-[#5A655E] mb-4">
            Выполняйте короткие цели каждый день для закрепления лексики
          </p>
          <div className="space-y-3">
            {dailyQuests.map((q) => (
              <Link
                key={q.id}
                to={q.link}
                className={`flex items-center justify-between rounded-xl border p-3.5 transition ${
                  q.done
                    ? 'border-emerald-200 bg-emerald-50/60 text-emerald-900'
                    : 'border-[#E2E0D8] bg-[#F7F6F2]/60 hover:border-[#2D4F3E]'
                }`}
              >
                <div className="flex items-center gap-3">
                  {q.done ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  ) : (
                    <Circle className="h-5 w-5 shrink-0 text-[#8C9690]" />
                  )}
                  <span className={`text-sm font-medium ${q.done ? 'line-through opacity-80' : ''}`}>
                    {q.title}
                  </span>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#5A655E]" />
              </Link>
            ))}
          </div>
        </div>

        {/* Блок рекомендованных слов для повторения (Пункт 3.11 ТЗ — 7 колонок) */}
        <div className="lg:col-span-7 rounded-2xl border border-[#E2E0D8] bg-white p-6">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-lg font-bold text-[#1F2924] flex items-center gap-2">
              <RotateCcw className="h-5 w-5 text-[#2D4F3E]" />
              Рекомендовано для повторения (SM-2)
            </h2>
            <Link
              to="/dictionary"
              className="text-xs font-semibold text-[#2D4F3E] hover:underline"
            >
              Весь словарь →
            </Link>
          </div>
          <p className="text-xs text-[#5A655E] mb-4">
            Алгоритм подбирает слова на основе ваших ошибок, времени ответа и давности повторения
          </p>

          {recommendedWords.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#D5D2C8] bg-[#F7F6F2]/50 p-6 text-center">
              <p className="text-sm font-medium text-[#1F2924] mb-1">
                Список для срочного повторения пока пуст
              </p>
              <p className="text-xs text-[#5A655E] mb-4">
                Изучите новые слова в уроках или пройдите тест, чтобы алгоритм сформировал персональные рекомендации.
              </p>
              <Link
                to="/lessons"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D4F3E] px-4 py-2 text-xs font-semibold text-white"
              >
                Перейти к урокам
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {recommendedWords.map(({ word, review }) => (
                <Link
                  key={word.id}
                  to={`/dictionary/${word.id}`}
                  className="group flex flex-col justify-between rounded-xl border border-[#E2E0D8] bg-[#F7F6F2]/60 p-3.5 transition hover:border-[#2D4F3E] hover:bg-white"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-base font-bold text-[#1F2924] group-hover:text-[#2D4F3E]">
                        {word.bashkir}
                      </span>
                      <span className="block text-xs text-[#5A655E]">
                        {word.russian}
                      </span>
                    </div>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                        review.incorrectCount > 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-[#E6EFEA] text-[#2D4F3E]'
                      }`}
                    >
                      {review.incorrectCount > 0
                        ? `Ошибок: ${review.incorrectCount}`
                        : 'Пора освежить'}
                    </span>
                  </div>
                  <div className="mt-2 text-[11px] text-[#5A655E] truncate">
                    Пример: {word.exampleBashkir}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Секция достижений на главной */}
      <div className="rounded-2xl border border-[#E2E0D8] bg-white p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#2D4F3E]" />
            <h2 className="text-lg font-bold text-[#1F2924]">Ваши достижения</h2>
          </div>
          <Link to="/profile" className="text-xs font-semibold text-[#2D4F3E] hover:underline">
            Все награды →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {achievements.map((ach) => {
            const isUnlocked = profile.unlockedAchievementIds.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-xl border p-3.5 transition ${
                  isUnlocked
                    ? 'border-[#2D4F3E]/40 bg-[#E6EFEA]/50'
                    : 'border-[#E2E0D8] bg-[#F7F6F2]/40 opacity-65'
                }`}
              >
                <div className="text-xs font-bold text-[#1F2924] mb-1">
                  {isUnlocked ? '🏆 ' : '🔒 '}
                  {ach.title}
                </div>
                <p className="text-[11px] text-[#5A655E]">{ach.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
