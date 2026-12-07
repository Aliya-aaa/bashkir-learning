import React, { useEffect } from 'react';
import { X, ExternalLink, BookOpen, Globe, User } from 'lucide-react';
import { Author } from '../../types';

interface AuthorModalProps {
  author: Author | null;
  onClose: () => void;
}

export const AuthorModal: React.FC<AuthorModalProps> = ({ author, onClose }) => {
  useEffect(() => {
    if (!author) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [author, onClose]);

  if (!author) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-3xl bg-white p-6 sm:p-8 shadow-xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E6EFEA] text-[#2D4F3E]">
              <User className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#1F2924]">
                {author.nameBashkir}
              </h2>
              <p className="text-sm text-[#5A655E]">
                {author.nameRussian} • {author.years}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно писателя"
            className="rounded-xl p-1.5 text-[#5A655E] hover:bg-[#F7F6F2] hover:text-[#1F2924]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-[#37413B]">
          {author.shortBio}
        </p>

        {author.famousWorks.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5A655E]">
              Известные произведения
            </span>
            <div className="flex flex-wrap gap-2">
              {author.famousWorks.map((work) => (
                <span
                  key={work}
                  className="rounded-xl border border-[#E2E0D8] bg-[#F7F6F2] px-3 py-1.5 text-xs font-semibold text-[#1F2924]"
                >
                  {work}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap gap-2.5 pt-2 border-t border-[#E2E0D8]">
          <a
            href={author.wikipediaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D4F3E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#223C2F]"
          >
            <Globe className="h-4 w-4" />
            Статья в Википедии
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          <a
            href={author.libraryUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D5D2C8] bg-[#F7F6F2] px-4 py-2.5 text-xs font-semibold text-[#1F2924] transition hover:border-[#2D4F3E] hover:bg-white"
          >
            <BookOpen className="h-4 w-4 text-[#2D4F3E]" />
            Электронная библиотека (НЭБ РБ)
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};