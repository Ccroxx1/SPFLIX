import React from 'react';
import { ChevronsLeft, ChevronLeft, ChevronRight, ChevronsRight } from 'lucide-react';

interface PaginationProps {
  currentPage: number;
  totalCount: number;
  limit: number;
  onPageChange: (page: number) => void;
}

export const Pagination: React.FC<PaginationProps> = ({
  currentPage,
  totalCount,
  limit,
  onPageChange
}) => {
  const totalPages = Math.ceil(totalCount / limit);

  if (totalPages <= 1) return null;

  // Generate page numbers window
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    const maxVisible = 5;

    if (totalPages <= maxVisible + 2) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);

      let start = Math.max(2, currentPage - 1);
      let end = Math.min(totalPages - 1, currentPage + 1);

      if (currentPage <= 3) {
        end = 4;
      } else if (currentPage >= totalPages - 2) {
        start = totalPages - 3;
      }

      if (start > 2) pages.push('...');
      for (let i = start; i <= end; i++) pages.push(i);
      if (end < totalPages - 1) pages.push('...');

      pages.push(totalPages);
    }

    return pages;
  };

  const handlePageClick = (page: number) => {
    if (page >= 1 && page <= totalPages && page !== currentPage) {
      onPageChange(page);
      const target = document.getElementById('movie-search-filters') || document.querySelector('main');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 380, behavior: 'smooth' });
      }
    }
  };

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1.5 my-10">
      <button
        type="button"
        onClick={() => handlePageClick(1)}
        disabled={currentPage === 1}
        className="hidden sm:flex cv-card-interactive h-9 px-3 disabled:opacity-35 rounded-lg border text-xs font-medium items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
        aria-label="First page"
        title="First page"
      >
        <ChevronsLeft className="w-4 h-4 shrink-0" />
        <span>First</span>
      </button>

      <button
        type="button"
        onClick={() => handlePageClick(currentPage - 1)}
        disabled={currentPage === 1}
        className="cv-card-interactive h-9 px-2.5 sm:px-3 disabled:opacity-35 rounded-lg border text-xs font-medium flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
        aria-label="Previous page"
        title="Previous page"
      >
        <ChevronLeft className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">Prev</span>
      </button>

      {getPageNumbers().map((p, idx) => {
        if (p === '...') {
          return (
            <span key={`dots-${idx}`} className="px-1.5 cv-text-muted text-xs tabular-nums">
              …
            </span>
          );
        }

        const pageNum = Number(p);
        const isActive = pageNum === currentPage;

        return (
          <button
            type="button"
            key={pageNum}
            onClick={() => handlePageClick(pageNum)}
            aria-current={isActive ? 'page' : undefined}
            className={`min-w-9 h-9 px-2.5 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
              isActive
                ? 'cv-btn-primary'
                : 'cv-card-interactive border'
            }`}
          >
            {pageNum}
          </button>
        );
      })}

      <button
        type="button"
        onClick={() => handlePageClick(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="cv-card-interactive h-9 px-2.5 sm:px-3 disabled:opacity-35 rounded-lg border text-xs font-medium flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
        aria-label="Next page"
        title="Next page"
      >
        <span className="hidden sm:inline">Next</span>
        <ChevronRight className="w-4 h-4 shrink-0" />
      </button>

      <button
        type="button"
        onClick={() => handlePageClick(totalPages)}
        disabled={currentPage >= totalPages}
        className="hidden sm:flex cv-card-interactive h-9 px-3 disabled:opacity-35 rounded-lg border text-xs font-medium items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
        aria-label="Last page"
        title={`Last page (${totalPages})`}
      >
        <span>Last</span>
        <ChevronsRight className="w-4 h-4 shrink-0" />
      </button>
    </nav>
  );
};
