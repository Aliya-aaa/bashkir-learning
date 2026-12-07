import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, RotateCcw, HelpCircle, Sparkles, Delete } from 'lucide-react';
import { learningService } from '../services/learningService';
import { WORDLE_DICTIONARY_5_LETTERS } from '../data/mockData';
import { GameLevel } from '../types';
import { LoadingState, ErrorState } from '../components/common/AsyncStateView';

const MAX_ATTEMPTS = 6;
const WORD_LENGTH = 5;

const BASHKIR_KEYBOARD_ROWS = [
  ['Ә', 'Ө', 'Ү', 'Ғ', 'Ҡ', 'Ң', 'Ҙ', 'Ҫ', 'Һ'],
  ['Й', 'Ц', 'У', 'К', 'Е', 'Н', 'Г', 'Ш', 'Щ', 'З', 'Х', 'Ъ'],
  ['Ф', 'Ы', 'В', 'А', 'П', 'Р', 'О', 'Л', 'Д', 'Ж', 'Э'],
  ['Я', 'Ч', 'С', 'М', 'И', 'Т', 'Ь', 'Б', 'Ю'],
];

type LetterState = 'correct' | 'present' | 'absent';

function evaluateGuess(guess: string, target: string): LetterState[] {
  const result: LetterState[] = Array(WORD_LENGTH).fill('absent');
  const targetChars = target.split('');
  const guessChars = guess.split('');
  const used = Array(WORD_LENGTH).fill(false);

  for (let i = 0; i < WORD_LENGTH; i++) {
    if (guessChars[i] === targetChars[i]) {
      result[i] = 'correct';
      used[i] = true;
    }
  }

  for (let i = 0; i < WORD_LENGTH; i++) {
    if (result[i] === 'correct') continue;
    const foundIdx = targetChars.findIndex(
      (ch, idx) => ch === guessChars[i] && !used[idx]
    );
    if (foundIdx !== -1) {
      result[i] = 'present';
      used[foundIdx] = true;
    }
  }

  return result;
}

