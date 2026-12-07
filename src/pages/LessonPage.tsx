import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Eye,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { learningService } from '../services/learningService';
import { Lesson, Word } from '../types';
import { LoadingState, ErrorState, EmptyState } from '../components/common/AsyncStateView';

export const LessonPage: React.FC = () => {
  const { lessonId } = useParams<{ lessonId: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [words, setWords] = useState<Word[]>([]);

  const [mode, setMode] = useState<'cards' | 'practice' | 'completed'>('cards');
  const [currentWordIndex, setCurrentWordIndex] = useState(0);
  const [showTranslation, setShowTranslation] = useState(true);

  const [profile, setProfile] = useState(() => learningService.getProfileSync());

  const [currentExIndex, setCurrentExIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [selectedChipIndices, setSelectedChipIndices] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; message: string } | null>(
    null
  );
  const [correctAnswersCount, setCorrectAnswersCount] = useState(0);
  const questionStartTimeRef = useRef<number>(Date.now());

  const loadLesson = useCallback(async () => {
    if (!lessonId) return;
    setLoading(true);
    setError(null);
    setMode('cards');
    setCurrentWordIndex(0);
    setShowTranslation(true);
    setCurrentExIndex(0);
    setSelectedOption('');
    setSelectedChipIndices([]);
    setFeedback(null);
    setCorrectAnswersCount(0);

    try {
      const result = await learningService.fetchLessonById(lessonId);
      if (!result) {
        setLesson(null);
        setWords([]);
      } else {
        setLesson(result.lesson);
        setWords(result.words);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки урока');
    } finally {
      setLoading(false);
    }
  }, [lessonId]);

  useEffect(() => {
    loadLesson();
  }, [loadLesson]);

  useEffect(() => {
    const syncProfile = () => setProfile(learningService.getProfileSync());
    window.addEventListener('bashkir-progress-updated', syncProfile);
    return () => window.removeEventListener('bashkir-progress-updated', syncProfile);
  }, []);

  useEffect(() => {
    questionStartTimeRef.current = Date.now();
  }, [currentExIndex, mode]);

  if (loading) return <LoadingState lines={2} />;
  if (error) return <ErrorState message={error} onRetry={loadLesson} />;

  if (!lesson || words.length === 0) {
    return (
      <EmptyState
        title="Урок не найден"
        description="Запрошенный урок не существует или был перемещён."
        actionLabel="Вернуться в каталог уроков"
        onAction={() => navigate('/lessons')}
      />
    );
  }

  const currentWord = words[currentWordIndex] ?? words[0];
  const isFavorite = profile.favoriteWordIds.includes(currentWord.id);
  const isLearned = profile.learnedWordIds.includes(currentWord.id);

  const handleToggleFavorite = () => {
    const updated = learningService.toggleFavoriteWord(currentWord.id);
    setProfile({ ...updated });
  };

  const handleMarkLearned = () => {
    const updated = learningService.markWordAsLearned(currentWord.id);
    setProfile({ ...updated });
  };

  // --- ЛОГИКА УПРАЖНЕНИЙ И КОНСТРУКТОРА ПРЕДЛОЖЕНИЙ ---
  const currentExercise = lesson.exercises[currentExIndex];
  const assembledWords =
    currentExercise?.options
      ? selectedChipIndices.map((idx) => currentExercise.options![idx])
      : [];

  const currentAnswer =
    currentExercise?.type === 'sentence-builder'
      ? assembledWords.join(' ').trim()
      : selectedOption.trim();

  const handleWordChipClick = (chipIdx: number) => {
    if (feedback || selectedChipIndices.includes(chipIdx)) return;
    setSelectedChipIndices((prev) => [...prev, chipIdx]);
  };

  const handleRemoveAssembledWord = (posIdx: number) => {
    if (feedback) return;
    setSelectedChipIndices((prev) => prev.filter((_, i) => i !== posIdx));
  };

  const handleCheckAnswer = () => {
    if (!currentExercise || feedback || !currentAnswer) return;

    const isCorrect =
      currentAnswer.toLowerCase() === currentExercise.correctAnswer.toLowerCase();
    const responseTimeMs = Date.now() - questionStartTimeRef.current;

    learningService.recordAttempt({
      itemId: lesson.id,
      wordId: currentExercise.targetWordId,
      exerciseType: currentExercise.type,
      userAnswer: currentAnswer,
      isCorrect,
      responseTimeMs,
    });

    if (isCorrect) {
      setCorrectAnswersCount((c) => c + 1);
      setFeedback({
        isCorrect: true,
        message: 'Дөрөҫ! (Правильно!) Отличная работа.',
      });
    } else {
      setFeedback({
        isCorrect: false,
        message: `Хата (Ошибка). Правильный ответ: «${currentExercise.correctAnswer}»`,
      });
    }
  };

  const handleNextExercise = () => {
    setFeedback(null);
    setSelectedOption('');
    setSelectedChipIndices([]);

    if (currentExIndex + 1 < lesson.exercises.length) {
      setCurrentExIndex((i) => i + 1);
    } else {
      const updated = learningService.completeLesson(
        lesson.id,
        lesson.xpReward,
        lesson.wordIds
      );
      setProfile({ ...updated });
      setMode('completed');
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/lessons"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A655E] hover:text-[#1F2924]"
        >
          <ArrowLeft className="h-4 w-4" />
          К списку уроков
        </Link>
        <div className="flex gap-2">
          <button
            onClick={() => setMode('cards')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              mode === 'cards'
                ? 'bg-[#2D4F3E] text-white'
                : 'bg-white text-[#5A655E] border border-[#E2E0D8]'
            }`}
          >
            1. Карточки слов ({words.length})
          </button>
          <button
            onClick={() => setMode('practice')}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              mode === 'practice'
                ? 'bg-[#2D4F3E] text-white'
                : 'bg-white text-[#5A655E] border border-[#E2E0D8]'
            }`}
          >
            2. Упражнения ({lesson.exercises.length})
          </button>
        </div>
      </div>

      <div>
        <span className="text-xs font-semibold uppercase tracking-wider text-[#2D4F3E]">
          {lesson.topicLabel} • Уровень {lesson.difficulty}
        </span>
        <h1 className="text-2xl font-bold text-[#1F2924]">{lesson.title}</h1>
      </div>

      {mode === 'cards' && (
        <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 sm:p-8 shadow-2xs">
          <div className="flex items-center justify-between mb-6">
            <span className="text-xs font-semibold text-[#5A655E]">
              Слово {currentWordIndex + 1} из {words.length}
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleMarkLearned}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  isLearned
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'border border-[#D5D2C8] bg-[#F7F6F2] text-[#1F2924] hover:border-[#2D4F3E]'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {isLearned ? 'Изучено (+10 XP)' : 'Отметить изученным'}
              </button>

              <button
                onClick={handleToggleFavorite}
                className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  isFavorite
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-[#D5D2C8] bg-[#F7F6F2] text-[#5A655E]'
                }`}
              >
                <Bookmark className={`h-3.5 w-3.5 ${isFavorite ? 'fill-amber-500' : ''}`} />
                {isFavorite ? 'В избранном' : 'В избранное'}
              </button>
            </div>
          </div>

          <div className="my-6 rounded-2xl bg-[#F7F6F2] p-8 text-center">
            <div className="text-3xl sm:text-4xl font-bold text-[#2D4F3E] mb-2">
              {currentWord.bashkir}
            </div>
            {currentWord.transcription && (
              <div className="text-sm text-[#5A655E] mb-4">
                Транскрипция: {currentWord.transcription}
              </div>
            )}

            {showTranslation ? (
              <div className="space-y-3 border-t border-[#E2E0D8] pt-4 mt-4">
                <div className="text-xl font-semibold text-[#1F2924]">
                  {currentWord.russian}
                </div>
                <div className="rounded-xl bg-white p-3.5 text-sm">
                  <p className="font-semibold text-[#2D4F3E]">{currentWord.exampleBashkir}</p>
                  <p className="text-xs text-[#5A655E] mt-0.5">{currentWord.exampleRussian}</p>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowTranslation(true)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#D5D2C8] bg-white px-4 py-2 text-xs font-semibold text-[#2D4F3E]"
              >
                <Eye className="h-3.5 w-3.5" />
                Показать перевод и пример
              </button>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              onClick={() => setCurrentWordIndex((i) => Math.max(0, i - 1))}
              disabled={currentWordIndex === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D5D2C8] px-4 py-2.5 text-sm font-medium text-[#1F2924] disabled:opacity-40"
            >
              <ArrowLeft className="h-4 w-4" />
              Назад
            </button>

            <button
              onClick={() => setShowTranslation((v) => !v)}
              className="text-xs font-medium text-[#5A655E] hover:underline"
            >
              {showTranslation ? 'Скрыть перевод' : 'Показать перевод'}
            </button>

            {currentWordIndex + 1 < words.length ? (
              <button
                onClick={() => setCurrentWordIndex((i) => i + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D4F3E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#223C2F]"
              >
                Далее
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                onClick={() => setMode('practice')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D4F3E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#223C2F]"
              >
                Перейти к упражнениям
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'practice' && currentExercise && (
        <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 sm:p-8 shadow-2xs space-y-6">
          <div className="flex items-center justify-between text-xs font-semibold text-[#5A655E]">
            <span>
              Задание {currentExIndex + 1} из {lesson.exercises.length}
            </span>
            <span>
              Тип:{' '}
              {currentExercise.type === 'sentence-builder'
                ? 'Конструктор предложений'
                : 'Выбор ответа'}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl font-bold text-[#1F2924]">
            {currentExercise.question}
          </h2>

          {currentExercise.type === 'multiple-choice' && currentExercise.options && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentExercise.options.map((opt) => (
                <button
                  key={opt}
                  onClick={() => !feedback && setSelectedOption(opt)}
                  className={`rounded-xl border p-4 text-left text-sm font-semibold transition ${
                    selectedOption === opt
                      ? 'border-[#2D4F3E] bg-[#E6EFEA] text-[#2D4F3E]'
                      : 'border-[#E2E0D8] bg-[#F7F6F2]/60 text-[#1F2924] hover:border-[#2D4F3E]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {currentExercise.type === 'sentence-builder' && currentExercise.options && (
            <div className="space-y-4">
              <div className="min-h-16 rounded-2xl border-2 border-dashed border-[#D5D2C8] bg-[#F7F6F2] p-4 flex flex-wrap items-center gap-2">
                {assembledWords.length === 0 ? (
                  <span className="text-xs text-[#8C9690]">
                    Нажимайте на слова ниже в правильном порядке, чтобы собрать фразу...
                  </span>
                ) : (
                  assembledWords.map((w, posIdx) => (
                    <button
                      key={`${w}-${posIdx}`}
                      onClick={() => handleRemoveAssembledWord(posIdx)}
                      disabled={Boolean(feedback)}
                      className="rounded-xl bg-[#2D4F3E] px-3 py-1.5 text-sm font-semibold text-white shadow-2xs disabled:opacity-80"
                    >
                      {w} ✕
                    </button>
                  ))
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {currentExercise.options.map((wordOpt, chipIdx) => {
                  const isUsed = selectedChipIndices.includes(chipIdx);
                  return (
                    <button
                      key={`${wordOpt}-${chipIdx}`}
                      disabled={isUsed || Boolean(feedback)}
                      onClick={() => handleWordChipClick(chipIdx)}
                      className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                        isUsed
                          ? 'border-[#E2E0D8] bg-[#EFECE6] text-[#8C9690] opacity-50 cursor-not-allowed'
                          : 'border-[#D5D2C8] bg-white text-[#1F2924] hover:border-[#2D4F3E] hover:bg-[#E6EFEA]/40'
                      }`}
                    >
                      {wordOpt}
                    </button>
                  );
                })}
                {selectedChipIndices.length > 0 && !feedback && (
                  <button
                    onClick={() => setSelectedChipIndices([])}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium text-[#5A655E] hover:text-red-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Очистить
                  </button>
                )}
              </div>
            </div>
          )}

          {feedback && (
            <div
              className={`rounded-2xl p-4 text-sm font-medium ${
                feedback.isCorrect
                  ? 'border border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border border-red-300 bg-red-50 text-red-900'
              }`}
            >
              <p className="font-bold">{feedback.message}</p>
              {currentExercise.explanation && (
                <p className="mt-1 text-xs opacity-90">{currentExercise.explanation}</p>
              )}
            </div>
          )}

          <div className="flex justify-end pt-2">
            {!feedback ? (
              <button
                onClick={handleCheckAnswer}
                disabled={!currentAnswer}
                className="rounded-xl bg-[#2D4F3E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#223C2F] disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Проверить ответ
              </button>
            ) : (
              <button
                onClick={handleNextExercise}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2D4F3E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#223C2F]"
              >
                {currentExIndex + 1 < lesson.exercises.length
                  ? 'Следующее задание'
                  : 'Завершить урок'}
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {mode === 'completed' && (
        <div className="rounded-3xl border border-[#E2E0D8] bg-white p-8 text-center space-y-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E6EFEA] text-[#2D4F3E]">
            <Sparkles className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold text-[#1F2924]">
            Афарин! (Молодец!) Урок завершён
          </h2>
          <p className="text-sm text-[#5A655E]">
            Вы правильно выполнили {correctAnswersCount} из {lesson.exercises.length} упражнений и
            получили <strong>+{lesson.xpReward} XP</strong>. Все слова урока добавлены в систему
            интервального повторения.
          </p>
          <div className="flex justify-center gap-3 pt-4">
            <Link
              to="/lessons"
              className="rounded-xl border border-[#D5D2C8] px-5 py-2.5 text-sm font-semibold text-[#1F2924]"
            >
              В каталог уроков
            </Link>
            <Link
              to="/games"
              className="rounded-xl bg-[#2D4F3E] px-5 py-2.5 text-sm font-semibold text-white"
            >
              Перейти к игровой карте →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};