import React, { useEffect, useState, useMemo, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  Bookmark,
  CheckCircle2,
  Sparkles,
  User,
  ExternalLink,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { learningService } from '../services/learningService';
import { INITIAL_AUTHORS, INITIAL_BOOKS } from '../data/mockData';
import { Author, Word } from '../types';
import { EmptyState } from '../components/common/AsyncStateView';
import { AuthorModal } from '../components/common/AuthorModal';

function cleanWordToken(raw: string): string {
  return raw.replace(/[.,!?;:«»"()—-]/g, '').trim();
}

export const BookPage: React.FC = () => {
  const { bookId } = useParams<{ bookId: string }>();
  const navigate = useNavigate();

  const book = useMemo(
    () => INITIAL_BOOKS.find((b) => b.id === bookId) || null,
    [bookId]
  );

  const author = useMemo<Author | null>(
    () =>
      book
        ? INITIAL_AUTHORS.find((a) => a.id === book.authorId) || null
        : null,
    [book]
  );

  const [dictionary, setDictionary] = useState<Word[]>([]);
  const [profile, setProfile] = useState(() => learningService.getProfileSync());
  const [activeAuthor, setActiveAuthor] = useState<Author | null>(null);

  const [episodeIndex, setEpisodeIndex] = useState(0);
  const [showTranslation, setShowTranslation] = useState(false);
  const [selectedWord, setSelectedWord] = useState<{
    token: string;
    translation: string;
    matchedWord?: Word;
  } | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const startTimeRef = useRef<number>(Date.now());

  useEffect(() => {
    learningService.fetchDictionary().then(setDictionary).catch(() => {});
    const sync = () => setProfile(learningService.getProfileSync());
    window.addEventListener('bashkir-progress-updated', sync);
    return () => window.removeEventListener('bashkir-progress-updated', sync);
  }, []);

  useEffect(() => {
    setEpisodeIndex(0);
    setShowTranslation(false);
    setSelectedWord(null);
    setAnswers({});
    setQuizSubmitted(false);
    startTimeRef.current = Date.now();
  }, [bookId]);

  if (!book) {
    return (
      <EmptyState
        title="Произведение не найдено"
        description="Возможно, вы перешли по неверной ссылке."
        actionLabel="Вернуться к списку книг"
        onAction={() => navigate('/stories?tab=books')}
      />
    );
  }

  const episode = book.episodes[episodeIndex] || book.episodes[0];
  const completedEpisodes = profile.completedBookEpisodeIds || [];
  const isEpisodeDone = completedEpisodes.includes(episode.id);

  const handleSelectEpisode = (idx: number) => {
    setEpisodeIndex(idx);
    setShowTranslation(false);
    setSelectedWord(null);
    setAnswers({});
    setQuizSubmitted(false);
    startTimeRef.current = Date.now();
  };

  const handleWordClick = (rawToken: string) => {
    const clean = cleanWordToken(rawToken);
    if (!clean) return;

    const lower = clean.toLowerCase();
    const translation =
      episode.vocabularyMap[rawToken] ||
      episode.vocabularyMap[clean] ||
      dictionary.find((w) => w.bashkir.toLowerCase() === lower)?.russian;

    const matchedWord = dictionary.find(
      (w) =>
        w.bashkir.toLowerCase() === lower ||
        (w.bashkir.length >= 4 && lower.startsWith(w.bashkir.toLowerCase().slice(0, 4)))
    );

    setSelectedWord({
      token: clean,
      translation: translation || 'Слово в контексте предложения (см. перевод ниже)',
      matchedWord,
    });
  };

  const handleSubmitQuiz = () => {
    if (quizSubmitted) return;
    setQuizSubmitted(true);

    const correctCount = episode.questions.filter(
      (q) => answers[q.id] === q.correctAnswerIndex
    ).length;
    const isSuccess = correctCount >= Math.ceil(episode.questions.length / 2);

    learningService.recordAttempt({
      itemId: `story-${episode.id}`,
      exerciseType: 'story-quiz',
      userAnswer: `${correctCount}/${episode.questions.length}`,
      isCorrect: isSuccess,
      responseTimeMs: Date.now() - startTimeRef.current,
    });

    if (isSuccess) {
      const updated = learningService.completeBookEpisode(episode.id, episode.xpReward);
      setProfile({ ...updated });
    }
  };

  const correctTotal = episode.questions.filter(
    (q) => answers[q.id] === q.correctAnswerIndex
  ).length;
  const passed = quizSubmitted && correctTotal >= Math.ceil(episode.questions.length / 2);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/stories?tab=books"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A655E] hover:text-[#1F2924]"
        >
          <ArrowLeft className="h-4 w-4" />
          Ко всем книгам
        </Link>

        <a
          href={book.externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#D5D2C8] bg-white px-3.5 py-2 text-xs font-semibold text-[#2D4F3E] hover:border-[#2D4F3E]"
        >
          <BookOpen className="h-3.5 w-3.5" />
          Полная версия в НЭБ РБ
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>

      {/* Шапка книги */}
      <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 sm:p-8 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-[#E6EFEA] px-2.5 py-1 text-xs font-bold text-[#2D4F3E]">
            Этап {book.stage}
          </span>
          <span className="rounded-lg border border-[#E2E0D8] px-2.5 py-1 text-xs font-medium text-[#5A655E]">
            {book.genre}
          </span>
          {book.isAdapted && (
            <span className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-medium text-amber-800">
              Учебная адаптация по сценам
            </span>
          )}
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1F2924]">
            {book.titleBashkir}{' '}
            <span className="text-lg font-medium text-[#5A655E]">
              ({book.titleRussian})
            </span>
          </h1>
          <p className="mt-2 text-sm text-[#5A655E]">{book.description}</p>
        </div>

        {author && (
          <button
            type="button"
            onClick={() => setActiveAuthor(author)}
            className="inline-flex items-center gap-2 rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-3.5 py-2 text-xs font-semibold text-[#1F2924] transition hover:border-[#2D4F3E] hover:bg-white"
          >
            <User className="h-4 w-4 text-[#2D4F3E]" />
            <span>
              Писатель: <strong>{author.nameBashkir}</strong> ({author.nameRussian})
            </span>
            <span className="text-[#2D4F3E] underline ml-1">О биографии →</span>
          </button>
        )}

        {/* Переключатель эпизодов */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2E0D8]">
          {book.episodes.map((ep, idx) => {
            const done = completedEpisodes.includes(ep.id);
            const isActive = idx === episodeIndex;
            return (
              <button
                key={ep.id}
                type="button"
                onClick={() => handleSelectEpisode(idx)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[#2D4F3E] text-white'
                    : done
                    ? 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border border-[#E2E0D8] bg-[#F7F6F2] text-[#4A554E] hover:border-[#2D4F3E]'
                }`}
              >
                {done && <CheckCircle2 className="h-3.5 w-3.5" />}
                Эпизод {ep.number}
              </button>
            );
          })}
        </div>
      </div>

      {/* Текущий эпизод */}
      <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 sm:p-8 shadow-2xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-[#5A655E]">
              Эпизод {episode.number} из {book.episodes.length}
              {isEpisodeDone ? ' • Прочитано' : ` • +${episode.xpReward} XP`}
            </span>
            <h2 className="text-xl font-bold text-[#1F2924] mt-0.5">{episode.title}</h2>
          </div>

          <button
            type="button"
            onClick={() => setShowTranslation((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-3.5 py-2 text-xs font-semibold text-[#2D4F3E] hover:border-[#2D4F3E]"
          >
            <Eye className="h-3.5 w-3.5" />
            {showTranslation ? 'Скрыть перевод' : 'Показать перевод'}
          </button>
        </div>

        {/* Контекст сцены */}
        <div className="rounded-2xl border-l-4 border-[#2D4F3E] bg-[#E6EFEA]/50 px-4 py-3 text-sm text-[#2D4F3E]">
          <span className="block text-[11px] font-bold uppercase tracking-wider mb-0.5">
            Контекст сцены
          </span>
          {episode.contextRu}
        </div>

        <p className="text-xs text-[#5A655E]">
          Нажмите на любое слово в тексте, чтобы увидеть перевод или добавить его в повторение:
        </p>

        {/* Интерактивный текст */}
        <div className="rounded-2xl bg-[#F7F6F2] p-5 leading-relaxed text-lg text-[#1F2924]">
          {episode.bashkirText.split(' ').map((token, idx) => (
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

        {/* Карточка выбранного слова */}
        {selectedWord && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#2D4F3E]/30 bg-[#E6EFEA]/60 p-4">
            <div>
              <span className="text-xs font-semibold uppercase text-[#2D4F3E]">
                Перевод слова
              </span>
              <div className="text-base font-bold text-[#1F2924]">
                «{selectedWord.token}» — {selectedWord.translation}
              </div>
            </div>

            {selectedWord.matchedWord && (
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const updated = learningService.markWordAsLearned(
                      selectedWord.matchedWord!.id
                    );
                    setProfile({ ...updated });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D4F3E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#223C2F]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {profile.learnedWordIds.includes(selectedWord.matchedWord.id)
                    ? 'В повторении'
                    : 'В повторение (SM-2)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const updated = learningService.toggleFavoriteWord(
                      selectedWord.matchedWord!.id
                    );
                    setProfile({ ...updated });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#2D4F3E] shadow-2xs"
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${
                      profile.favoriteWordIds.includes(selectedWord.matchedWord.id)
                        ? 'fill-amber-500 text-amber-500'
                        : ''
                    }`}
                  />
                  {profile.favoriteWordIds.includes(selectedWord.matchedWord.id)
                    ? 'В избранном'
                    : 'В избранное'}
                </button>
              </div>
            )}
          </div>
        )}

        {showTranslation && (
          <div className="rounded-2xl border border-[#E2E0D8] bg-white p-4 text-sm text-[#4A554E]">
            <span className="block font-bold text-[#1F2924] mb-1">Перевод эпизода:</span>
            {episode.russianTranslation}
          </div>
        )}
      </div>

      {/* Лёгкий мини-тест по эпизоду */}
      <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 sm:p-8 shadow-2xs space-y-5">
        <h3 className="text-base font-bold text-[#1F2924]">
          Мини-проверка эпизода ({episode.questions.length}{' '}
          {episode.questions.length === 1 ? 'вопрос' : 'вопроса'})
        </h3>

        <div className="space-y-4">
          {episode.questions.map((q, qIdx) => (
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
            disabled={Object.keys(answers).length < episode.questions.length}
            className="w-full rounded-xl bg-[#2D4F3E] py-3 text-sm font-semibold text-white transition hover:bg-[#223C2F] disabled:opacity-45"
          >
            Проверить ответ
          </button>
        ) : (
          <div
            className={`rounded-2xl border p-5 text-center space-y-3 ${
              passed
                ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
                : 'border-amber-300 bg-amber-50 text-amber-950'
            }`}
          >
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-white/80 text-[#2D4F3E]">
              {passed ? <Sparkles className="h-5 w-5" /> : <RotateCcw className="h-5 w-5" />}
            </div>
            <h4 className="text-base font-bold">
              {passed
                ? `Афарин! Эпизод засчитан (+${episode.xpReward} XP)`
                : 'Попробуйте ещё раз, заглянув в перевод текста'}
            </h4>
            <div className="flex justify-center gap-2.5">
              {!passed && (
                <button
                  type="button"
                  onClick={() => {
                    setAnswers({});
                    setQuizSubmitted(false);
                    startTimeRef.current = Date.now();
                  }}
                  className="rounded-xl bg-[#2D4F3E] px-4 py-2 text-xs font-semibold text-white"
                >
                  Пройти снова
                </button>
              )}
              {episodeIndex + 1 < book.episodes.length && (
                <button
                  type="button"
                  onClick={() => handleSelectEpisode(episodeIndex + 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D4F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#223C2F]"
                >
                  Следующий эпизод
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <AuthorModal author={activeAuthor} onClose={() => setActiveAuthor(null)} />
    </div>
  );
};