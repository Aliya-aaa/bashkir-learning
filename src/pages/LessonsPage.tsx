import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, BookOpen, CheckCircle2, ArrowRight, Filter } from 'lucide-react';
import { learningService } from '../services/learningService';
import { COURSE_STAGES } from '../data/mockData';
import { Lesson, UserProfile } from '../types';
import { LoadingState, ErrorState, EmptyState } from '../components/common/AsyncStateView';

export const LessonsPage: React.FC = () => {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [profile, setProfile] = useState<UserProfile>(() => learningService.getProfileSync());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedStage, setSelectedStage] = useState<number | 'all'>('all');

  const loadLessons = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [lessonsData, freshProfile] = await Promise.all([
        learningService.fetchLessons(),
        learningService.fetchProfile(),
      ]);
      setLessons(lessonsData);
      setProfile(freshProfile);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки уроков');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLessons();
  }, [loadLessons]);

  useEffect(() => {
    const syncProfile = () => setProfile(learningService.getProfileSync());
    window.addEventListener('bashkir-progress-updated', syncProfile);
    return () => window.removeEventListener('bashkir-progress-updated', syncProfile);
  }, []);

  const sortedLessons = useMemo(
    () => [...lessons].sort((a, b) => (a.stage ?? 1) - (b.stage ?? 1)),
    [lessons]
  );

  if (loading) return <LoadingState lines={4} />;
  if (error) return <ErrorState message={error} onRetry={loadLessons} />;

  const topics = Array.from(new Set(sortedLessons.map((l) => l.topicLabel)));

  const filteredLessons = sortedLessons.filter((lesson) => {
    const matchesSearch =
      lesson.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lesson.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lesson.topicLabel.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesTopic = selectedTopic === 'all' || lesson.topicLabel === selectedTopic;
    const matchesStage =
      selectedStage === 'all' || (lesson.stage ?? 1) === selectedStage;

    return matchesSearch && matchesTopic && matchesStage;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2924]">Каталог уроков</h1>
        <p className="text-sm text-[#5A655E]">
          Проходите этапы последовательно — от первых приветствий к свободному построению фраз
        </p>
      </div>

      {/* Панель поиска и фильтрации */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E2E0D8] bg-white p-4 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5A655E]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Поиск урока по названию или теме..."
            className="w-full rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] py-2 pl-10 pr-4 text-sm text-[#1F2924] focus:border-[#2D4F3E] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 md:col-span-3">
          <Filter className="h-4 w-4 shrink-0 text-[#5A655E]" />
          <select
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            aria-label="Фильтр по теме"
            className="w-full rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-3 py-2 text-sm text-[#1F2924] focus:border-[#2D4F3E] focus:outline-none"
          >
            <option value="all">Все темы</option>
            {topics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-4">
          <select
            value={selectedStage === 'all' ? 'all' : String(selectedStage)}
            onChange={(e) =>
              setSelectedStage(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            aria-label="Фильтр по этапу курса"
            className="w-full rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-3 py-2 text-sm text-[#1F2924] focus:border-[#2D4F3E] focus:outline-none"
          >
            <option value="all">Все этапы курса ({COURSE_STAGES.length})</option>
            {COURSE_STAGES.map((st) => (
              <option key={st.id} value={st.id}>
                {st.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Список карточек уроков */}
      {filteredLessons.length === 0 ? (
        <EmptyState
          title="Уроки не найдены"
          description="Попробуйте изменить параметры поиска или сбросить выбранные фильтры."
          actionLabel="Сбросить фильтры"
          onAction={() => {
            setSearchQuery('');
            setSelectedTopic('all');
            setSelectedStage('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {filteredLessons.map((lesson) => {
            const isCompleted = profile.completedLessonIds.includes(lesson.id);
            const learnedInLesson = lesson.wordIds.filter((id) =>
              profile.learnedWordIds.includes(id)
            ).length;
            const progressPercent =
              lesson.wordIds.length > 0
                ? Math.round((learnedInLesson / lesson.wordIds.length) * 100)
                : isCompleted
                ? 100
                : 0;

            return (
              <div
                key={lesson.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E2E0D8] bg-white p-6 shadow-2xs transition hover:border-[#2D4F3E]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded-lg bg-[#E6EFEA] px-2.5 py-1 text-xs font-bold text-[#2D4F3E]">
                        Этап {lesson.stage ?? 1}
                      </span>
                      <span className="rounded-lg border border-[#E2E0D8] px-2.5 py-0.5 text-xs font-medium text-[#5A655E]">
                        {lesson.topicLabel}
                      </span>
                    </div>
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        Пройден
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-[#5A655E]">
                        +{lesson.xpReward} XP
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-bold text-[#1F2924] mb-1.5">
                    {lesson.title}
                  </h2>
                  <p className="text-sm text-[#5A655E] mb-4">{lesson.description}</p>
                </div>

                <div>
                  <div className="mb-4">
                    <div className="flex justify-between text-xs text-[#5A655E] mb-1">
                      <span>
                        Слов: {learnedInLesson} из {lesson.wordIds.length} • Заданий:{' '}
                        {lesson.exercises.length}
                      </span>
                      <span>{progressPercent}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#EFECE6]">
                      <div
                        className="h-2 rounded-full bg-[#2D4F3E] transition-all"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <Link
                    to={`/lessons/${lesson.id}`}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2D4F3E] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#223C2F]"
                  >
                    <BookOpen className="h-4 w-4" />
                    {isCompleted ? 'Повторить урок' : 'Начать урок'}
                    <ArrowRight className="h-4 w-4" />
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