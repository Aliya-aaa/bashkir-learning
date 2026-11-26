import React from 'react';
import { BASHKIR_SPECIAL_LETTERS } from '../../types';

interface BashkirLettersBarProps {
  onSelectLetter: (letter: string) => void;
  lowercase?: boolean;
  className?: string;
}

export const BashkirLettersBar: React.FC<BashkirLettersBarProps> = ({
  onSelectLetter,
  lowercase = true,
  className = '',
}) => {
  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      <span className="mr-1 text-xs font-medium text-[#5A655E]">Башкирские буквы:</span>
      {BASHKIR_SPECIAL_LETTERS.map((char) => {
        const displayChar = lowercase ? char.toLowerCase() : char;
        return (
          <button
            key={char}
            type="button"
            onClick={() => onSelectLetter(displayChar)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#D5D2C8] bg-[#F7F6F2] text-sm font-semibold text-[#2D4F3E] transition hover:border-[#2D4F3E] hover:bg-[#E6EFEA] active:scale-95"
            title={`Вставить букву ${displayChar}`}
          >
            {displayChar}
          </button>
        );
      })}
    </div>
  );
};

