import React from 'react';
import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="my-12 flex flex-col items-center justify-center rounded-3xl border border-[#E2E0D8] bg-white p-10 text-center max-w-lg mx-auto">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#E6EFEA] text-[#2D4F3E]">
        <Compass className="h-7 w-7" />
      </div>
      <span className="text-xs font-bold uppercase tracking-wider text-[#2D4F3E]">
        Ошибка 404 • Бит табылманы
      </span>
      <h1 className="mt-1 text-2xl font-bold text-[#1F2924]">
        Страница не найдена
      </h1>
      <p className="mt-2 mb-6 text-sm text-[#5A655E]">
        Запрошенный вами адрес не существует. Вернитесь на главную страницу платформы, чтобы продолжить изучение башкирского языка.
      </p>
      <Link
        to="/"
        className="rounded-xl bg-[#2D4F3E] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#223C2F]"
      >
        Вернуться на главную
      </Link>
    </div>
  );
};
