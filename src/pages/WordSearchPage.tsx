import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, RotateCcw, CheckCircle2, Sparkles, X } from 'lucide-react';
import { learningService } from '../services/learningService';
import {
  generateWordSearchGrid,
  GeneratedWordSearch,
} from '../utils/wordSearchGenerator';
import { GameLevel } from '../types';
import { LoadingState, ErrorState } from '../components/common/AsyncStateView';

const DEFAULT_WORDS = ['ҒАИЛӘ', 'ӘСӘЙ', 'АТАЙ', 'ҠУСТЫ'];

export const WordSearchPage: React.FC = () => {
  const { levelId } = useParams<{ levelId: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState<GameLevel | null>(null);

  const [targetWords, setTargetWords] = useState<string[]>(DEFAULT_WORDS);
  const [puzzle, setPuzzle] = useState<GeneratedWordSearch | null>(null);
  const [selectedCells, setSelectedCells] = useState<string[]>([]);
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [foundCellKeys, setFoundCellKeys] = useState<Set<string>>(new Set());
  const [startTime, setStartTime] = useState<number>(Date.now());

  const initPuzzle = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let wordsToUse = DEFAULT_WORDS;
      let gridSize = 7;

      if (levelId) {
        const fetched = await learningService.fetchGameLevelById(levelId);
        setLevel(fetched);
        if (fetched?.config.wordSearchWords?.length) {
          wordsToUse = fetched.config.wordSearchWords;
        }
        if (fetched?.config.wordSearchGridSize) {
          gridSize = fetched.config.wordSearchGridSize;
        }
      }

      const generated = generateWordSearchGrid(wordsToUse, gridSize);
      setTargetWords(wordsToUse.map((w) => w.toUpperCase()));
      setPuzzle(generated);
      setSelectedCells([]);
      setFoundWords([]);
      setFoundCellKeys(new Set());
      setStartTime(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки филворда');
    } finally {
      setLoading(false);
    }
  }, [levelId]);

  useEffect(() => {
    initPuzzle();
  }, [initPuzzle]);

  if (loading) return <LoadingState lines={2} />;
  if (error || !puzzle) {
    return (
      <ErrorState
        message={error || 'Не удалось сгенерировать сетку'}
        onRetry={initPuzzle}
      />
    );
  }

  const isGameComplete = foundWords.length === targetWords.length;

  const selectedWord = selectedCells
    .map((k) => {
      const [r, c] = k.split('-').map(Number);
      return puzzle.grid[r][c];
    })
    .join('');

  const handleCellClick = (r: number, c: number) => {
    if (isGameComplete) return;
    const key = `${r}-${c}`;

    const nextSelected = selectedCells.includes(key)
      ? selectedCells.filter((k) => k !== key)
      : [...selectedCells, key];

    const currentString = nextSelected
      .map((k) => {
        const [row, col] = k.split('-').map(Number);
        return puzzle.grid[row][col];
      })
      .join('');

    if (targetWords.includes(currentString) && !foundWords.includes(currentString)) {
      const updatedFound = [...foundWords, currentString];
      setFoundWords(updatedFound);

      const updatedKeys = new Set(foundCellKeys);
      nextSelected.forEach((k) => updatedKeys.add(k));
      setFoundCellKeys(updatedKeys);
      setSelectedCells([]);

      if (updatedFound.length === targetWords.length) {
        const responseTimeMs = Date.now() - startTime;
        learningService.recordAttempt({
          itemId: level?.id || 'word-search-free',
          exerciseType: 'word-search',
          userAnswer: updatedFound.join(','),
          isCorrect: true,
          responseTimeMs,
        });
        learningService.completeGameLevel(
          level?.id || 'level-3',
          level?.xpReward || 60
        );
      }
    } else {
      setSelectedCells(nextSelected);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/games"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A655E] hover:text-[#1F2924]"
        >
          <ArrowLeft className="h-4 w-4" />
          На игровую карту
        </Link>
        <button
          type="button"
          onClick={initPuzzle}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D5D2C8] bg-white px-3.5 py-2 text-xs font-semibold text-[#1F2924] transition hover:border-[#2D4F3E] hover:bg-[#F7F6F2]"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Перезапустить сетку
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
        {/* Поле сетки филворда (7 колонок) */}
        <div className="md:col-span-7 rounded-3xl border border-[#E2E0D8] bg-white p-6 text-center shadow-2xs">
          <h1 className="text-xl font-bold text-[#1F2924] mb-1">
            Филворд {level ? `• ${level.title}` : ''}
          </h1>
          <p className="text-xs text-[#5A655E] mb-5">
            Нажимайте на буквы по порядку (по горизонтали или вертикали), чтобы выделить башкирское слово
          </p>

          <div
            className="mx-auto grid w-fit gap-1.5"
            style={{
              gridTemplateColumns: `repeat(${puzzle.grid.length}, minmax(0, 1fr))`,
            }}
          >
            {puzzle.grid.map((row, rIdx) =>
              row.map((letter, cIdx) => {
                const key = `${rIdx}-${cIdx}`;
                const isSelected = selectedCells.includes(key);
                const isFound = foundCellKeys.has(key);

                let cellClass =
                  'border-[#D5D2C8] bg-[#F7F6F2] text-[#1F2924] hover:border-[#2D4F3E]';
                if (isSelected) {
                  cellClass = 'border-[#2D4F3E] bg-[#2D4F3E] text-white scale-95';
                } else if (isFound) {
                  cellClass = 'border-emerald-500 bg-emerald-100 text-emerald-900';
                }

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => handleCellClick(rIdx, cIdx)}
                    className={`flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl border text-base font-bold transition ${cellClass}`}
                  >
                    {letter}
                  </button>
                );
              })
            )}
          </div>

          {selectedCells.length > 0 && (
            <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#E2E0D8] bg-[#F7F6F2] px-4 py-2.5">
              <span className="text-xs font-medium text-[#5A655E]">
                Выбрано:
                <strong className="ml-1.5 tracking-wider text-sm text-[#2D4F3E]">
                  {selectedWord}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedCells([])}
                className="inline-flex items-center gap-1 rounded-xl border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 shadow-2xs transition hover:border-red-300 hover:bg-red-50"
              >
                <X className="h-3.5 w-3.5" />
                Снять выделение
              </button>
            </div>
          )}
        </div>

        {/* Панель списка слов и прогресса (5 колонок) */}
        <div className="md:col-span-5 rounded-3xl border border-[#E2E0D8] bg-white p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-[#1F2924] mb-1">
              Слова для поиска
            </h2>
            <p className="text-xs text-[#5A655E] mb-4">
              Найдено: {foundWords.length} из {targetWords.length}
            </p>

            <div className="space-y-2.5">
              {targetWords.map((word) => {
                const found = foundWords.includes(word);
                return (
                  <div
                    key={word}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-bold ${
                      found
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800 line-through'
                        : 'border-[#E2E0D8] bg-[#F7F6F2] text-[#1F2924]'
                    }`}
                  >
                    <span>{word}</span>
                    {found && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                  </div>
                );
              })}
            </div>
          </div>

          {isGameComplete && (
            <div className="mt-6 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-center space-y-2">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-200 text-emerald-800">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-emerald-950">
                Афарин! Все слова найдены!
              </h3>
              <p className="text-xs text-emerald-800">
                Вы получили <strong>+{level?.xpReward || 60} XP</strong>.
              </p>
              <Link
                to="/games"
                className="mt-2 inline-block w-full rounded-xl bg-[#2D4F3E] py-2 text-xs font-semibold text-white hover:bg-[#223C2F]"
              >
                Вернуться на карту уровней
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};