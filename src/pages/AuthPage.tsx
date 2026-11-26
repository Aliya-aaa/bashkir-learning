import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogIn, UserPlus, Mail, Lock, User, AlertCircle, LogOut, CheckCircle2 } from 'lucide-react';
import { learningService } from '../services/learningService';

export const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isAuth = learningService.isAuthenticated();
  const currentProfile = learningService.getProfileSync();
  const currentEmail = learningService.getAuthEmail();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === 'register') {
        if (name.trim().length < 2) {
          throw new Error('Имя должно содержать минимум 2 символа.');
        }
        if (password.length < 6) {
          throw new Error('Пароль должен содержать минимум 6 символов.');
        }
        await learningService.register(name.trim(), email.trim(), password);
      } else {
        await learningService.login(email.trim(), password);
      }
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка авторизации. Проверьте, запущен ли сервер.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    learningService.logout();
    navigate('/auth');
  };

  if (isAuth) {
    return (
      <div className="max-w-md mx-auto mt-6 bg-white rounded-3xl border border-[#E2E0D8] p-8 shadow-sm text-center">
        <div className="w-14 h-14 rounded-2xl bg-[#E6EFEA] text-[#2D4F3E] flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-[#1F2924] mb-1">Вы вошли в аккаунт</h1>
        <p className="text-sm text-[#5A655E] mb-6">
          {currentProfile.name} {currentEmail ? `(${currentEmail})` : ''}
        </p>

        <div className="grid grid-cols-2 gap-3 mb-6 text-left">
          <div className="p-3 rounded-xl bg-[#F7F6F2] border border-[#E2E0D8]">
            <div className="text-xs text-[#5A655E]">Уровень и опыт</div>
            <div className="text-lg font-bold text-[#1F2924]">
              Ур. {currentProfile.level} • {currentProfile.xp} XP
            </div>
          </div>
          <div className="p-3 rounded-xl bg-[#F7F6F2] border border-[#E2E0D8]">
            <div className="text-xs text-[#5A655E]">Серия дней</div>
            <div className="text-lg font-bold text-[#B45309]">{currentProfile.streakDays} дн.</div>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <button
            onClick={() => navigate('/leaderboard')}
            className="w-full py-3 px-4 rounded-xl bg-[#2D4F3E] hover:bg-[#223C2F] text-white font-semibold text-sm transition"
          >
            Перейти к рейтингу участников
          </button>
          <button
            onClick={handleLogout}
            className="w-full py-3 px-4 rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#DC2626] font-semibold text-sm flex items-center justify-center gap-2 transition"
          >
            <LogOut className="w-4 h-4" />
            Выйти из аккаунта
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto mt-4 bg-white rounded-3xl border border-[#E2E0D8] p-7 sm:p-8 shadow-sm">
      <div className="text-center mb-6">
        <span className="inline-block px-3 py-1 rounded-full bg-[#E6EFEA] text-[#2D4F3E] text-xs font-semibold mb-3">
          Башҡорт Теле • Личный кабинет
        </span>
        <h1 className="text-2xl font-bold text-[#1F2924]">
          {mode === 'login' ? 'С возвращением!' : 'Создать аккаунт'}
        </h1>
        <p className="text-sm text-[#5A655E] mt-1">
          {mode === 'login'
            ? 'Войдите, чтобы сохранять прогресс и участвовать в рейтинге'
            : 'Зарегистрируйтесь, чтобы отслеживать уровень, XP и серию дней'}
        </p>
      </div>

      {/* Переключатель Вход / Регистрация */}
      <div className="grid grid-cols-2 p-1 rounded-xl bg-[#F7F6F2] border border-[#E2E0D8] mb-6">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError(null);
          }}
          className={`py-2.5 text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition ${
            mode === 'login'
              ? 'bg-white text-[#2D4F3E] shadow-xs'
              : 'text-[#5A655E] hover:text-[#1F2924]'
          }`}
        >
          <LogIn className="w-4 h-4" />
          Вход
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError(null);
          }}
          className={`py-2.5 text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition ${
            mode === 'register'
              ? 'bg-white text-[#2D4F3E] shadow-xs'
              : 'text-[#5A655E] hover:text-[#1F2924]'
          }`}
        >
          <UserPlus className="w-4 h-4" />
          Регистрация
        </button>
      </div>

      {error && (
        <div className="mb-5 p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'register' && (
          <div>
            <label className="block text-xs font-semibold text-[#5A655E] mb-1.5">
              Имя для отображения в рейтинге
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#5A655E] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Например, Алия К."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7F6F2] border border-[#E2E0D8] text-sm text-[#1F2924] focus:outline-none focus:border-[#2D4F3E]"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#5A655E] mb-1.5">
            Электронная почта (Email)
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#5A655E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="student@example.ru"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7F6F2] border border-[#E2E0D8] text-sm text-[#1F2924] focus:outline-none focus:border-[#2D4F3E]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#5A655E] mb-1.5">
            Пароль
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#5A655E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Минимум 6 символов"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#F7F6F2] border border-[#E2E0D8] text-sm text-[#1F2924] focus:outline-none focus:border-[#2D4F3E]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 rounded-xl bg-[#2D4F3E] hover:bg-[#223C2F] disabled:opacity-60 text-white font-semibold text-sm transition mt-2"
        >
          {loading
            ? 'Отправка запроса...'
            : mode === 'login'
              ? 'Войти в аккаунт'
              : 'Зарегистрироваться'}
        </button>
      </form>

      {mode === 'login' && (
        <div className="mt-5 p-3.5 rounded-xl bg-[#F7F6F2] border border-[#E2E0D8] text-xs text-[#5A655E]">
          <span className="font-semibold text-[#1F2924]">Демо-вход для проверки:</span>{' '}
          <code className="text-[#2D4F3E]">aigul@bashkir.ru</code> / пароль{' '}
          <code className="text-[#2D4F3E]">demo1234</code>
        </div>
      )}
    </div>
  );
};

export default AuthPage;
