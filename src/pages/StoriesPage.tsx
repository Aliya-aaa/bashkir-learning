import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { FileText, CheckCircle2, ArrowRight, Sparkles } from 'lucide-react';
import { learningService } from '../services/learningService';
import { Story } from '../types';
import { LoadingState, ErrorState } from '../components/common/AsyncStateView';

export const StoriesPage: React.FC = () => {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const profile = learningService.getProfileSync();

  const loadStories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await learningService.fetchStories();
      setStories(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка загрузки историй');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

  if (loading) return <LoadingState lines={2} />;
  if (error) return <ErrorState message={error} onRetry={loadStories} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#1F2924]">
          Мини-истории на башкирском языке
        </h1>
        <p className="text-sm text-[#5A655E]">
          Читайте короткие адаптированные тексты, нажимайте на незнакомые слова для просмотра перевода и отвечайте на вопросы по содержанию
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {stories.map((story) => {
          const isCompleted = profile.completedStoryIds.includes(story.id);
          return (
            <div
              key={story.id}
              className="flex flex-col justify-between rounded-2xl border border-[#E2E0D8] bg-white p-6 shadow-2xs transition hover:border-[#2D4F3E]"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-[#E6EFEA] px-2.5 py-1 text-xs font-semibold text-[#2D4F3E]">
                      {story.topicLabel}
                    </span>
                    <span className="rounded-lg border border-[#E2E0D8] px-2 py-0.5 text-xs font-medium text-[#5A655E]">
                      Уровень {story.difficulty}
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
                  Вопросов по тексту: {story.questions.length}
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
    </div>
  );
};
