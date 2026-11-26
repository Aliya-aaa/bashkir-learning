import React from 'react';
import { AlertTriangle, Inbox, RefreshCw } from 'lucide-react';

interface LoadingSkeletonProps {
  lines?: number;
}

export const LoadingState: React.FC<LoadingSkeletonProps> = ({ lines = 3 }) => (
  <div className="w-full space-y-4 py-6" role="status" aria-label="Загрузка данных">
    <div className="h-8 w-1/3 animate-pulse rounded-xl bg-[#E2E0D8]" />
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {Array.from({ length: lines }).map((_, idx) => (
        <div
          key={idx}
          className="h-36 animate-pulse rounded-2xl border border-[#E2E0D8] bg-white p-5"
        >
          <div className="mb-3 h-5 w-2/3 rounded bg-[#E2E0D8]" />
          <div className="mb-2 h-4 w-full rounded bg-[#EFECE6]" />
          <div className="h-4 w-4/5 rounded bg-[#EFECE6]" />
        </div>
      ))}
    </div>
  </div>
);

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({ message, onRetry }) => (
  <div className="my-6 flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50/70 p-8 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-700">
      <AlertTriangle className="h-6 w-6" />
    </div>
    <h3 className="mb-1 text-lg font-semibold text-red-900">Ошибка загрузки данных</h3>
    <p className="mb-5 max-w-md text-sm text-red-700">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 rounded-xl bg-[#2D4F3E] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#223C2F]"
      >
        <RefreshCw className="h-4 w-4" />
        Повторить попытку
      </button>
    )}
  </div>
);

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="my-6 flex flex-col items-center justify-center rounded-2xl border border-[#E2E0D8] bg-white p-8 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#EFECE6] text-[#2D4F3E]">
      <Inbox className="h-6 w-6" />
    </div>
    <h3 className="mb-1 text-lg font-semibold text-[#1F2924]">{title}</h3>
    <p className="mb-5 max-w-md text-sm text-[#5A655E]">{description}</p>
    {actionLabel && onAction && (
      <button
        onClick={onAction}
        className="rounded-xl bg-[#2D4F3E] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#223C2F]"
      >
        {actionLabel}
      </button>
    )}
  </div>
);
