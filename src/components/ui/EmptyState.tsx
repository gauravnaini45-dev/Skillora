import { ReactNode } from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  illustration?: ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  illustration,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center dark:border-slate-700 dark:bg-slate-900">
      <div className="mb-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true">
        {illustration ?? (
          <svg
            width="64"
            height="64"
            viewBox="0 0 64 64"
            fill="none"
            className="mx-auto"
          >
            <rect
              x="8"
              y="12"
              width="48"
              height="40"
              rx="10"
              className="fill-indigo-50 stroke-indigo-200 dark:fill-indigo-950/50 dark:stroke-indigo-800"
              strokeWidth="2"
            />
            <path
              d="M20 26h24M20 34h16M20 42h10"
              className="stroke-indigo-500 dark:stroke-indigo-400"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            <circle
              cx="46"
              cy="40"
              r="7"
              className="fill-white stroke-indigo-600 dark:fill-slate-900 dark:stroke-indigo-400"
              strokeWidth="2.5"
            />
            <path
              d="M46 37v3l2 1.5"
              className="stroke-indigo-600 dark:stroke-indigo-400"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-600 dark:text-slate-400">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex min-h-10 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
