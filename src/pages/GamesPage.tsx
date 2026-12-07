import React, { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Lock,
  CheckCircle2,
  Sparkles,
  Play,
  Grid,
  Type,
  MessageSquare,
  X,
  RotateCcw,
} from 'lucide-react';
import { learningService } from '../services/learningService';
import { COURSE_STAGES, INITIAL_GAME_LEVELS } from '../data/mockData';
import { Exercise, GameLevel } from '../types';
import { LoadingState, ErrorState } from '../components/common/AsyncStateView';

function resolveLevelExercises(lvl: GameLevel): Exercise[] {
  if (lvl.config?.exercises && lvl.config.exercises.length > 0) {
    return lvl.config.exercises;
  }
  const fallback = INITIAL_GAME_LEVELS.find(
    (g) => g.id === lvl.id || g.levelNumber === lvl.levelNumber
  );
  return fallback?.config.exercises || [];
}

export const GamesPage: React.FC = () => {
  const navigate = useNavigate();
  const [levels, setLevels] = useState<GameLevel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState(() => learningService.getProfileSync());
  const [selectedStage, setSelectedStage] = useState<number | 'all'>('all');

  const [activeQuizLevel, setActiveQuizLevel] = useState<GameLevel | null>(null);
  const [activeExercises, setActiveExercises] = useState<Exercise[]>([]);
  const [exIndex, setExIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState('');
  const [selectedChipIndices, setSelectedChipIndices] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ isCorrect: boolean; text: string } | null>(
    null
  );
  const startTimeRef = useRef<number>(Date.now());

  const loadLevels = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [levelsData, freshProfile] = await Promise.all([
        learningService.fetchGameLevels(),
        learningService.fetchProfile(),
      ]);
      setLevels(levelsData);
      setProfile(freshProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки игровой карты');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLevels();
  }, [loadLevels]);

  useEffect(() => {
    const sync = () => setProfile(learningService.getProfileSync());
    window.addEventListener('bashkir-progress-updated', sync);
    return () => window.removeEventListener('bashkir-progress-updated', sync);
  }, []);

  const visibleLevels = useMemo(() => {
    if (selectedStage === 'all') return levels;
    return levels.filter((lvl) => (lvl.stage ?? 1) === selectedStage);
  }, [levels, selectedStage]);

  if (loading) return <LoadingState lines={4} />;
  if (error) return <ErrorState message={error} onRetry={loadLevels} />;

  // Проверка открытия уровня по номеру предыдущего или накопленному XP
  const isLevelUnlocked = (lvl: GameLevel): boolean => {
    if (lvl.levelNumber <= 1) return true;
    const prevLevel = levels.find((l) => l.levelNumber === lvl.levelNumber - 1);
    const prevCompleted =
      prevLevel && profile.completedGameLevelIds.includes(prevLevel.id);
    return Boolean(prevCompleted) || profile.xp >= lvl.requiredXpToUnlock;
  };

  const handleStartLevel = (lvl: GameLevel) => {
    if (lvl.gameType === 'wordle') {
      navigate(`/games/wordle/${lvl.id}`);
    } else if (lvl.gameType === 'word-search') {
      navigate(`/games/word-search/${lvl.id}`);
    } else {
      const exercises = resolveLevelExercises(lvl);
      if (exercises.length === 0) return;
      setActiveQuizLevel(lvl);
      setActiveExercises(exercises);
      setExIndex(0);
      setSelectedOption('');
      setSelectedChipIndices([]);
      setFeedback(null);
      startTimeRef.current = Date.now();
    }
  };

  const currentQuizEx = activeExercises[exIndex];
  const assembledWords =
    currentQuizEx?.options
      ? selectedChipIndices.map((idx) => currentQuizEx.options![idx])
      : [];

  const currentAnswer =
    currentQuizEx?.type === 'sentence-builder'
      ? assembledWords.join(' ').trim()
      : selectedOption.trim();

  const handleCheckQuizAnswer = () => {
    if (!currentQuizEx || !activeQuizLevel || feedback || !currentAnswer) return;

    const isCorrect =
      currentAnswer.toLowerCase() === currentQuizEx.correctAnswer.toLowerCase();
    const responseTimeMs = Date.now() - startTimeRef.current;

    learningService.recordAttempt({
      itemId: activeQuizLevel.id,
      wordId: currentQuizEx.targetWordId,
      exerciseType: currentQuizEx.type,
      userAnswer: currentAnswer,
      isCorrect,
      responseTimeMs,
    });

    setFeedback({
      isCorrect,
      text: isCorrect
        ? 'Дөрөҫ! (Правильно!)'
        : `Правильный ответ: «${currentQuizEx.correctAnswer}»`,
    });
  };

  const handleNextQuizStep = () => {
    if (!activeQuizLevel) return;
    setFeedback(null);
    setSelectedOption('');
    setSelectedChipIndices([]);
    startTimeRef.current = Date.now();

    if (exIndex + 1 < activeExercises.length) {
      setExIndex((i) => i + 1);
    } else {
      const updated = learningService.completeGameLevel(
        activeQuizLevel.id,
        activeQuizLevel.xpReward
      );
      setProfile({ ...updated });
      setActiveQuizLevel(null);
      setActiveExercises([]);
    }
  };

  return (
    <div className="space-y-6">
      {/* Заголовок и быстрый запуск игр */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-3xl border border-[#E2E0D8] bg-white p-6">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2924]">
            Игровая карта ({levels.length} уровней)
          </h1>
          <p className="text-sm text-[#5A655E]">
            Пройдено: {profile.completedGameLevelIds.length} из {levels.length} • Сложность растёт от этапа к этапу
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => navigate('/games/wordle/free')}
            className="inline-flex items-center gap-2 rounded-xl bg-[#2D4F3E] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#223C2F]"
          >
            <Type className="h-4 w-4" />
            Быстрый Wordle
          </button>
          <button
            onClick={() => navigate('/games/word-search/free')}
            className="inline-flex items-center gap-2 rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-4 py-2.5 text-xs font-semibold text-[#1F2924] hover:bg-[#EAE7DF]"
          >
            <Grid className="h-4 w-4 text-[#2D4F3E]" />
            Быстрый Филворд
          </button>
        </div>
      </div>

      {/* Фильтр по этапам */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedStage('all')}
          className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
            selectedStage === 'all'
              ? 'bg-[#2D4F3E] text-white'
              : 'border border-[#E2E0D8] bg-white text-[#5A655E] hover:border-[#2D4F3E]'
          }`}
        >
          Все этапы ({levels.length})
        </button>
        {COURSE_STAGES.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setSelectedStage(st.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              selectedStage === st.id
                ? 'bg-[#2D4F3E] text-white'
                : 'border border-[#E2E0D8] bg-white text-[#5A655E] hover:border-[#2D4F3E]'
            }`}
          >
            Этап {st.id}
          </button>
        ))}
      </div>

      {/* Карточки уровней */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visibleLevels.map((lvl) => {
          const isCompleted = profile.completedGameLevelIds.includes(lvl.id);
          const unlocked = isLevelUnlocked(lvl);

          return (
            <div
              key={lvl.id}
              className={`relative flex flex-col justify-between rounded-2xl border p-5 transition ${
                isCompleted
                  ? 'border-emerald-300 bg-emerald-50/40'
                  : unlocked
                  ? 'border-[#2D4F3E] bg-white shadow-xs'
                  : 'border-[#E2E0D8] bg-[#F7F6F2]/70 opacity-75'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#E6EFEA] px-2.5 py-1 text-xs font-bold text-[#2D4F3E]">
                    {lvl.topicLabel}
                  </span>

                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="h-4 w-4" />
                      Пройден
                    </span>
                  ) : unlocked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D4F3E]">
                      <Sparkles className="h-3.5 w-3.5" />+{lvl.xpReward} XP
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5A655E]">
                      <Lock className="h-3.5 w-3.5" />
                      Нужно {lvl.requiredXpToUnlock} XP
                    </span>
                  )}
                </div>

                <h2 className="text-lg font-bold text-[#1F2924] mb-1">
                  {lvl.title}
                </h2>
                <p className="text-sm text-[#5A655E] mb-4">{lvl.description}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#E2E0D8]/80">
                <span className="inline-flex items-center gap-1 text-xs text-[#5A655E]">
                  {lvl.gameType === 'wordle' && <Type className="h-3.5 w-3.5" />}
                  {lvl.gameType === 'word-search' && <Grid className="h-3.5 w-3.5" />}
                  {lvl.gameType !== 'wordle' && lvl.gameType !== 'word-search' && (
                    <MessageSquare className="h-3.5 w-3.5" />
                  )}
                  Формат:{' '}
                  {lvl.gameType === 'wordle'
                    ? 'Башкирский Wordle'
                    : lvl.gameType === 'word-search'
                    ? 'Филворд (поиск слов)'
                    : 'Интерактивный тренажёр'}
                </span>

                <button
                  onClick={() => unlocked && handleStartLevel(lvl)}
                  disabled={!unlocked}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    unlocked
                      ? 'bg-[#2D4F3E] text-white hover:bg-[#223C2F]'
                      : 'cursor-not-allowed bg-[#E2E0D8] text-[#5A655E]'
                  }`}
                >
                  {unlocked ? (
                    <>
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {isCompleted ? 'Переиграть' : 'Играть'}
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      Закрыто
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Модальное окно для тестовых/конструкторных уровней */}
      {activeQuizLevel && currentQuizEx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white p-6 sm:p-8 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#2D4F3E]">
                {activeQuizLevel.title} • Задание {exIndex + 1} из {activeExercises.length}
              </span>
              <button
                onClick={() => {
                  setActiveQuizLevel(null);
                  setActiveExercises([]);
                }}
                className="rounded-lg p-1 text-[#5A655E] hover:bg-[#F7F6F2]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <h3 className="text-lg font-bold text-[#1F2924]">
              {currentQuizEx.question}
            </h3>

            {currentQuizEx.type === 'multiple-choice' && currentQuizEx.options && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentQuizEx.options.map((opt) => (
                  <button
                    key={opt}
                    onClick={() => !feedback && setSelectedOption(opt)}
                    className={`rounded-xl border p-3.5 text-left text-sm font-semibold transition ${
                      selectedOption === opt
                        ? 'border-[#2D4F3E] bg-[#E6EFEA] text-[#2D4F3E]'
                        : 'border-[#E2E0D8] bg-[#F7F6F2] text-[#1F2924] hover:border-[#2D4F3E]'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            {currentQuizEx.type === 'sentence-builder' && currentQuizEx.options && (
              <div className="space-y-3">
                <div className="min-h-14 rounded-xl border-2 border-dashed border-[#D5D2C8] bg-[#F7F6F2] p-3 flex flex-wrap gap-2">
                  {assembledWords.length === 0 ? (
                    <span className="text-xs text-[#8C9690]">
                      Выберите слова ниже в правильном порядке...
                    </span>
                  ) : (
                    assembledWords.map((w, posIdx) => (
                      <button
                        key={`${w}-${posIdx}`}
                        disabled={Boolean(feedback)}
                        onClick={() =>
                          setSelectedChipIndices((prev) =>
                            prev.filter((_, idx) => idx !== posIdx)
                          )
                        }
                        className="rounded-lg bg-[#2D4F3E] px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        {w} ✕
                      </button>
                    ))
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {currentQuizEx.options.map((w, chipIdx) => {
                    const isUsed = selectedChipIndices.includes(chipIdx);
                    return (
                      <button
                        key={`${w}-${chipIdx}`}
                        disabled={isUsed || Boolean(feedback)}
                        onClick={() =>
                          setSelectedChipIndices((prev) => [...prev, chipIdx])
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                          isUsed
                            ? 'border-[#E2E0D8] bg-[#EFECE6] text-[#8C9690] opacity-50 cursor-not-allowed'
                            : 'border-[#D5D2C8] bg-white text-[#1F2924] hover:border-[#2D4F3E]'
                        }`}
                      >
                        {w}
                      </button>
                    );
                  })}
                  {selectedChipIndices.length > 0 && !feedback && (
                    <button
                      onClick={() => setSelectedChipIndices([])}
                      className="inline-flex items-center gap-1 text-xs text-[#5A655E] hover:text-red-700"
                    >
                      <RotateCcw className="h-3 w-3" /> Сброс
                    </button>
                  )}
                </div>
              </div>
            )}

            {feedback && (
              <div
                className={`rounded-xl p-3.5 text-sm font-semibold ${
                  feedback.isCorrect
                    ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    : 'bg-red-50 text-red-900 border border-red-200'
                }`}
              >
                {feedback.text}
              </div>
            )}

            <div className="flex justify-end">
              {!feedback ? (
                <button
                  onClick={handleCheckQuizAnswer}
                  disabled={!currentAnswer}
                  className="rounded-xl bg-[#2D4F3E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#223C2F] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Проверить
                </button>
              ) : (
                <button
                  onClick={handleNextQuizStep}
                  className="rounded-xl bg-[#2D4F3E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#223C2F]"
                >
                  {exIndex + 1 < activeExercises.length
                    ? 'Следующее задание →'
                    : 'Завершить уровень →'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};