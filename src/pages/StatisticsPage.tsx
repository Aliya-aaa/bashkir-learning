import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { BarChart3, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { learningService } from '../services/learningService';
import { INITIAL_WORDS } from '../data/mockData';
import { EmptyState } from '../components/common/AsyncStateView';

export const StatisticsPage: React.FC = () => {
  const navigate = useNavigate();
  const profile = learningService.getProfileSync();
  const attempts = learningService.getAttemptsSync();
  const reviews = learningService.getReviewsSync();

  if (attempts.length === 0 && profile.learnedWordIds.length === 0) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-[#1F2924]">Статистика обучения</h1>
        <EmptyState
          title="История учебной активности пока пуста"
          description="Пройдите хотя бы одно упражнение в уроке или сыграйте в Wordle, чтобы здесь появились графики точности, скорости ответа и анализ сложных тем."
          actionLabel="Перейти к первому уроку"
          onAction={() => navigate('/lessons/lesson-1')}
        />
      </div>
    );
  }

  const correctAttempts = attempts.filter((a) => a.isCorrect).length;
  const accuracyPercent =
    attempts.length > 0 ? Math.round((correctAttempts / attempts.length) * 100) : 100;

  const avgResponseSeconds =
    attempts.length > 0
      ? (
          attempts.reduce((acc, a) => acc + a.responseTimeMs, 0) /
          attempts.length /
          1000
        ).toFixed(1)
      : '0.0';

  // Анализ слов с наибольшим числом ошибок
  const problematicWords = Object.values(reviews)
    .filter((r) => r.incorrectCount > 0)
    .sort((a, b) => b.incorrectCount - a.incorrectCount)
    .slice(0, 5)
    .map((r) => ({
      review: r,
      word: INITIAL_WORDS.find((w) => w.id === r.wordId),
    }))
    .filter((item) => item.word !== undefined);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2924]">Статистика обучения</h1>
        <p className="text-sm text-[#5A655E]">
          Аналитика ваших ответов, времени реакции и динамики усвоения башкирской лексики
        </p>
      </div>

      {/* Сводные карточки */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <span className="text-xs text-[#5A655E]">Средняя точность ответов</span>
          <div className="mt-1 text-2xl font-bold text-[#2D4F3E]">
            {accuracyPercent}%
          </div>
          <span className="text-xs text-[#5A655E]">
            Верно: {correctAttempts} из {attempts.length}
          </span>
        </div>

        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <span className="text-xs text-[#5A655E]">Среднее время ответа</span>
          <div className="mt-1 text-2xl font-bold text-[#1F2924] flex items-center gap-1.5">
            <Clock className="h-5 w-5 text-[#2D4F3E]" />
            {avgResponseSeconds} с
          </div>
          <span className="text-xs text-[#5A655E]">Признак для ML-модели памяти</span>
        </div>

        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <span className="text-xs text-[#5A655E]">Изучено слов</span>
          <div className="mt-1 text-2xl font-bold text-[#1F2924]">
            {profile.learnedWordIds.length}
          </div>
          <span className="text-xs text-[#5A655E]">
            Уроков пройдено: {profile.completedLessonIds.length}
          </span>
        </div>

        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-5">
          <span className="text-xs text-[#5A655E]">Пройдено игровых уровней</span>
          <div className="mt-1 text-2xl font-bold text-[#1F2924]">
            {profile.completedGameLevelIds.length} / 10
          </div>
          <span className="text-xs text-[#5A655E]">
            Историй прочитано: {profile.completedStoryIds.length}
          </span>
        </div>
      </div>

      {/* Визуальный график последних 10 попыток (Время ответа и успешность) */}
      <div className="rounded-2xl border border-[#E2E0D8] bg-white p-6">
        <div className="flex items-center gap-2 mb-1">
          <BarChart3 className="h-5 w-5 text-[#2D4F3E]" />
          <h2 className="text-lg font-bold text-[#1F2924]">
            Динамика последних ответов (время раздумья и точность)
          </h2>
        </div>
        <p className="text-xs text-[#5A655E] mb-6">
          Зелёные столбцы — верные ответы, красные — ошибки. Высота отражает время раздумья в секундах.
        </p>

        <div className="flex h-44 items-end gap-3 border-b border-[#E2E0D8] pb-2 pt-6 px-2">
          {attempts
            .slice(0, 12)
            .reverse()
            .map((att) => {
              const sec = Math.min(15, Math.max(1, att.responseTimeMs / 1000));
              const heightPercent = Math.round((sec / 15) * 100);
              return (
                <div
                  key={att.id}
                  className="flex flex-1 flex-col items-center gap-1"
                  title={`Ответ: ${att.userAnswer} (${sec.toFixed(1)} сек)`}
                >
                  <span className="text-[10px] text-[#5A655E]">
                    {sec.toFixed(1)}с
                  </span>
                  <div
                    className={`w-full max-w-[36px] rounded-t-lg transition-all ${
                      att.isCorrect ? 'bg-[#2D4F3E]' : 'bg-red-500'
                    }`}
                    style={{ height: `${Math.max(18, heightPercent)}%` }}
                  />
                </div>
              );
            })}
        </div>
      </div>

      {/* Слова с наибольшим количеством ошибок и журнал истории */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-6">
          <h2 className="text-base font-bold text-[#1F2924] flex items-center gap-2 mb-3">
            <AlertCircle className="h-4 w-4 text-amber-600" />
            Слова, вызывающие наибольшие трудности
          </h2>
          {problematicWords.length === 0 ? (
            <p className="text-xs text-[#5A655E]">
              У вас пока нет слов с регулярными ошибками. Отличный результат!
            </p>
          ) : (
            <div className="space-y-2.5">
              {problematicWords.map(({ word, review }) => (
                <Link
                  key={word!.id}
                  to={`/dictionary/${word!.id}`}
                  className="flex items-center justify-between rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] p-3 hover:border-[#2D4F3E]"
                >
                  <div>
                    <span className="font-bold text-sm text-[#1F2924]">
                      {word!.bashkir}
                    </span>{' '}
                    <span className="text-xs text-[#5A655E]">— {word!.russian}</span>
                  </div>
                  <span className="rounded-md bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                    Ошибок: {review.incorrectCount}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#E2E0D8] bg-white p-6">
          <h2 className="text-base font-bold text-[#1F2924] flex items-center gap-2 mb-3">
            <CheckCircle2 className="h-4 w-4 text-[#2D4F3E]" />
            Последние выполненные задания
          </h2>
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {attempts.slice(0, 8).map((att) => (
              <div
                key={att.id}
                className="flex items-center justify-between rounded-xl border border-[#E2E0D8] px-3.5 py-2.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#1F2924]">
                    {att.exerciseType === 'wordle'
                      ? 'Игра Wordle'
                      : att.exerciseType === 'word-search'
                      ? 'Филворд'
                      : att.exerciseType === 'story-quiz'
                      ? 'Мини-история'
                      : 'Упражнение урока'}
                  </span>
                  <span className="block text-[#5A655E]">
                    Ответ: «{att.userAnswer}»
                  </span>
                </div>
                <span
                  className={`font-bold ${
                    att.isCorrect ? 'text-emerald-700' : 'text-red-600'
                  }`}
                >
                  {att.isCorrect ? 'Верно' : 'Ошибка'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
