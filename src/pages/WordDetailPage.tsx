import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Bookmark, CheckCircle2, RotateCcw } from 'lucide-react';
import { learningService } from '../services/learningService';
import { Word, WordReview } from '../types';
import { LoadingState, ErrorState, EmptyState } from '../components/common/AsyncStateView';

export const WordDetailPage: React.FC = () => {
  const { wordId } = useParams<{ wordId: string }>();
  const navigate = useNavigate();

  const [word, setWord] = useState<Word | null>(null);
  const [review, setReview] = useState<WordReview | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState(() => learningService.getProfileSync());

  const loadWord = useCallback(async () => {
    if (!wordId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await learningService.fetchWordById(wordId);
      if (data) {
        setWord(data.word);
        setReview(data.review);
      } else {
        setWord(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки карточки слова');
    } finally {
      setLoading(false);
    }
  }, [wordId]);

  useEffect(() => {
    loadWord();
  }, [loadWord]);

  if (loading) return <LoadingState lines={1} />;
  if (error) return <ErrorState message={error} onRetry={loadWord} />;

  if (!word) {
    return (
      <EmptyState
        title="Слово не найдено"
        description="В словаре нет записи с указанным идентификатором."
        actionLabel="Вернуться в словарь"
        onAction={() => navigate('/dictionary')}
      />
    );
  }

  const isFav = profile.favoriteWordIds.includes(word.id);
  const isLearned = profile.learnedWordIds.includes(word.id);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        to="/dictionary"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A655E] hover:text-[#1F2924]"
      >
        <ArrowLeft className="h-4 w-4" />
        Назад в словарь
      </Link>

      <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 sm:p-8 shadow-2xs space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="rounded-lg bg-[#E6EFEA] px-2.5 py-1 text-xs font-semibold text-[#2D4F3E]">
              Уровень {word.difficulty}
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1F2924] mt-3">
              {word.bashkir}
            </h1>
            {word.transcription && (
              <p className="text-sm text-[#5A655E] mt-1">
                Транскрипция: {word.transcription}
              </p>
            )}
            <p className="text-xl font-semibold text-[#2D4F3E] mt-2">
              {word.russian}
            </p>
          </div>

          <div className="flex gap-2">
            <button
              onClick={() => {
                const updated = learningService.markWordAsLearned(word.id);
                setProfile({ ...updated });
                window.dispatchEvent(new Event('bashkir-progress-updated'));
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                isLearned
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'border border-[#D5D2C8] bg-[#F7F6F2] text-[#1F2924]'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {isLearned ? 'Изучено' : 'Отметить изученным'}
            </button>

            <button
              onClick={() => {
                const updated = learningService.toggleFavoriteWord(word.id);
                setProfile({ ...updated });
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                isFav
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-[#D5D2C8] bg-[#F7F6F2] text-[#1F2924]'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isFav ? 'fill-amber-500' : ''}`} />
              {isFav ? 'В избранном' : 'В избранное'}
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F7F6F2] p-5 space-y-1">
          <span className="text-xs font-bold uppercase text-[#5A655E]">
            Пример употребления в предложении:
          </span>
          <p className="text-base font-bold text-[#1F2924]">{word.exampleBashkir}</p>
          <p className="text-sm text-[#5A655E]">{word.exampleRussian}</p>
        </div>

        {/* Блок параметров интервального повторения SM-2 */}
        <div className="rounded-2xl border border-[#E2E0D8] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1F2924]">
            <RotateCcw className="h-4 w-4 text-[#2D4F3E]" />
            Статистика памяти (Алгоритм SM-2)
          </div>
          {review ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl bg-[#F7F6F2] p-3">
                <span className="text-[#5A655E] block">Всего ответов</span>
                <strong className="text-base text-[#1F2924]">{review.attemptsCount}</strong>
              </div>
              <div className="rounded-xl bg-[#F7F6F2] p-3">
                <span className="text-[#5A655E] block">Успешно / Ошибок</span>
                <strong className="text-base text-[#1F2924]">
                  {review.correctCount} / {review.incorrectCount}
                </strong>
              </div>
              <div className="rounded-xl bg-[#F7F6F2] p-3">
                <span className="text-[#5A655E] block">Интервал</span>
                <strong className="text-base text-[#1F2924]">
                  {review.intervalDays} дн.
                </strong>
              </div>
              <div className="rounded-xl bg-[#F7F6F2] p-3">
                <span className="text-[#5A655E] block">Коэфф. лёгкости (EF)</span>
                <strong className="text-base text-[#1F2924]">
                  {review.easeFactor.toFixed(2)}
                </strong>
              </div>
            </div>
          ) : (
            <p className="text-xs text-[#5A655E]">
              Вы ещё не встречали это слово в проверочных упражнениях. Пройдите урок по теме, чтобы запустить расчёт кривой забывания.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
