// src/components/Pagination.jsx
// Previous / Next controls for paged lists. Renders nothing when there is only
// one page, so short lists look exactly as before.

import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Pagination({ page, pages, total, onPageChange, disabled = false }) {
  if (!pages || pages <= 1) return null;

  const buttonClass =
    'flex items-center gap-1 border border-gray-200 rounded-lg px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed';

  return (
    <div className="flex items-center justify-between mt-6 text-xs text-gray-500">
      <span>
        Page {page} of {pages}
        {typeof total === 'number' ? ` (${total} donors)` : ''}
      </span>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={disabled || page <= 1}
          className={buttonClass}
        >
          <ChevronLeft size={14} /> Previous
        </button>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={disabled || page >= pages}
          className={buttonClass}
        >
          Next <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
