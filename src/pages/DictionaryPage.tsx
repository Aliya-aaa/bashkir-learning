import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Search, Bookmark, RotateCcw, ArrowRight } from 'lucide-react';
import { learningService } from '../services/learningService';
import { Word } from '../types';
import { matchesBashkirSearch } from '../utils/spacedRepetition';
import { BashkirLettersBar } from '../components/common/BashkirLettersBar';
import { LoadingState, ErrorState, EmptyState } from '../components/common/AsyncStateView';

export const DictionaryPage: React.FC = () => {
  const [words, setWords] = useState<Word[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'favorites' | 'review'>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');

  const [profile, setProfile] = useState(() => learningService.getProfileSync());
  const reviews = learningService.getReviewsSync();
  const recommendedIds = new Set(
    learningService.getRecommendedWordsForReviewSync(20).map((r) => r.word.id)
  );

  const loadDictionary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await learningService.fetchDictionary();
      setWords(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки словаря');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDictionary();
  }, [loadDictionary]);

  if (loading) return <LoadingState lines={4} />;
  if (error) return <ErrorState message={error} onRetry={loadDictionary} />;

  const handleToggleFav = (wordId: string) => {
    const updated = learningService.toggleFavoriteWord(wordId);
    setProfile({ ...updated });
  };

  const filteredWords = words.filter((word) => {
    if (activeTab === 'favorites' && !profile.favoriteWordIds.includes(word.id)) {
      return false;
    }
    if (activeTab === 'review' && !recommendedIds.has(word.id)) {
      return false;
    }
    if (selectedTopic !== 'all' && word.topic !== selectedTopic) {
      return false;
    }
    return matchesBashkirSearch(word, searchQuery);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2924]">
          Башкирско-русский словарь
        </h1>
        <p className="text-sm text-[#5A655E]">
          Ищите слова с учётом специфических букв башкирского алфавита, сохраняйте в избранное и отслеживайте статус интервального повторения
        </p>
      </div>

      {/* Вкладки: Все / Избранное / Для повторения */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTab('all')}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'all'
              ? 'bg-[#2D4F3E] text-white'
              : 'bg-white text-[#5A655E] border border-[#E2E0D8]'
          }`}
        >
          Все слова ({words.length})
        </button>
        <button
          onClick={() => setActiveTab('favorites')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === 'favorites'
              ? 'bg-[#2D4F3E] text-white'
              : 'bg-white text-[#5A655E] border border-[#E2E0D8]'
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
              : 'bg-white text-[#5A655E] border border-[#E2E0D8]'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Для повторения ({recommendedIds.size})
        </button>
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
    </div>
  );
};
