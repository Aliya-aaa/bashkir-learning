import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  FileText,
  BookOpen,
  Feather,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  User,
  Eye,
  Bookmark,
  RotateCcw,
} from 'lucide-react';
import { learningService } from '../services/learningService';
import { INITIAL_AUTHORS, INITIAL_BOOKS, INITIAL_POEMS } from '../data/mockData';
import { Author, Story, Word } from '../types';
import { LoadingState, ErrorState } from '../components/common/AsyncStateView';
import { AuthorModal } from '../components/common/AuthorModal';

type ReadingTab = 'stories' | 'books' | 'poems';

function cleanToken(raw: string): string {
  return raw.replace(/[.,!?;:«»"()—-]/g, '').trim();
}

export const StoriesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab: ReadingTab =
    tabParam === 'books' || tabParam === 'poems' ? tabParam : 'stories';

  const [stories, setStories] = useState<Story[]>([]);
  const [dictionary, setDictionary] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState(() => learningService.getProfileSync());
  const [activeAuthor, setActiveAuthor] = useState<Author | null>(null);

  // Состояния для вкладки «Стихи»
  const [visiblePoemTranslations, setVisiblePoemTranslations] = useState<Record<string, boolean>>({});
  const [selectedPoemWord, setSelectedPoemWord] = useState<{
    poemId: string;
    token: string;
    translation: string;
    matchedWord?: Word;
  } | null>(null);

  const loadReadingData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [storiesData, dictData, freshProfile] = await Promise.all([
        learningService.fetchStories(),
        learningService.fetchDictionary(),
        learningService.fetchProfile(),
      ]);
      setStories(storiesData);
      setDictionary(dictData);
      setProfile(freshProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки материалов для чтения');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReadingData();
  }, [loadReadingData]);

  useEffect(() => {
    const sync = () => setProfile(learningService.getProfileSync());
    window.addEventListener('bashkir-progress-updated', sync);
    return () => window.removeEventListener('bashkir-progress-updated', sync);
  }, []);

  const authorMap = useMemo(() => {
    const map = new Map<string, Author>();
    INITIAL_AUTHORS.forEach((a) => map.set(a.id, a));
    return map;
  }, []);

  const sortedStories = useMemo(
    () => [...stories].sort((a, b) => (a.stage ?? 1) - (b.stage ?? 1)),
    [stories]
  );

  const sortedBooks = useMemo(
    () => [...INITIAL_BOOKS].sort((a, b) => a.stage - b.stage),
    []
  );

  const sortedPoems = useMemo(
    () => [...INITIAL_POEMS].sort((a, b) => a.stage - b.stage),
    []
  );

  if (loading) return <LoadingState lines={3} />;
  if (error) return <ErrorState message={error} onRetry={loadReadingData} />;

  const completedEpisodes = profile.completedBookEpisodeIds || [];

  const handleTabChange = (tab: ReadingTab) => {
    if (tab === 'stories') {
      setSearchParams({});
    } else {
      setSearchParams({ tab });
    }
  };

  const handlePoemWordClick = (
    poemId: string,
    vocabularyMap: Record<string, string>,
    rawToken: string
  ) => {
    const clean = cleanToken(rawToken);
    if (!clean) return;
    const lower = clean.toLowerCase();

    const translation =
      vocabularyMap[rawToken] ||
      vocabularyMap[clean] ||
      dictionary.find((w) => w.bashkir.toLowerCase() === lower)?.russian;

    const matchedWord = dictionary.find(
      (w) =>
        w.bashkir.toLowerCase() === lower ||
        (w.bashkir.length >= 4 && lower.startsWith(w.bashkir.toLowerCase().slice(0, 4)))
    );

    setSelectedPoemWord({
      poemId,
      token: clean,
      translation: translation || 'Слово в поэтическом контексте (см. перевод строк)',
      matchedWord,
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2924]">
          Истории, книги и стихи
        </h1>
        <p className="text-sm text-[#5A655E]">
          Читайте тексты по нарастающей сложности: от коротких сценок до классических произведений по эпизодам и стихов
        </p>
      </div>

      {/* Вкладки раздела */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleTabChange('stories')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === 'stories'
              ? 'bg-[#2D4F3E] text-white shadow-xs'
              : 'border border-[#E2E0D8] bg-white text-[#5A655E] hover:border-[#2D4F3E]'
          }`}
        >
          <FileText className="h-4 w-4" />
          Короткие истории ({sortedStories.length})
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('books')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === 'books'
              ? 'bg-[#2D4F3E] text-white shadow-xs'
              : 'border border-[#E2E0D8] bg-white text-[#5A655E] hover:border-[#2D4F3E]'
          }`}
        >
          <BookOpen className="h-4 w-4" />
          Книги по эпизодам ({sortedBooks.length})
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('poems')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
            activeTab === 'poems'
              ? 'bg-[#2D4F3E] text-white shadow-xs'
              : 'border border-[#E2E0D8] bg-white text-[#5A655E] hover:border-[#2D4F3E]'
          }`}
        >
          <Feather className="h-4 w-4" />
          Стихи ({sortedPoems.length})
        </button>
      </div>

      {/* ВКЛАДКА 1: КОРОТКИЕ ИСТОРИИ */}
      {activeTab === 'stories' && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {sortedStories.map((story) => {
            const isCompleted = profile.completedStoryIds.includes(story.id);
            return (
              <div
                key={story.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E0D8] bg-white p-6 shadow-2xs transition hover:border-[#2D4F3E]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-[#E6EFEA] px-2.5 py-1 text-xs font-bold text-[#2D4F3E]">
                        Этап {story.stage ?? 1}
                      </span>
                      <span className="rounded-lg border border-[#E2E0D8] px-2.5 py-0.5 text-xs font-medium text-[#5A655E]">
                        {story.topicLabel}
                      </span>
                    </div>
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Прочитано
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#2D4F3E]">
                        <Sparkles className="h-3.5 w-3.5" />+{story.xpReward} XP
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-[#1F2924] mb-2">
                    {story.title}
                  </h2>
                  <p className="line-clamp-3 text-sm text-[#4A554E] italic mb-4">
                    «{story.bashkirText}»
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#E2E0D8]">
                  <span className="text-xs text-[#5A655E]">
                    Мини-тест: {story.questions.length} вопроса
                  </span>
                  <Link
                    to={`/stories/${story.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D4F3E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#223C2F]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Читать историю
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ВКЛАДКА 2: БОЛЬШИЕ ПРОИЗВЕДЕНИЯ ПО ЭПИЗОДАМ */}
      {activeTab === 'books' && (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {sortedBooks.map((book) => {
            const author = authorMap.get(book.authorId) || null;
            const doneCount = book.episodes.filter((ep) =>
              completedEpisodes.includes(ep.id)
            ).length;
            const pct =
              book.episodes.length > 0
                ? Math.round((doneCount / book.episodes.length) * 100)
                : 0;

            return (
              <div
                key={book.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E0D8] bg-white p-6 shadow-2xs transition hover:border-[#2D4F3E]"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-[#E6EFEA] px-2.5 py-1 text-xs font-bold text-[#2D4F3E]">
                        Этап {book.stage}
                      </span>
                      <span className="rounded-lg border border-[#E2E0D8] px-2.5 py-0.5 text-xs font-medium text-[#5A655E]">
                        {book.genre}
                      </span>
                    </div>
                    {doneCount === book.episodes.length && book.episodes.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Все эпизоды
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-[#1F2924]">
                      {book.titleBashkir}
                    </h2>
                    <span className="text-xs font-medium text-[#5A655E]">
                      «{book.titleRussian}»
                    </span>
                  </div>

                  {author && (
                    <button
                      type="button"
                      onClick={() => setActiveAuthor(author)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E0D8] bg-[#F7F6F2] px-2.5 py-1.5 text-xs font-semibold text-[#2D4F3E] transition hover:border-[#2D4F3E] hover:bg-white"
                    >
                      <User className="h-3.5 w-3.5" />
                      {author.nameBashkir} ({author.nameRussian})
                    </button>
                  )}

                  <p className="text-sm text-[#4A554E]">{book.description}</p>
                </div>

                <div className="mt-5 space-y-3 pt-3 border-t border-[#E2E0D8]">
                  <div>
                    <div className="flex justify-between text-xs text-[#5A655E] mb-1">
                      <span>
                        Пройдено эпизодов: {doneCount} из {book.episodes.length}
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-[#EFECE6]">
                      <div
                        className="h-1.5 rounded-full bg-[#2D4F3E] transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <Link
                    to={`/stories/books/${book.id}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2D4F3E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#223C2F]"
                  >
                    <BookOpen className="h-4 w-4" />
                    {doneCount > 0 ? 'Продолжить чтение' : 'Читать по эпизодам'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ВКЛАДКА 3: СТИХИ */}
      {activeTab === 'poems' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {sortedPoems.map((poem) => {
            const author = authorMap.get(poem.authorId) || null;
            const showRu = Boolean(visiblePoemTranslations[poem.id]);

            return (
              <div
                key={poem.id}
                className="rounded-3xl border border-[#E2E0D8] bg-white p-6 shadow-2xs space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span className="inline-block rounded-lg bg-[#E6EFEA] px-2.5 py-0.5 text-xs font-bold text-[#2D4F3E] mb-1.5">
                      Этап {poem.stage}
                    </span>
                    <h2 className="text-lg font-bold text-[#1F2924]">
                      {poem.titleBashkir}
                    </h2>
                    <span className="text-xs text-[#5A655E]">
                      {poem.titleRussian}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setVisiblePoemTranslations((prev) => ({
                        ...prev,
                        [poem.id]: !prev[poem.id],
                      }))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-3 py-1.5 text-xs font-semibold text-[#2D4F3E] hover:border-[#2D4F3E]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    {showRu ? 'Скрыть перевод' : 'Перевод'}
                  </button>
                </div>

                {author && (
                  <button
                    type="button"
                    onClick={() => setActiveAuthor(author)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E0D8] bg-[#F7F6F2] px-2.5 py-1 text-xs font-semibold text-[#2D4F3E] hover:border-[#2D4F3E]"
                  >
                    <User className="h-3.5 w-3.5" />
                    {author.nameBashkir} ({author.nameRussian})
                  </button>
                )}

                <div className="rounded-2xl bg-[#F7F6F2] p-5 space-y-2.5">
                  {poem.lines.map((line, lineIdx) => (
                    <div key={lineIdx}>
                      <div className="text-base font-medium text-[#1F2924] leading-relaxed">
                        {line.ba.split(' ').map((token, tIdx) => (
                          <React.Fragment key={tIdx}>
                            <button
                              type="button"
                              onClick={() =>
                                handlePoemWordClick(poem.id, poem.vocabularyMap, token)
                              }
                              className="rounded px-0.5 transition hover:bg-[#2D4F3E] hover:text-white"
                            >
                              {token}
                            </button>{' '}
                          </React.Fragment>
                        ))}
                      </div>
                      {showRu && (
                        <div className="text-xs text-[#5A655E] italic mt-0.5">
                          {line.ru}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {selectedPoemWord && selectedPoemWord.poemId === poem.id && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-2xl border border-[#2D4F3E]/30 bg-[#E6EFEA]/60 p-3.5 text-xs">
                    <div>
                      <span className="font-bold text-[#1F2924]">
                        «{selectedPoemWord.token}»
                      </span>{' '}
                      — {selectedPoemWord.translation}
                    </div>
                    {selectedPoemWord.matchedWord && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const updated = learningService.markWordAsLearned(
                              selectedPoemWord.matchedWord!.id
                            );
                            setProfile({ ...updated });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#2D4F3E] px-2.5 py-1.5 font-semibold text-white"
                        >
                          <RotateCcw className="h-3 w-3" />
                          В повторение
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const updated = learningService.toggleFavoriteWord(
                              selectedPoemWord.matchedWord!.id
                            );
                            setProfile({ ...updated });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 font-semibold text-[#2D4F3E]"
                        >
                          <Bookmark
                            className={`h-3 w-3 ${
                              profile.favoriteWordIds.includes(
                                selectedPoemWord.matchedWord.id
                              )
                                ? 'fill-amber-500 text-amber-500'
                                : ''
                            }`}
                          />
                          Избранное
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <AuthorModal author={activeAuthor} onClose={() => setActiveAuthor(null)} />
    </div>
  );
};