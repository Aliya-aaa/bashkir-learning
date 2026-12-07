import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  Home,
  BookOpen,
  Gamepad2,
  FileText,
  BookA,
  Trophy,
  User,
  Flame,
  Sparkles,
  LogIn,
  UserCheck,
} from 'lucide-react';
import { learningService } from '../../services/learningService';
import { UserProfile } from '../../types';

const NAV_ITEMS = [
  { to: '/', label: 'Главная', icon: Home },
  { to: '/lessons', label: 'Уроки', icon: BookOpen },
  { to: '/games', label: 'Игры', icon: Gamepad2 },
  { to: '/stories', label: 'Истории', icon: FileText },
  { to: '/dictionary', label: 'Словарь', icon: BookA },
  { to: '/leaderboard', label: 'Рейтинг', icon: Trophy },
];

const MOBILE_NAV_ITEMS = [
  ...NAV_ITEMS,
  { to: '/profile', label: 'Профиль', icon: User },
];

export const AppLayout: React.FC = () => {
  const location = useLocation();
  const [profile, setProfile] = useState<UserProfile>(() =>
    learningService.getProfileSync()
  );
  const [isAuth, setIsAuth] = useState<boolean>(() =>
    learningService.isAuthenticated()
  );

  useEffect(() => {
    const syncState = () => {
      setProfile(learningService.getProfileSync());
      setIsAuth(learningService.isAuthenticated());
    };
    syncState();
    window.addEventListener('bashkir-progress-updated', syncState);
    return () => window.removeEventListener('bashkir-progress-updated', syncState);
  }, [location.pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#1F2924]">
      {/* Верхняя шапка */}
      <header className="sticky top-0 z-30 border-b border-[#E2E0D8] bg-[#F7F6F2]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 py-3">
          {/* Логотип платформы */}
          <NavLink to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2D4F3E] text-white font-bold text-lg shadow-sm">
              БТ
            </div>
            <div className="hidden sm:block">
              <span className="block text-base font-bold leading-tight text-[#1F2924]">
                Башҡорт Теле
              </span>
              <span className="block text-xs text-[#5A655E]">
                Интерактивная платформа
              </span>
            </div>
          </NavLink>

          {/* Десктопная навигация */}
          <nav className="hidden lg:flex items-center gap-1.5">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#2D4F3E] text-white shadow-xs'
                      : 'text-[#4A554E] hover:bg-[#EAE7DF] hover:text-[#1F2924]'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                {label}
              </NavLink>
            ))}
          </nav>

          {/* Панель статусов: Streak, XP и Профиль */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div
              className="flex items-center gap-1 rounded-xl border border-[#E2E0D8] bg-white px-3 py-1.5 text-xs font-semibold text-amber-700"
              title="Серия дней занятий подряд"
            >
              <Flame className="h-4 w-4 fill-amber-500 text-amber-500" />
              <span>{profile.streakDays} дн.</span>
            </div>

            <div
              className="flex items-center gap-1.5 rounded-xl border border-[#E2E0D8] bg-white px-3 py-1.5 text-xs font-semibold text-[#2D4F3E]"
              title="Очки опыта и текущий уровень"
            >
              <Sparkles className="h-4 w-4 text-[#2D4F3E]" />
              <span>{profile.xp} XP</span>
              <span className="rounded-md bg-[#E6EFEA] px-1.5 py-0.5 text-[11px]">
                Ур. {profile.level}
              </span>
            </div>

            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[#2D4F3E] text-white shadow-xs'
                    : 'border border-[#D5D2C8] bg-white text-[#1F2924] hover:border-[#2D4F3E]'
                }`
              }
            >
              {isAuth ? (
                <>
                  <UserCheck className="h-4 w-4" />
                  <span className="hidden sm:inline max-w-[110px] truncate">
                    {profile.name}
                  </span>
                </>
              ) : (
                <>
                  <User className="h-4 w-4" />
                  <span className="hidden sm:inline">Профиль</span>
                </>
              )}
            </NavLink>

            {!isAuth && (
              <NavLink
                to="/auth"
                className="flex items-center gap-1.5 rounded-xl bg-[#2D4F3E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#223C2F] transition"
              >
                <LogIn className="h-4 w-4" />
                <span>Войти</span>
              </NavLink>
            )}
          </div>
        </div>
      </header>

      {/* Основной контент страницы */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
        <Outlet />
      </main>

      {/* Мобильная нижняя навигация */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-[#E2E0D8] bg-white/95 backdrop-blur lg:hidden">
        <div className="grid grid-cols-7 gap-0.5 px-1 py-1.5">
          {MOBILE_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center rounded-lg py-1 text-[10px] font-medium transition ${
                  isActive
                    ? 'text-[#2D4F3E] font-bold bg-[#E6EFEA]/60'
                    : 'text-[#5A655E] hover:text-[#1F2924]'
                }`
              }
            >
              <Icon className="mb-0.5 h-4 w-4" />
              <span className="truncate max-w-full px-0.5">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};