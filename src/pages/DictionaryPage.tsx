import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Bookmark,
  RotateCcw,
  ArrowRight,
  Play,
  X,
  CheckCircle2,
  XCircle,
  Sparkles,
  HelpCircle,
} from 'lucide-react';
import { learningService } from '../services/learningService';
import { Word, WordReview } from '../types';
import { matchesBashkirSearch } from '../utils/spacedRepetition';
import { BashkirLettersBar } from '../components/common/BashkirLettersBar';
import { LoadingState, ErrorState, EmptyState } from '../components/common/AsyncStateView';

type ReviewMode = 'choice' | 'type' | 'sentence';

interface ReviewCard {
  word: Word;
  mode: ReviewMode;
  options?: string[];
  sentenceTokens?: string[];
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildReviewDeck(reviewWords: Word[], allWords: Word[]): ReviewCard[] {
  const pool = reviewWords.slice(0, 10);
  return pool.map((word, idx) => {
    const tokens = word.exampleBashkir.trim().split(/\s+/).filter(Boolean);
    const desiredMode: ReviewMode =
      idx % 3 === 0 ? 'choice' : idx % 3 === 1 ? 'type' : 'sentence';

    const mode: ReviewMode =
      desiredMode === 'sentence' && tokens.length < 2 ? 'choice' : desiredMode;

    if (mode === 'choice') {
      const distractors = shuffleArray(
        allWords.filter((w) => w.id !== word.id && w.russian !== word.russian)
      )
        .slice(0, 3)
        .map((w) => w.russian);
      return {
        word,
        mode,
        options: shuffleArray([word.russian, ...distractors]),
      };
    }

    if (mode === 'sentence') {
      return {
        word,
        mode,
        sentenceTokens: shuffleArray(tokens),
      };
    }

    return { word, mode };
  });
}

export const DictionaryPage: React.FC = () => {
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'favorites' | 'review'>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');

  const [profile, setProfile] = useState(() => learningService.getProfileSync());
  const [reviews, setReviews] = useState<Record<string, WordReview>>(() =>
    learningService.getReviewsSync()
  );
  const [recommendedIds, setRecommendedIds] = useState<string[]>(() =>
    learningService.getRecommendedWordsForReviewSync(50).map((r) => r.word.id)
  );

  // Состояние тренажёра повторения
  const [reviewDeck, setReviewDeck] = useState<ReviewCard[]>([]);
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [cardIndex, setCardIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState('');
  const [typedAnswer, setTypedAnswer] = useState('');
  const [selectedTokenIndices, setSelectedTokenIndices] = useState<number[]>([]);
  const [showTypeHint, setShowTypeHint] = useState(false);
  const [cardFeedback, setCardFeedback] = useState<{
    isCorrect: boolean;
    message: string;
  } | null>(null);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionFinished, setSessionFinished] = useState(false);
  const cardStartTimeRef = useRef<number>(Date.now());

  const refreshLocalState = useCallback(() => {
    setProfile(learningService.getProfileSync());
    setReviews(learningService.getReviewsSync());
    setRecommendedIds(
      learningService.getRecommendedWordsForReviewSync(50).map((r) => r.word.id)
    );
  }, []);

  const loadDictionary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dictWords] = await Promise.all([
        learningService.fetchDictionary(),
        learningService.fetchProfile(),
      ]);
      setWords(dictWords);
      refreshLocalState();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки словаря');
    } finally {
      setLoading(false);
    }
  }, [refreshLocalState]);

  useEffect(() => {
    loadDictionary();
  }, [loadDictionary]);

  useEffect(() => {
    window.addEventListener('bashkir-progress-updated', refreshLocalState);
    return () => window.removeEventListener('bashkir-progress-updated', refreshLocalState);
  }, [refreshLocalState]);

  const recommendedIdSet = useMemo(() => new Set(recommendedIds), [recommendedIds]);

  const reviewWordsList = useMemo(
    () => words.filter((w) => recommendedIdSet.has(w.id)),
    [words, recommendedIdSet]
  );

  const filteredWords = useMemo(() => {
    return words.filter((word) => {
      if (activeTab === 'favorites' && !profile.favoriteWordIds.includes(word.id)) {
        return false;
      }
      if (activeTab === 'review' && !recommendedIdSet.has(word.id)) {
        return false;
      }
      if (selectedTopic !== 'all' && word.topic !== selectedTopic) {
        return false;
      }
      return matchesBashkirSearch(word, searchQuery);
    });
  }, [words, activeTab, profile.favoriteWordIds, recommendedIdSet, selectedTopic, searchQuery]);

  if (loading) return <LoadingState lines={4} />;
  if (error) return <ErrorState message={error} onRetry={loadDictionary} />;

  const handleToggleFav = (wordId: string) => {
    const updated = learningService.toggleFavoriteWord(wordId);
    setProfile({ ...updated });
  };

  // --- ЛОГИКА ТРЕНАЖЁРА ПОВТОРЕНИЯ ---
  const resetCardInputs = () => {
    setSelectedOption('');
    setTypedAnswer('');
    setSelectedTokenIndices([]);
    setShowTypeHint(false);
    setCardFeedback(null);
    cardStartTimeRef.current = Date.now();
  };

  const handleStartReviewSession = () => {
    if (reviewWordsList.length === 0) return;
    const deck = buildReviewDeck(reviewWordsList, words);
    setReviewDeck(deck);
    setCardIndex(0);
    setSessionCorrect(0);
    setSessionFinished(false);
    resetCardInputs();
    setIsReviewOpen(true);
  };

  const handleCloseReview = () => {
    setIsReviewOpen(false);
    refreshLocalState();
  };

  const currentCard = reviewDeck[cardIndex];
  const assembledSentence =
    currentCard?.sentenceTokens
      ? selectedTokenIndices.map((idx) => currentCard.sentenceTokens![idx])
      : [];

  const currentAnswer = !currentCard
    ? ''
    : currentCard.mode === 'choice'
    ? selectedOption.trim()
    : currentCard.mode === 'type'
    ? typedAnswer.trim()
    : assembledSentence.join(' ').trim();

  const handleCheckReviewAnswer = () => {
    if (!currentCard || cardFeedback || !currentAnswer) return;

    const expected =
      currentCard.mode === 'choice'
        ? currentCard.word.russian
        : currentCard.mode === 'type'
        ? currentCard.word.bashkir
        : currentCard.word.exampleBashkir;

    const isCorrect =
      currentAnswer.trim().toLowerCase() === expected.trim().toLowerCase();
    const responseTimeMs = Date.now() - cardStartTimeRef.current;

    learningService.recordAttempt({
      itemId: 'dictionary-review',
      wordId: currentCard.word.id,
      exerciseType:
        currentCard.mode === 'sentence'
          ? 'sentence-builder'
          : currentCard.mode === 'type'
          ? 'matching'
          : 'multiple-choice',
      userAnswer: currentAnswer,
      isCorrect,
      responseTimeMs,
    });

    if (isCorrect) {
      setSessionCorrect((c) => c + 1);
      setCardFeedback({
        isCorrect: true,
        message: 'Дөрөҫ! (Верно!) Интервал повторения обновлён.',
      });
    } else {
      setCardFeedback({
        isCorrect: false,
        message: `Правильный ответ: «${expected}»`,
      });
    }
  };

  const handleNextReviewCard = () => {
    if (cardIndex + 1 < reviewDeck.length) {
      setCardIndex((i) => i + 1);
      resetCardInputs();
    } else {
      if (sessionCorrect > 0) {
        const currentProfile = learningService.getProfileSync();
        currentProfile.xp += sessionCorrect * 5;
        learningService.saveProfileSync(currentProfile);
      }
      refreshLocalState();
      setSessionFinished(true);
    }
  };

  const getModeLabel = (mode: ReviewMode): string => {
    if (mode === 'choice') return 'Выбор перевода';
    if (mode === 'type') return 'Напишите на башкирском';
    return 'Соберите пример предложения';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2924]">
            Башкирско-русский словарь
          </h1>
          <p className="text-sm text-[#5A655E]">
            Ищите слова, добавляйте в избранное и закрепляйте лексику в интерактивном тренажёре повторения
          </p>
        </div>

        <button
          type="button"
          onClick={handleStartReviewSession}
          disabled={reviewWordsList.length === 0}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#2D4F3E] px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#223C2F] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Play className="h-4 w-4 fill-current" />
          Повторить слова ({reviewWordsList.length})
        </button>
      </div>

      {/* Вкладки: Все / Избранное / Для повторения */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setActiveTab('all')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'all'
                ? 'bg-[#2D4F3E] text-white'
                : 'bg-white text-[#5A655E] border border-[#E2E0D8] hover:border-[#2D4F3E]'
            }`}
          >
            Все слова ({words.length})
          </button>
          <button
            onClick={() => setActiveTab('favorites')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'favorites'
                ? 'bg-[#2D4F3E] text-white'
                : 'bg-white text-[#5A655E] border border-[#E2E0D8] hover:border-[#2D4F3E]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" />
            Избранное ({profile.favoriteWordIds.length})
          </button>
          <button
            onClick={() => setActiveTab('review')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              activeTab === 'review'
                ? 'bg-[#2D4F3E] text-white'
                : 'bg-white text-[#5A655E] border border-[#E2E0D8] hover:border-[#2D4F3E]'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Для повторения ({reviewWordsList.length})
          </button>
        </div>

        {activeTab === 'review' && reviewWordsList.length > 0 && (
          <button
            type="button"
            onClick={handleStartReviewSession}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2D4F3E] bg-[#E6EFEA] px-4 py-2 text-xs font-bold text-[#2D4F3E] transition hover:bg-[#2D4F3E] hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Запустить тренировку по карточкам
          </button>
        )}
      </div>

      {/* Панель поиска + Виртуальная башкирская клавиатура */}
      <div className="rounded-2xl border border-[#E2E0D8] bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-8">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A655E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Введите слово по-башкирски или по-русски (например: ғаилә или семья)..."
              className="w-full rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] py-2.5 pl-10 pr-4 text-sm text-[#1F2924] focus:border-[#2D4F3E] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <select
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
              aria-label="Фильтр по теме словаря"
              className="w-full rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-3 py-2.5 text-sm text-[#1F2924] focus:border-[#2D4F3E] focus:outline-none"
            >
              <option value="all">Все тематики</option>
              <option value="greetings">Приветствия</option>
              <option value="family">Семья</option>
              <option value="food">Еда</option>
              <option value="university">Университет</option>
              <option value="city">Город</option>
              <option value="numbers">Время и числа</option>
              <option value="daily">Повседневное</option>
            </select>
          </div>
        </div>

        <BashkirLettersBar
          onSelectLetter={(letter) => setSearchQuery((prev) => prev + letter)}
        />
      </div>

      {/* Список слов */}
      {filteredWords.length === 0 ? (
        <EmptyState
          title="Слова не найдены"
          description={
            activeTab === 'favorites'
              ? 'Вы ещё не добавили ни одного слова в список избранного.'
              : activeTab === 'review'
              ? 'Сейчас нет слов, требующих срочного повторения. Пройдите уроки или игры!'
              : 'По вашему поисковому запросу ничего не найдено.'
          }
          actionLabel="Показать все слова"
          onAction={() => {
            setActiveTab('all');
            setSearchQuery('');
            setSelectedTopic('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredWords.map((word) => {
            const isFav = profile.favoriteWordIds.includes(word.id);
            const review = reviews[word.id];

            return (
              <div
                key={word.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E0D8] bg-white p-5 transition hover:border-[#2D4F3E]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <Link
                        to={`/dictionary/${word.id}`}
                        className="text-lg font-bold text-[#1F2924] hover:text-[#2D4F3E]"
                      >
                        {word.bashkir}
                      </Link>
                      {word.transcription && (
                        <span className="ml-2 text-xs text-[#5A655E]">
                          {word.transcription}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleToggleFav(word.id)}
                      aria-label="Добавить в избранное"
                      className="rounded-lg p-1.5 text-[#5A655E] hover:bg-[#F7F6F2]"
                    >
                      <Bookmark
                        className={`h-4 w-4 ${
                          isFav ? 'fill-amber-500 text-amber-500' : ''
                        }`}
                      />
                    </button>
                  </div>

                  <div className="text-sm font-semibold text-[#2D4F3E] mb-3">
                    {word.russian}
                  </div>

                  <div className="rounded-xl bg-[#F7F6F2] p-3 text-xs text-[#4A554E] mb-3">
                    <p className="font-medium text-[#1F2924]">{word.exampleBashkir}</p>
                    <p className="mt-0.5 text-[#5A655E]">{word.exampleRussian}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#E2E0D8]">
                  <span className="text-[11px] text-[#5A655E]">
                    {review
                      ? `Повторений: ${review.attemptsCount} • Ошибок: ${review.incorrectCount}`
                      : 'Новое слово'}
                  </span>
                  <Link
                    to={`/dictionary/${word.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D4F3E] hover:underline"
                  >
                    Карточка
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* МОДАЛЬНОЕ ОКНО: ИНТЕРАКТИВНЫЙ ТРЕНАЖЁР ПОВТОРЕНИЯ */}
      {isReviewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-6 sm:p-8 shadow-xl space-y-5">
            {sessionFinished ? (
              <div className="text-center space-y-4 py-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#E6EFEA] text-[#2D4F3E]">
                  <Sparkles className="h-8 w-8" />
                </div>
                <h2 className="text-2xl font-bold text-[#1F2924]">
                  Афарин! Тренировка завершена
                </h2>
                <p className="text-sm text-[#5A655E]">
                  Верных ответов: <strong>{sessionCorrect} из {reviewDeck.length}</strong>.
                  {sessionCorrect > 0 && (
                    <>
                      {' '}
                      Начислено <strong>+{sessionCorrect * 5} XP</strong>.
                    </>
                  )}
                </p>
                <div className="flex justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleStartReviewSession}
                    className="rounded-xl border border-[#D5D2C8] bg-white px-5 py-2.5 text-sm font-semibold text-[#1F2924] hover:bg-[#F7F6F2]"
                  >
                    Повторить ещё раз
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseReview}
                    className="rounded-xl bg-[#2D4F3E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#223C2F]"
                  >
                    Вернуться в словарь
                  </button>
                </div>
              </div>
            ) : (
              currentCard && (
                <>
                  {/* Шапка карточки */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-[#E6EFEA] px-2.5 py-1 text-xs font-bold text-[#2D4F3E]">
                        Карточка {cardIndex + 1} из {reviewDeck.length}
                      </span>
                      <span className="text-xs font-medium text-[#5A655E]">
                        {getModeLabel(currentCard.mode)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCloseReview}
                      className="rounded-lg p-1.5 text-[#5A655E] hover:bg-[#F7F6F2]"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {/* Прогресс-бар тренировки */}
                  <div className="h-1.5 w-full rounded-full bg-[#EFECE6]">
                    <div
                      className="h-1.5 rounded-full bg-[#2D4F3E] transition-all"
                      style={{
                        width: `${Math.round(((cardIndex + 1) / reviewDeck.length) * 100)}%`,
                      }}
                    />
                  </div>

                  {/* РЕЖИМ 1: ВЫБОР ПЕРЕВОДА */}
                  {currentCard.mode === 'choice' && currentCard.options && (
                    <div className="space-y-4">
                      <div className="rounded-2xl bg-[#F7F6F2] p-6 text-center">
                        <span className="text-xs text-[#5A655E]">
                          Выберите перевод башкирского слова:
                        </span>
                        <div className="mt-2 text-3xl font-bold text-[#2D4F3E]">
                          {currentCard.word.bashkir}
                        </div>
                        {currentCard.word.transcription && (
                          <div className="mt-1 text-xs text-[#5A655E]">
                            {currentCard.word.transcription}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {currentCard.options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            onClick={() => !cardFeedback && setSelectedOption(opt)}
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
                    </div>
                  )}

                  {/* РЕЖИМ 2: ВВОД СЛОВА НА БАШКИРСКОМ */}
                  {currentCard.mode === 'type' && (
                    <div className="space-y-4">
                      <div className="rounded-2xl bg-[#F7F6F2] p-6 text-center space-y-2">
                        <span className="text-xs text-[#5A655E]">
                          Напишите это слово на башкирском языке:
                        </span>
                        <div className="text-2xl font-bold text-[#1F2924]">
                          {currentCard.word.russian}
                        </div>
                        <div>
                          <button
                            type="button"
                            onClick={() => setShowTypeHint((v) => !v)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D5D2C8] bg-white px-2.5 py-1 text-xs font-medium text-[#2D4F3E]"
                          >
                            <HelpCircle className="h-3.5 w-3.5" />
                            {showTypeHint
                              ? `Начинается на «${currentCard.word.bashkir[0]}», букв: ${currentCard.word.bashkir.length}`
                              : 'Подсказка'}
                          </button>
                        </div>
                      </div>

                      <input
                        type="text"
                        value={typedAnswer}
                        disabled={Boolean(cardFeedback)}
                        onChange={(e) => setTypedAnswer(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && currentAnswer && !cardFeedback) {
                            handleCheckReviewAnswer();
                          }
                        }}
                        placeholder="Введите башкирское слово..."
                        className="w-full rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-4 py-3 text-base font-semibold text-[#1F2924] focus:border-[#2D4F3E] focus:bg-white focus:outline-none"
                      />

                      {!cardFeedback && (
                        <BashkirLettersBar
                          onSelectLetter={(letter) =>
                            setTypedAnswer((prev) => prev + letter)
                          }
                        />
                      )}
                    </div>
                  )}

                  {/* РЕЖИМ 3: СБОРКА ПРЕДЛОЖЕНИЯ С ЭТИМ СЛОВОМ */}
                  {currentCard.mode === 'sentence' && currentCard.sentenceTokens && (
                    <div className="space-y-4">
                      <div className="rounded-2xl bg-[#F7F6F2] p-5 text-center">
                        <span className="text-xs text-[#5A655E]">
                          Соберите пример предложения со словом «{currentCard.word.bashkir}»:
                        </span>
                        <div className="mt-1.5 text-lg font-bold text-[#1F2924]">
                          {currentCard.word.exampleRussian}
                        </div>
                      </div>

                      <div className="min-h-14 rounded-2xl border-2 border-dashed border-[#D5D2C8] bg-[#F7F6F2] p-3.5 flex flex-wrap items-center gap-2">
                        {assembledSentence.length === 0 ? (
                          <span className="text-xs text-[#8C9690]">
                            Нажимайте на слова ниже в правильном порядке...
                          </span>
                        ) : (
                          assembledSentence.map((token, posIdx) => (
                            <button
                              key={`${token}-${posIdx}`}
                              type="button"
                              disabled={Boolean(cardFeedback)}
                              onClick={() =>
                                setSelectedTokenIndices((prev) =>
                                  prev.filter((_, i) => i !== posIdx)
                                )
                              }
                              className="rounded-xl bg-[#2D4F3E] px-3 py-1.5 text-sm font-semibold text-white"
                            >
                              {token} ✕
                            </button>
                          ))
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {currentCard.sentenceTokens.map((token, idx) => {
                          const isUsed = selectedTokenIndices.includes(idx);
                          return (
                            <button
                              key={`${token}-${idx}`}
                              type="button"
                              disabled={isUsed || Boolean(cardFeedback)}
                              onClick={() =>
                                setSelectedTokenIndices((prev) => [...prev, idx])
                              }
                              className={`rounded-xl border px-3.5 py-2 text-sm font-semibold transition ${
                                isUsed
                                  ? 'border-[#E2E0D8] bg-[#EFECE6] text-[#8C9690] opacity-50 cursor-not-allowed'
                                  : 'border-[#D5D2C8] bg-white text-[#1F2924] hover:border-[#2D4F3E]'
                              }`}
                            >
                              {token}
                            </button>
                          );
                        })}
                        {selectedTokenIndices.length > 0 && !cardFeedback && (
                          <button
                            type="button"
                            onClick={() => setSelectedTokenIndices([])}
                            className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Очистить
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Обратная связь */}
                  {cardFeedback && (
                    <div
                      className={`flex items-start gap-2.5 rounded-2xl border p-4 text-sm font-medium ${
                        cardFeedback.isCorrect
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          : 'border-red-300 bg-red-50 text-red-900'
                      }`}
                    >
                      {cardFeedback.isCorrect ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 mt-0.5" />
                      ) : (
                        <XCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
                      )}
                      <div>
                        <p className="font-bold">{cardFeedback.message}</p>
                        <p className="mt-1 text-xs opacity-85">
                          {currentCard.word.bashkir} — {currentCard.word.russian}
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Кнопка действия */}
                  <div className="flex justify-end pt-1">
                    {!cardFeedback ? (
                      <button
                        type="button"
                        onClick={handleCheckReviewAnswer}
                        disabled={!currentAnswer}
                        className="rounded-xl bg-[#2D4F3E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#223C2F] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Проверить
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleNextReviewCard}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#2D4F3E] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#223C2F]"
                      >
                        {cardIndex + 1 < reviewDeck.length
                          ? 'Следующая карточка'
                          : 'Завершить тренировку'}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};