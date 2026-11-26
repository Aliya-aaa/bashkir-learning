import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Flame, Sparkles, BookOpen, Medal, UserPlus } from 'lucide-react';
import { learningService, LeaderboardResponse } from '../services/learningService';
import { LoadingState, ErrorState, EmptyState } from '../components/common/AsyncStateView';

export const LeaderboardPage: React.FC = () => {
  const [sortBy, setSortBy] = useState<'level' | 'streak'>('level');
  const [data, setData] = useState<LeaderboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAuth = learningService.isAuthenticated();

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await learningService.fetchLeaderboard(sortBy);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось загрузить таблицу лидеров.');
    } finally {
      setLoading(false);
    }
  }, [sortBy]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  return (
    <div className="space-y-6">
      {/* Заголовок и переключатель двух отдельных рейтингов */}
      <div className="bg-white rounded-3xl border border-[#E2E0D8] p-6 sm:p-7 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E6EFEA] text-[#2D4F3E] text-xs font-semibold mb-2">
            <Trophy className="w-3.5 h-3.5" />
            Рейтинг платформы
          </div>
          <h1 className="text-2xl font-bold text-[#1F2924]">Топ участников</h1>
          <p className="text-sm text-[#5A655E] mt-1">
            {sortBy === 'level'
              ? 'Ранжирование по набранным очкам опыта (XP) и уровню обучения'
              : 'Ранжирование по длине непрерывной серии ежедневных занятий (страйку)'}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[#F7F6F2] border border-[#E2E0D8] self-start md:self-auto">
          <button
            type="button"
            onClick={() => setSortBy('level')}
            className={`px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2 transition ${
              sortBy === 'level'
                ? 'bg-[#2D4F3E] text-white shadow-xs'
                : 'text-[#5A655E] hover:text-[#1F2924]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            По уровню и XP
          </button>
          <button
            type="button"
            onClick={() => setSortBy('streak')}
            className={`px-4 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2 transition ${
              sortBy === 'streak'
                ? 'bg-[#D97706] text-white shadow-xs'
                : 'text-[#5A655E] hover:text-[#1F2924]'
            }`}
          >
            <Flame className="w-4 h-4" />
            По страйку (дням)
          </button>
        </div>
      </div>

      {!isAuth && (
        <div className="bg-[#E6EFEA] border border-[#2D4F3E]/20 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#1F2924]">
            Сейчас вы просматриваете рейтинг как гость. Зарегистрируйтесь, чтобы отображаться в топе под своим именем.
          </p>
          <Link
            to="/auth"
            className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#2D4F3E] hover:bg-[#223C2F] text-white text-xs font-semibold shrink-0 transition"
          >
            <UserPlus className="w-4 h-4" />
            Войти / Регистрация
          </Link>
        </div>
      )}

      {loading && <LoadingState lines={5} />}
      {!loading && error && <ErrorState message={error} onRetry={loadLeaderboard} />}
      {!loading && !error && data && data.items.length === 0 && (
        <EmptyState
          title="Рейтинг пока пуст"
          description="Пройдите первый урок, чтобы занять первое место в таблице лидеров."
        />
      )}

      {!loading && !error && data && data.items.length > 0 && (
        <>
          {/* Топ-3 карточки */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {data.items.slice(0, 3).map((entry) => {
              const medalColors =
                entry.rank === 1
                  ? 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
                  : entry.rank === 2
                    ? 'bg-[#F1F5F9] text-[#475569] border-[#CBD5E1]'
                    : 'bg-[#FFEDD5] text-[#C2410C] border-[#FED7AA]';

              return (
                <div
                  key={entry.userId}
                  className={`bg-white rounded-2xl border p-5 flex flex-col justify-between transition ${
                    entry.isCurrentUser
                      ? 'border-[#2D4F3E] ring-2 ring-[#2D4F3E]/15'
                      : 'border-[#E2E0D8]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold border ${medalColors}`}
                    >
                      <Medal className="w-3.5 h-3.5" />
                      #{entry.rank} место
                    </span>
                    {entry.isCurrentUser && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-[#E6EFEA] text-[#2D4F3E]">
                        Это вы
                      </span>
                    )}
                  </div>

                  <div className="text-lg font-bold text-[#1F2924] mb-3">{entry.name}</div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#F1EFE9] text-sm">
                    <span className="font-bold text-[#2D4F3E]">
                      Ур. {entry.level} • {entry.xp} XP
                    </span>
                    <span className="font-semibold text-[#B45309] inline-flex items-center gap-1">
                      <Flame className="w-4 h-4" />
                      {entry.streakDays} дн.
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Полная таблица участников */}
          <div className="bg-white rounded-3xl border border-[#E2E0D8] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E2E0D8] flex items-center justify-between">
              <h2 className="font-bold text-[#1F2924]">Общая таблица ({data.totalParticipants})</h2>
              {data.currentUserRank && (
                <span className="text-xs font-semibold text-[#2D4F3E] bg-[#E6EFEA] px-3 py-1 rounded-full">
                  Ваша позиция: #{data.currentUserRank}
                </span>
              )}
            </div>

            <div className="divide-y divide-[#F1EFE9]">
              {data.items.map((entry) => (
                <div
                  key={entry.userId}
                  className={`px-6 py-4 flex items-center justify-between gap-4 ${
                    entry.isCurrentUser ? 'bg-[#E6EFEA]/55' : 'hover:bg-[#F7F6F2]/70'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${
                        entry.rank <= 3
                          ? 'bg-[#2D4F3E] text-white'
                          : 'bg-[#F7F6F2] text-[#5A655E]'
                      }`}
                    >
                      {entry.rank}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-[#1F2924] truncate flex items-center gap-2">
                        {entry.name}
                        {entry.isCurrentUser && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#2D4F3E] text-white">
                            Вы
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-[#5A655E] flex items-center gap-3 mt-0.5">
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="w-3.5 h-3.5" />
                          Слов: {entry.learnedWordsCount}
                        </span>
                        <span>Уроков: {entry.completedLessonsCount}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div
                      className={`text-right ${
                        sortBy === 'level' ? 'text-[#2D4F3E] font-bold' : 'text-[#5A655E] font-medium'
                      }`}
                    >
                      <div className="text-sm">{entry.xp} XP</div>
                      <div className="text-xs">Уровень {entry.level}</div>
                    </div>
                    <div
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
                        sortBy === 'streak'
                          ? 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]'
                          : 'bg-[#F7F6F2] text-[#5A655E]'
                      }`}
                    >
                      <Flame className="w-3.5 h-3.5" />
                      {entry.streakDays} дн.
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default LeaderboardPage;
