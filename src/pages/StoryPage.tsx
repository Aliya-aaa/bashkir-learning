import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Eye,
  Bookmark,
  CheckCircle2,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { learningService } from '../services/learningService';
import { Story, Word } from '../types';
import { LoadingState, ErrorState, EmptyState } from '../components/common/AsyncStateView';

function cleanWordToken(raw: string): string {
  return raw.replace(/[.,!?;:«»"()—-]/g, '').trim();
}

export const StoryPage: React.FC = () => {
  const { storyId } = useParams<{ storyId: string }>();
  const navigate = useNavigate();

  const [story, setStory] = useState<Story | null>(null);
  const [dictionary, setDictionary] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showFullTranslation, setShowFullTranslation] = useState(false);
  const [selectedWordToken, setSelectedWordToken] = useState<{
    token: string;
    translation: string;
    matchedWord?: Word;
  } | null>(null);

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [profile, setProfile] = useState(() => learningService.getProfileSync());
  const startTimeRef = useRef<number>(Date.now());

  const loadStoryData = useCallback(async () => {
    if (!storyId) return;
    setLoading(true);
    setError(null);
    setShowFullTranslation(false);
    setSelectedWordToken(null);
    setAnswers({});
    setQuizSubmitted(false);

    try {
      const [fetchedStory, allWords] = await Promise.all([
        learningService.fetchStoryById(storyId),
        learningService.fetchDictionary(),
      ]);
      setStory(fetchedStory);
      setDictionary(allWords);
      startTimeRef.current = Date.now();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки истории');
    } finally {
      setLoading(false);
    }
  }, [storyId]);

  useEffect(() => {
    loadStoryData();
  }, [loadStoryData]);

  useEffect(() => {
    const sync = () => setProfile(learningService.getProfileSync());
    window.addEventListener('bashkir-progress-updated', sync);
    return () => window.removeEventListener('bashkir-progress-updated', sync);
  }, []);

  if (loading) return <LoadingState lines={2} />;
  if (error) return <ErrorState message={error} onRetry={loadStoryData} />;

  if (!story) {
    return (
      <EmptyState
        title="История не найдена"
        description="Возможно, вы перешли по неверной ссылке."
        actionLabel="К списку историй"
        onAction={() => navigate('/stories')}
      />
    );
  }

  const handleWordClick = (rawToken: string) => {
    const cleanToken = cleanWordToken(rawToken);
    if (!cleanToken) return;
    const lower = cleanToken.toLowerCase();

    const translation =
      story.vocabularyMap[rawToken] ||
      story.vocabularyMap[cleanToken] ||
      dictionary.find((w) => w.bashkir.toLowerCase() === lower)?.russian;

    const matchedWord = dictionary.find(
      (w) =>
        w.bashkir.toLowerCase() === lower ||
        (w.bashkir.length >= 4 && lower.startsWith(w.bashkir.toLowerCase().slice(0, 4)))
    );

    setSelectedWordToken({
      token: cleanToken,
      translation: translation || 'Слово в контексте предложения (см. полный перевод ниже)',
      matchedWord,
    });
  };

  const handleSubmitQuiz = () => {
    if (quizSubmitted) return;
    setQuizSubmitted(true);

    let correctCount = 0;
    story.questions.forEach((q) => {
      if (answers[q.id] === q.correctAnswerIndex) {
        correctCount++;
      }
    });

    const isSuccess = correctCount >= Math.ceil(story.questions.length / 2);
    const responseTimeMs = Date.now() - startTimeRef.current;

    learningService.recordAttempt({
      itemId: story.id,
      exerciseType: 'story-quiz',
      userAnswer: `${correctCount}/${story.questions.length}`,
      isCorrect: isSuccess,
      responseTimeMs,
    });

    if (isSuccess) {
      const updated = learningService.completeStory(story.id, story.xpReward);
      setProfile({ ...updated });
    }
  };

  const correctAnswersTotal = story.questions.filter(
    (q) => answers[q.id] === q.correctAnswerIndex
  ).length;
  const passed =
    quizSubmitted && correctAnswersTotal >= Math.ceil(story.questions.length / 2);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Link
        to="/stories"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A655E] hover:text-[#1F2924]"
      >
        <ArrowLeft className="h-4 w-4" />
        Ко всем историям
      </Link>

      {/* Блок текста истории */}
      <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 sm:p-8 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#2D4F3E]">
              Этап {story.stage ?? 1} • {story.topicLabel}
            </span>
            <h1 className="text-2xl font-bold text-[#1F2924] mt-0.5">
              {story.title}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setShowFullTranslation((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-3.5 py-2 text-xs font-semibold text-[#2D4F3E] hover:border-[#2D4F3E]"
          >
            <Eye className="h-3.5 w-3.5" />
            {showFullTranslation ? 'Скрыть перевод текста' : 'Показать перевод текста'}
          </button>
        </div>

        <p className="text-xs text-[#5A655E]">
          Нажмите на любое слово в тексте, чтобы увидеть его перевод и добавить в повторение:
        </p>

        {/* Интерактивный текст по словам */}
        <div className="rounded-2xl bg-[#F7F6F2] p-5 leading-relaxed text-lg text-[#1F2924]">
          {story.bashkirText.split(' ').map((token, idx) => (
            <React.Fragment key={idx}>
              <button
                type="button"
                onClick={() => handleWordClick(token)}
                className="rounded-md px-1 py-0.5 font-medium transition hover:bg-[#2D4F3E] hover:text-white"
              >
                {token}
              </button>{' '}
            </React.Fragment>
          ))}
        </div>

        {/* Карточка выбранного слова из текста */}
        {selectedWordToken && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#2D4F3E]/30 bg-[#E6EFEA]/60 p-4">
            <div>
              <span className="text-xs font-semibold uppercase text-[#2D4F3E]">
                Перевод слова
              </span>
              <div className="text-base font-bold text-[#1F2924]">
                «{selectedWordToken.token}» — {selectedWordToken.translation}
              </div>
            </div>
            {selectedWordToken.matchedWord && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const updated = learningService.markWordAsLearned(
                      selectedWordToken.matchedWord!.id
                    );
                    setProfile({ ...updated });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D4F3E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#223C2F]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {profile.learnedWordIds.includes(selectedWordToken.matchedWord.id)
                    ? 'В повторении'
                    : 'В повторение (SM-2)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const updated = learningService.toggleFavoriteWord(
                      selectedWordToken.matchedWord!.id
                    );
                    setProfile({ ...updated });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#2D4F3E] shadow-2xs"
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${
                      profile.favoriteWordIds.includes(selectedWordToken.matchedWord.id)
                        ? 'fill-amber-500 text-amber-500'
                        : ''
                    }`}
                  />
                  {profile.favoriteWordIds.includes(selectedWordToken.matchedWord.id)
                    ? 'В избранном'
                    : 'В избранное'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Полный перевод истории */}
        {showFullTranslation && (
          <div className="rounded-2xl border border-[#E2E0D8] bg-white p-4 text-sm text-[#4A554E]">
            <span className="block font-bold text-[#1F2924] mb-1">
              Литературный перевод:
            </span>
            {story.russianTranslation}
          </div>
        )}
      </div>

      {/* Блок проверки понимания текста */}
      <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 sm:p-8 shadow-2xs space-y-5">
        <h2 className="text-lg font-bold text-[#1F2924]">
          Мини-проверка понимания ({story.questions.length} вопроса)
        </h2>

        <div className="space-y-5">
          {story.questions.map((q, qIdx) => (
            <div key={q.id} className="space-y-2.5">
              <p className="text-sm font-bold text-[#1F2924]">
                {qIdx + 1}. {q.question}
              </p>
              <div className="space-y-2">
                {q.options.map((opt, optIdx) => {
                  const isSelected = answers[q.id] === optIdx;
                  const isCorrectOpt = q.correctAnswerIndex === optIdx;

                  let style =
                    'border-[#E2E0D8] bg-[#F7F6F2]/60 text-[#1F2924] hover:border-[#2D4F3E]';
                  if (quizSubmitted) {
                    if (isCorrectOpt) {
                      style = 'border-emerald-400 bg-emerald-50 text-emerald-900';
                    } else if (isSelected && !isCorrectOpt) {
                      style = 'border-red-300 bg-red-50 text-red-900';
                    }
                  } else if (isSelected) {
                    style = 'border-[#2D4F3E] bg-[#E6EFEA] text-[#2D4F3E]';
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      disabled={quizSubmitted}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                      }
                      className={`w-full rounded-xl border p-3.5 text-left text-sm font-medium transition ${style}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {!quizSubmitted ? (
          <button
            type="button"
            onClick={handleSubmitQuiz}
            disabled={Object.keys(answers).length < story.questions.length}
            className="w-full rounded-xl bg-[#2D4F3E] py-3 text-sm font-semibold text-white transition hover:bg-[#223C2F] disabled:opacity-50"
          >
            Проверить ответы
          </button>
        ) : (
          <div
            className={`rounded-2xl border p-5 text-center space-y-2 ${
              passed
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                : 'border-amber-300 bg-amber-50 text-amber-950'
            }`}
          >
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-[#2D4F3E]">
              {passed ? <Sparkles className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
            </div>
            <h3 className="text-base font-bold">
              Результат: {correctAnswersTotal} из {story.questions.length} правильных ответов
            </h3>
            {passed ? (
              <p className="text-xs text-emerald-800">
                Начислено +{story.xpReward} XP за работу с текстом!
              </p>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setQuizSubmitted(false);
                  startTimeRef.current = Date.now();
                }}
                className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-[#2D4F3E] px-4 py-2 text-xs font-semibold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Попробовать ещё раз
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};