import React, { useState } from 'react';
import { Award, Trash2, UserCheck } from 'lucide-react';
import { learningService } from '../services/learningService';
import { INITIAL_ACHIEVEMENTS } from '../data/mockData';

export const ProfilePage: React.FC = () => {
  const [profile, setProfile] = useState(() => learningService.getProfileSync());
  const [nameInput, setNameInput] = useState(profile.name);
  const [savedMsg, setSavedMsg] = useState(false);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    const updated = learningService.saveProfileSync({
      ...profile,
      name: nameInput.trim(),
    });
    setProfile({ ...updated });
    setSavedMsg(true);
    window.dispatchEvent(new Event('bashkir-progress-updated'));
    setTimeout(() => setSavedMsg(false), 2000);
  };

  const handleReset = () => {
    if (
      window.confirm(
        'Вы уверены, что хотите сбросить весь учебный прогресс? Это позволит протестировать приветственный экран (Empty State) с нуля.'
      )
    ) {
      const fresh = learningService.resetAllProgress();
      setProfile({ ...fresh });
      setNameInput(fresh.name);
      window.dispatchEvent(new Event('bashkir-progress-updated'));
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold text-[#1F2924]">Профиль и достижения</h1>

      {/* Настройки имени */}
      <form
        onSubmit={handleSaveName}
        className="rounded-3xl border border-[#E2E0D8] bg-white p-6 space-y-4"
      >
        <h2 className="text-base font-bold text-[#1F2924]">Личные данные</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            className="flex-1 rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-4 py-2.5 text-sm text-[#1F2924] focus:border-[#2D4F3E] focus:bg-white focus:outline-none"
            placeholder="Ваше имя"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2D4F3E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#223C2F]"
          >
            <UserCheck className="h-4 w-4" />
            Сохранить
          </button>
        </div>
        {savedMsg && (
          <p className="text-xs font-semibold text-emerald-700">
            Имя профиля успешно обновлено!
          </p>
        )}
      </form>

      {/* Полный список достижений */}
      <div className="rounded-3xl border border-[#E2E0D8] bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-[#2D4F3E]" />
          <h2 className="text-base font-bold text-[#1F2924]">
            Система достижений ({profile.unlockedAchievementIds.length} из{' '}
            {INITIAL_ACHIEVEMENTS.length})
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {INITIAL_ACHIEVEMENTS.map((ach) => {
            const unlocked = profile.unlockedAchievementIds.includes(ach.id);
            return (
              <div
                key={ach.id}
                className={`rounded-2xl border p-4 ${
                  unlocked
                    ? 'border-[#2D4F3E] bg-[#E6EFEA]/50'
                    : 'border-[#E2E0D8] bg-[#F7F6F2]/50 opacity-70'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-bold text-[#1F2924]">
                    {unlocked ? '🏆 ' : '🔒 '}
                    {ach.title}
                  </span>
                  <span className="text-[11px] font-semibold text-[#2D4F3E]">
                    {unlocked ? 'Получено' : 'В процессе'}
                  </span>
                </div>
                <p className="text-xs text-[#5A655E]">{ach.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Управление хранилищем */}
      <div className="rounded-3xl border border-red-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-red-900">
            Сброс локального прогресса (localStorage)
          </h3>
          <p className="text-xs text-[#5A655E]">
            Используйте эту кнопку, чтобы очистить историю и продемонстрировать преподавателю начальный экран (Empty State).
          </p>
        </div>
        <button
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 shrink-0 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800 hover:bg-red-100"
        >
          <Trash2 className="h-4 w-4" />
          Сбросить прогресс
        </button>
      </div>
    </div>
  );
};