export const WordlePage: React.FC = () => {
  const { levelId } = useParams<{ levelId: string }>();
  const isFreeMode = !levelId || levelId === 'free';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState<GameLevel | null>(null);

  const [targetWord, setTargetWord] = useState('СӘЛӘМ');
  const [targetTranslation, setTargetTranslation] = useState('Привет');
  const [guesses, setGuesses] = useState<string[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [gameStatus, setGameStatus] = useState<'playing' | 'won' | 'lost'>('playing');
  const [showHint, setShowHint] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [startTime, setStartTime] = useState<number>(Date.now());

  const initGame = useCallback(
    async (forceRandom = false) => {
      setLoading(true);
      setError(null);
      try {
        let chosenWord = 'СӘЛӘМ';
        if (!isFreeMode && levelId && !forceRandom) {
          const fetchedLevel = await learningService.fetchGameLevelById(levelId);
          setLevel(fetchedLevel);
          if (fetchedLevel?.config.wordleTargetWord) {
            chosenWord = fetchedLevel.config.wordleTargetWord.toUpperCase();
          }
        } else {
          setLevel(null);
          const randomEntry =
            WORDLE_DICTIONARY_5_LETTERS[
              Math.floor(Math.random() * WORDLE_DICTIONARY_5_LETTERS.length)
            ];
          chosenWord = randomEntry.word.toUpperCase();
        }

        const dictMatch = WORDLE_DICTIONARY_5_LETTERS.find(
          (d) => d.word.toUpperCase() === chosenWord
        );

        setTargetWord(chosenWord);
        setTargetTranslation(dictMatch ? dictMatch.translation : 'Башкирское слово');
        setGuesses([]);
        setCurrentGuess('');
        setGameStatus('playing');
        setShowHint(false);
        setMessage(null);
        setStartTime(Date.now());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка загрузки игры Wordle');
      } finally {
        setLoading(false);
      }
    },
    [isFreeMode, levelId]
  );

  useEffect(() => {
    initGame(false);
  }, [initGame]);

  const handleKeyPress = useCallback(
    (key: string) => {
      if (gameStatus !== 'playing') return;
      setMessage(null);

      if (key === 'BACKSPACE') {
        setCurrentGuess((prev) => prev.slice(0, -1));
        return;
      }

      if (key === 'ENTER') {
        if (currentGuess.length < WORD_LENGTH) {
          setMessage('Введите слово из 5 букв');
          return;
        }

        const nextGuesses = [...guesses, currentGuess];
        setGuesses(nextGuesses);
        setCurrentGuess('');

        const isWin = currentGuess === targetWord;
        const isLastAttempt = nextGuesses.length >= MAX_ATTEMPTS;

        if (isWin || isLastAttempt) {
          const responseTimeMs = Date.now() - startTime;
          learningService.recordAttempt({
            itemId: level?.id || 'wordle-free',
            wordId: level?.targetWordId,
            exerciseType: 'wordle',
            userAnswer: currentGuess,
            isCorrect: isWin,
            responseTimeMs,
          });

          if (isWin) {
            setGameStatus('won');
            if (level) {
              learningService.completeGameLevel(level.id, level.xpReward);
            } else {
              const profile = learningService.getProfileSync();
              profile.xp += 20;
              learningService.saveProfileSync(profile);
            }
          } else {
            setGameStatus('lost');
          }
        }
        return;
      }

      if (currentGuess.length < WORD_LENGTH && /^[А-ЯЁӘӨҮҒҠҢҘҪҺ]$/i.test(key)) {
        setCurrentGuess((prev) => prev + key.toUpperCase());
      }
    },
    [currentGuess, gameStatus, guesses, level, startTime, targetWord]
  );

  useEffect(() => {
    const listener = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === 'Enter') handleKeyPress('ENTER');
      else if (e.key === 'Backspace') handleKeyPress('BACKSPACE');
      else if (e.key.length === 1) handleKeyPress(e.key.toUpperCase());
    };
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, [handleKeyPress]);

  if (loading) return <LoadingState lines={2} />;
  if (error) return <ErrorState message={error} onRetry={() => initGame(false)} />;

  const keyStates: Record<string, LetterState> = {};
  guesses.forEach((g) => {
    const states = evaluateGuess(g, targetWord);
    g.split('').forEach((char, idx) => {
      const st = states[idx];
      if (st === 'correct') {
        keyStates[char] = 'correct';
      } else if (st === 'present' && keyStates[char] !== 'correct') {
        keyStates[char] = 'present';
      } else if (!keyStates[char]) {
        keyStates[char] = 'absent';
      }
    });
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Навигация */}
      <div className="flex items-center justify-between">
        <Link
          to="/games"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A655E] hover:text-[#1F2924]"
        >
          <ArrowLeft className="h-4 w-4" />
          На игровую карту
        </Link>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHint((h) => !h)}
            className="inline-flex items-center gap-1 rounded-xl border border-[#D5D2C8] bg-white px-3 py-1.5 text-xs font-semibold text-[#2D4F3E]"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            {showHint ? `Перевод: «${targetTranslation}»` : 'Подсказка (перевод)'}
          </button>

          {isFreeMode && (
            <button
              onClick={() => initGame(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#D5D2C8] bg-white px-3 py-1.5 text-xs font-semibold text-[#1F2924] hover:bg-[#EAE7DF]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Новое слово
            </button>
          )}
        </div>
      </div>

      <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 shadow-2xs text-center space-y-5">
        <div>
          <h1 className="text-2xl font-bold text-[#1F2924]">
            Башкирский Wordle {level ? `• ${level.title}` : '• Быстрая игра'}
          </h1>
          <p className="text-xs text-[#5A655E] mt-1">
            Угадайте башкирское слово из 5 букв. Попыток осталось:{' '}
            <strong>{MAX_ATTEMPTS - guesses.length}</strong>
          </p>
        </div>

        {message && (
          <div className="mx-auto max-w-xs rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900">
            {message}
          </div>
        )}

        {/* Сетка 6x5 */}
        <div className="mx-auto grid w-fit grid-rows-6 gap-2">
          {Array.from({ length: MAX_ATTEMPTS }).map((_, rowIdx) => {
            const isSubmitted = rowIdx < guesses.length;
            const isCurrent = rowIdx === guesses.length && gameStatus === 'playing';
            const wordToRender = isSubmitted
              ? guesses[rowIdx]
              : isCurrent
              ? currentGuess.padEnd(WORD_LENGTH, ' ')
              : '     ';
            const evaluation = isSubmitted
              ? evaluateGuess(guesses[rowIdx], targetWord)
              : null;

            return (
              <div key={rowIdx} className="grid grid-cols-5 gap-2">
                {wordToRender.split('').map((char, colIdx) => {
                  const st = evaluation ? evaluation[colIdx] : null;
                  let cellStyle = 'border-[#D5D2C8] bg-[#F7F6F2] text-[#1F2924]';
                  let badge = '';

                  if (st === 'correct') {
                    cellStyle = 'border-[#2D4F3E] bg-[#2D4F3E] text-white';
                    badge = '✓';
                  } else if (st === 'present') {
                    cellStyle = 'border-amber-500 bg-amber-500 text-white';
                    badge = '~';
                  } else if (st === 'absent') {
                    cellStyle = 'border-[#8C9690] bg-[#8C9690] text-white';
                    badge = '×';
                  } else if (char !== ' ') {
                    cellStyle = 'border-[#2D4F3E] bg-white text-[#1F2924]';
                  }

                  return (
                    <div
                      key={colIdx}
                      className={`relative flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-xl border-2 text-lg sm:text-xl font-bold uppercase transition ${cellStyle}`}
                    >
                      {char.trim()}
                      {badge && (
                        <span className="absolute right-1 top-0.5 text-[9px] font-normal opacity-85">
                          {badge}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Сообщение о результате */}
        {gameStatus !== 'playing' && (
          <div
            className={`rounded-2xl p-4 text-sm ${
              gameStatus === 'won'
                ? 'border border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border border-red-300 bg-red-50 text-red-900'
            }`}
          >
            {gameStatus === 'won' ? (
              <div className="space-y-2">
                <div className="flex items-center justify-center gap-1.5 font-bold text-base">
                  <Sparkles className="h-5 w-5 text-emerald-700" />
                  Еңеү! (Победа!) Вы угадали слово «{targetWord}» ({targetTranslation})
                </div>
                <p className="text-xs">
                  Начислено +{level?.xpReward || 20} XP к вашему прогрессу!
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                <p className="font-bold text-base">
                  Попытки закончились. Загаданное слово: «{targetWord}» ({targetTranslation})
                </p>
              </div>
            )}
            <div className="mt-3 flex justify-center gap-2">
              {isFreeMode ? (
                <button
                  onClick={() => initGame(true)}
                  className="rounded-xl bg-[#2D4F3E] px-4 py-2 text-xs font-semibold text-white"
                >
                  Следующее слово
                </button>
              ) : (
                gameStatus === 'lost' && (
                  <button
                    onClick={() => initGame(false)}
                    className="rounded-xl bg-[#2D4F3E] px-4 py-2 text-xs font-semibold text-white"
                  >
                    Попробовать ещё раз
                  </button>
                )
              )}
              <Link
                to="/games"
                className="rounded-xl border border-[#D5D2C8] bg-white px-4 py-2 text-xs font-semibold text-[#1F2924]"
              >
                К карте уровней
              </Link>
            </div>
          </div>
        )}

        {/* Экранная башкирская клавиатура */}
        <div className="space-y-1.5 pt-2">
          {BASHKIR_KEYBOARD_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="flex flex-wrap justify-center gap-1">
              {row.map((letter) => {
                const st = keyStates[letter];
                let btnColor =
                  'bg-[#F7F6F2] text-[#1F2924] border-[#D5D2C8] hover:border-[#2D4F3E]';
                if (st === 'correct')
                  btnColor = 'bg-[#2D4F3E] text-white border-[#2D4F3E]';
                else if (st === 'present')
                  btnColor = 'bg-amber-500 text-white border-amber-500';
                else if (st === 'absent')
                  btnColor = 'bg-[#D5D2C8] text-[#5A655E] border-[#D5D2C8] opacity-60';

                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => handleKeyPress(letter)}
                    className={`h-9 min-w-[28px] sm:min-w-[34px] rounded-lg border px-1.5 text-xs sm:text-sm font-bold transition ${btnColor}`}
                  >
                    {letter}
                  </button>
                );
              })}
            </div>
          ))}

          <div className="flex justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleKeyPress('BACKSPACE')}
              className="inline-flex items-center gap-1 rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-4 py-2 text-xs font-bold text-[#1F2924] hover:bg-[#EAE7DF]"
            >
              <Delete className="h-4 w-4" />
              Стереть
            </button>
            <button
              type="button"
              onClick={() => handleKeyPress('ENTER')}
              className="rounded-xl bg-[#2D4F3E] px-6 py-2 text-xs font-bold text-white hover:bg-[#223C2F]"
            >
              Проверить слово (Enter)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};