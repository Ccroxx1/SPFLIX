import React, { useState, useEffect } from 'react';
import { FilterParams } from '../types';
import {
  GENRES,
  QUALITIES,
  RATING_OPTIONS,
  YEAR_OPTIONS,
  MAX_CATALOG_YEAR,
  RUNTIME_OPTIONS,
  CODEC_AUDIO_OPTIONS,
  LANGUAGE_OPTIONS,
  MOVIE_SORT_OPTIONS,
  getSortOptionKey,
  getSortOptionByKey
} from '../services/movieApi';
import { SlidersHorizontal, Search, X, ChevronDown, ChevronUp } from 'lucide-react';

interface FilterBarProps {
  filters: FilterParams;
  onFilterChange: (newFilters: Partial<FilterParams>) => void;
  totalResults: number;
  isLoading: boolean;
  onReset: () => void;
}

const POPULAR_QUICK_FILTERS = [
  { label: 'All', type: 'reset' },
  { label: '4K UHD', type: 'quality', value: '2160p' },
  { label: '1080p', type: 'quality', value: '1080p' },
  { label: '8.0+', type: 'rating', value: 8 },
  { label: 'Action', type: 'genre', value: 'Action' },
  { label: 'Sci-Fi', type: 'genre', value: 'Sci-Fi' },
  { label: 'Drama', type: 'genre', value: 'Drama' },
  { label: 'Comedy', type: 'genre', value: 'Comedy' },
  { label: 'Animation', type: 'genre', value: 'Animation' },
  { label: 'Thriller', type: 'genre', value: 'Thriller' }
];

const ERA_FILTERS = [
  { label: 'All', value: 'All' },
  { label: '2027', value: '2027' },
  { label: '2026', value: '2026' },
  { label: '2025', value: '2025' },
  { label: '2024', value: '2024' },
  { label: '2020s', value: `2020-${MAX_CATALOG_YEAR}` },
  { label: '2010s', value: '2010-2019' },
  { label: '2000s', value: '2000-2009' },
  { label: '1990s', value: '1990-1999' },
  { label: '1980s', value: '1980-1989' },
];

export const FilterBar: React.FC<FilterBarProps> = ({
  filters,
  onFilterChange,
  onReset,
}) => {
  const [searchTerm, setSearchTerm] = useState(filters.query_term || '');
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    setSearchTerm(filters.query_term || '');
  }, [filters.query_term]);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    onFilterChange({ query_term: searchTerm.trim(), page: 1 });
  };

  const currentSortKey = getSortOptionKey(filters.sort_by, filters.order_by);

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const sortOption = getSortOptionByKey(e.target.value);
    onFilterChange({
      sort_by: sortOption.sortBy,
      order_by: sortOption.orderBy,
      page: 1
    });
  };

  const activeFilterCount = [
    filters.query_term.trim() !== '',
    filters.genre !== 'All',
    filters.quality !== 'All',
    filters.minimum_rating > 0,
    filters.year && filters.year !== 'All',
    (typeof filters.min_year === 'number' && filters.min_year > 1950) || (typeof filters.max_year === 'number' && filters.max_year < MAX_CATALOG_YEAR),
    filters.decade && filters.decade !== 'All',
    filters.runtime_bracket && filters.runtime_bracket !== 'all',
    filters.codec && filters.codec !== 'all',
    filters.language && filters.language !== 'All',
    filters.sort_by !== 'date_added' || filters.order_by !== 'desc',
  ].filter(Boolean).length;

  return (
    <div id="movie-search-filters" className="w-full space-y-3 mb-8">
      <div className="cv-card border rounded-xl p-3.5 sm:p-5 transition-colors">
        {/* Top Row: Title + Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
          <div className="flex items-baseline gap-3 min-w-0">
            <label htmlFor="main-search-input" className="font-display text-sm sm:text-base font-bold cv-text tracking-tight">
              Browse Catalog
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className={`h-8 flex items-center gap-1.5 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                showAdvanced || activeFilterCount > 0
                  ? 'cv-nav-soft-active'
                  : 'cv-btn-secondary'
              }`}
              aria-expanded={showAdvanced}
              aria-controls="advanced-filters-drawer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}</span>
              {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Search Input Row */}
        <form onSubmit={handleSearchSubmit} className="flex flex-row gap-2 mb-3.5" role="search">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 absolute left-3 sm:left-3.5 top-1/2 -translate-y-1/2 cv-text-muted pointer-events-none" />
            <label htmlFor="main-search-input" className="sr-only">Search movies</label>
            <input
              id="main-search-input"
              name="movieSearch"
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search movies..."
              className="cv-input w-full h-10 border rounded-lg pl-9 sm:pl-10 pr-8 sm:pr-9 text-xs sm:text-sm transition-colors outline-none"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  onFilterChange({ query_term: '', page: 1 });
                }}
                className="absolute right-2 top-1/2 -translate-y-1/2 cv-text-muted hover:text-[var(--cv-text)] p-1 rounded-md hover:bg-[var(--cv-surface-hover)] cursor-pointer"
                aria-label="Clear search term"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="cv-btn-primary h-10 px-4 sm:px-6 font-semibold text-xs sm:text-sm rounded-lg transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            Search
          </button>
        </form>

        {/* Streamlined Quick Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar text-xs pb-0.5">
          {POPULAR_QUICK_FILTERS.map((item) => {
            let isSelected = false;
            if (item.type === 'reset') isSelected = activeFilterCount === 0;
            else if (item.type === 'quality') isSelected = filters.quality === item.value;
            else if (item.type === 'rating') isSelected = filters.minimum_rating === item.value;
            else if (item.type === 'genre') isSelected = filters.genre === item.value;

            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (item.type === 'reset') {
                    onReset();
                  } else if (item.type === 'quality') {
                    onFilterChange({ quality: filters.quality === item.value ? 'All' : (item.value as string), page: 1 });
                  } else if (item.type === 'rating') {
                    onFilterChange({ minimum_rating: filters.minimum_rating === item.value ? 0 : (item.value as number), page: 1 });
                  } else if (item.type === 'genre') {
                    onFilterChange({ genre: filters.genre === item.value ? 'All' : (item.value as string), page: 1 });
                  }
                }}
                aria-pressed={isSelected}
                className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 border ${
                  isSelected ? 'cv-btn-primary border-transparent' : 'cv-btn-secondary'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Active Filter Dismissal Strip */}
        {activeFilterCount > 0 && (
          <div className="mt-3 pt-3 border-t cv-border-subtle flex flex-wrap items-center gap-2 text-xs">
            <span className="cv-text-muted font-medium">Active:</span>

            {filters.query_term && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  onFilterChange({ query_term: '', page: 1 });
                }}
                className="inline-flex items-center gap-1 cv-text hover:underline cursor-pointer"
              >
                <span>“{filters.query_term}”</span>
                <X className="w-3 h-3 cv-text-muted" />
              </button>
            )}

            {filters.genre && filters.genre !== 'All' && (
              <button
                type="button"
                onClick={() => onFilterChange({ genre: 'All', page: 1 })}
                className="inline-flex items-center gap-1 cv-text-accent hover:underline cursor-pointer"
              >
                <span>{filters.genre}</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filters.quality && filters.quality !== 'All' && (
              <button
                type="button"
                onClick={() => onFilterChange({ quality: 'All', page: 1 })}
                className="inline-flex items-center gap-1 cv-text hover:underline cursor-pointer"
              >
                <span>{filters.quality}</span>
                <X className="w-3 h-3 cv-text-muted" />
              </button>
            )}

            {filters.minimum_rating > 0 && (
              <button
                type="button"
                onClick={() => onFilterChange({ minimum_rating: 0, page: 1 })}
                className="inline-flex items-center gap-1 cv-rating hover:underline cursor-pointer tabular-nums"
              >
                <span>★ {filters.minimum_rating}+</span>
                <X className="w-3 h-3" />
              </button>
            )}

            {filters.year && filters.year !== 'All' && (
              <button
                type="button"
                onClick={() => onFilterChange({ year: 'All', page: 1 })}
                className="inline-flex items-center gap-1 cv-text hover:underline cursor-pointer tabular-nums"
              >
                <span>{filters.year}</span>
                <X className="w-3 h-3 cv-text-muted" />
              </button>
            )}

            {filters.language && filters.language !== 'All' && (
              <button
                type="button"
                onClick={() => onFilterChange({ language: 'All', page: 1 })}
                className="inline-flex items-center gap-1 cv-text hover:underline cursor-pointer"
              >
                <span>{filters.language}</span>
                <X className="w-3 h-3 cv-text-muted" />
              </button>
            )}

            {((typeof filters.min_year === 'number' && filters.min_year > 1950) ||
              (typeof filters.max_year === 'number' && filters.max_year < MAX_CATALOG_YEAR)) && (
              <button
                type="button"
                onClick={() => onFilterChange({ min_year: undefined, max_year: undefined, page: 1 })}
                className="inline-flex items-center gap-1 cv-text hover:underline cursor-pointer tabular-nums"
              >
                <span>{filters.min_year || 1950}–{filters.max_year || MAX_CATALOG_YEAR}</span>
                <X className="w-3 h-3 cv-text-muted" />
              </button>
            )}

            {filters.decade && filters.decade !== 'All' && (
              <button
                type="button"
                onClick={() => onFilterChange({ decade: 'All', page: 1 })}
                className="inline-flex items-center gap-1 cv-text hover:underline cursor-pointer tabular-nums"
              >
                <span>{filters.decade}</span>
                <X className="w-3 h-3 cv-text-muted" />
              </button>
            )}

            {filters.runtime_bracket && filters.runtime_bracket !== 'all' && (
              <button
                type="button"
                onClick={() => onFilterChange({ runtime_bracket: 'all', page: 1 })}
                className="inline-flex items-center gap-1 cv-text hover:underline cursor-pointer"
              >
                <span>{RUNTIME_OPTIONS.find((r) => r.value === filters.runtime_bracket)?.label || filters.runtime_bracket}</span>
                <X className="w-3 h-3 cv-text-muted" />
              </button>
            )}

            {filters.codec && filters.codec !== 'all' && (
              <button
                type="button"
                onClick={() => onFilterChange({ codec: 'all', page: 1 })}
                className="inline-flex items-center gap-1 cv-text hover:underline cursor-pointer"
              >
                <span>{CODEC_AUDIO_OPTIONS.find((c) => c.value === filters.codec)?.label || filters.codec}</span>
                <X className="w-3 h-3 cv-text-muted" />
              </button>
            )}

            {(filters.sort_by !== 'date_added' || filters.order_by !== 'desc') && (
              <button
                type="button"
                onClick={() => onFilterChange({ sort_by: 'date_added', order_by: 'desc', page: 1 })}
                className="inline-flex items-center gap-1 cv-text hover:underline cursor-pointer"
              >
                <span>Sort: {getSortOptionByKey(currentSortKey).shortLabel}</span>
                <X className="w-3 h-3 cv-text-muted" />
              </button>
            )}

            <button
              type="button"
              onClick={onReset}
              className="cv-text-muted hover:text-[var(--cv-text)] underline underline-offset-4 cursor-pointer ml-auto"
            >
              Clear all
            </button>
          </div>
        )}

        {/* Collapsible Flat Advanced Filter Drawer (No Nested Card Boxes) */}
        {showAdvanced && (
          <div id="advanced-filters-drawer" className="mt-4 pt-4 border-t cv-border space-y-5 animate-in fade-in duration-150">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {[
                { label: 'Quality', value: filters.quality, key: 'quality', options: QUALITIES },
                {
                  label: 'Genre',
                  value: filters.genre,
                  key: 'genre',
                  options: GENRES.map((g) => ({ label: g, value: g })),
                },
                { label: 'Rating', value: filters.minimum_rating, key: 'minimum_rating', options: RATING_OPTIONS },
                { label: 'Year', value: filters.year || 'All', key: 'year', options: YEAR_OPTIONS },
                { label: 'Language', value: filters.language || 'All', key: 'language', options: LANGUAGE_OPTIONS },
              ].map((field) => (
                <div key={field.key} className="space-y-1">
                  <label htmlFor={`filter-${field.key}`} className="block text-xs font-medium cv-text-muted">
                    {field.label}
                  </label>
                  <select
                    id={`filter-${field.key}`}
                    name={field.key}
                    value={field.value}
                    onChange={(e) => {
                      const nextValue = field.key === 'minimum_rating' ? Number(e.target.value) : e.target.value;
                      if (field.key === 'year') {
                        onFilterChange({
                          year: nextValue as string,
                          min_year: undefined,
                          max_year: undefined,
                          decade: 'All',
                          page: 1,
                        });
                      } else {
                        onFilterChange({
                          [field.key]: nextValue,
                          page: 1,
                        });
                      }
                    }}
                    className="cv-select w-full h-9 border rounded-lg px-2.5 text-xs focus:border-[var(--cv-input-border-focus)] cursor-pointer"
                  >
                    {field.options.map((opt: any) => (
                      <option
                        key={typeof opt === 'string' ? opt : opt.value}
                        value={typeof opt === 'string' ? opt : opt.value}
                      >
                        {typeof opt === 'string' ? opt : opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}

              <div className="space-y-1">
                <label htmlFor="filter-order-by" className="block text-xs font-medium cv-text-muted">
                  Sort by
                </label>
                <select
                  id="filter-order-by"
                  name="orderBy"
                  value={currentSortKey}
                  onChange={handleSortChange}
                  className="cv-select w-full h-9 border rounded-lg px-2.5 text-xs focus:border-[var(--cv-input-border-focus)] cursor-pointer"
                >
                  {MOVIE_SORT_OPTIONS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Year Range */}
            <div className="pt-4 border-t cv-border-subtle space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold cv-text-secondary">Year range</span>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs cv-text tabular-nums">
                    {filters.min_year || 1950} – {filters.max_year || MAX_CATALOG_YEAR}
                  </span>
                  {(filters.min_year || filters.max_year) && (
                    <button
                      type="button"
                      onClick={() => onFilterChange({ year: 'All', min_year: undefined, max_year: undefined, decade: 'All', page: 1 })}
                      className="text-xs cv-text-muted hover:text-[var(--cv-text)] underline underline-offset-4 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] cv-text-muted tabular-nums">
                    <label htmlFor="filter-min-year">From</label>
                    <span>{filters.min_year || 1950}</span>
                  </div>
                  <input
                    id="filter-min-year"
                    name="min_year"
                    type="range"
                    min="1950"
                    max={MAX_CATALOG_YEAR}
                    step="1"
                    value={filters.min_year || 1950}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      const currentMax = filters.max_year || MAX_CATALOG_YEAR;
                      onFilterChange({
                        year: 'All',
                        min_year: val > currentMax ? currentMax : val,
                        decade: 'All',
                        page: 1,
                      });
                    }}
                    className="w-full accent-[var(--cv-nav-active-bg)] cursor-pointer h-1.5 bg-[var(--cv-border)] rounded-lg appearance-none"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] cv-text-muted tabular-nums">
                    <label htmlFor="filter-max-year">To</label>
                    <span>{filters.max_year || MAX_CATALOG_YEAR}</span>
                  </div>
                  <input
                    id="filter-max-year"
                    name="max_year"
                    type="range"
                    min="1950"
                    max={MAX_CATALOG_YEAR}
                    step="1"
                    value={filters.max_year || MAX_CATALOG_YEAR}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      const currentMin = filters.min_year || 1950;
                      onFilterChange({
                        year: 'All',
                        max_year: val < currentMin ? currentMin : val,
                        decade: 'All',
                        page: 1,
                      });
                    }}
                    className="w-full accent-[var(--cv-nav-active-bg)] cursor-pointer h-1.5 bg-[var(--cv-border)] rounded-lg appearance-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: '1950–1969', min: 1950, max: 1969 },
                  { label: '1970–1999', min: 1970, max: 1999 },
                  { label: '2000–2019', min: 2000, max: 2019 },
                  { label: `2020–${MAX_CATALOG_YEAR}`, min: 2020, max: MAX_CATALOG_YEAR },
                ].map((preset) => {
                  const isActive = filters.min_year === preset.min && filters.max_year === preset.max;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => onFilterChange({ year: 'All', min_year: preset.min, max_year: preset.max, decade: 'All', page: 1 })}
                      className={`h-7 px-2.5 rounded-lg border text-[11px] font-medium tabular-nums transition-colors cursor-pointer ${
                        isActive ? 'cv-nav-soft-active' : 'cv-btn-secondary'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Runtime & Codec */}
            <div className="pt-4 border-t cv-border-subtle grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <span className="block text-xs font-semibold cv-text-secondary">Runtime</span>
                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-1.5">
                  {RUNTIME_OPTIONS.map((rt) => {
                    const isActive = (filters.runtime_bracket || 'all') === rt.value;
                    return (
                      <button
                        key={rt.value}
                        type="button"
                        onClick={() => onFilterChange({ runtime_bracket: rt.value, page: 1 })}
                        className={`h-8 px-2.5 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer border truncate ${
                          isActive ? 'cv-nav-soft-active' : 'cv-btn-secondary'
                        }`}
                      >
                        {rt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold cv-text-secondary">Audio & codec</span>
                <div className="grid grid-cols-1 min-[380px]:grid-cols-2 gap-1.5">
                  {CODEC_AUDIO_OPTIONS.map((ca) => {
                    const isActive = (filters.codec || 'all') === ca.value;
                    return (
                      <button
                        key={ca.value}
                        type="button"
                        onClick={() => onFilterChange({ codec: ca.value, page: 1 })}
                        className={`h-8 px-2.5 rounded-lg text-xs font-medium text-left transition-colors cursor-pointer border truncate ${
                          isActive ? 'cv-nav-soft-active' : 'cv-btn-secondary'
                        }`}
                      >
                        {ca.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compact Horizontal Genre & Era Ribbons */}
      <nav className="space-y-2" aria-label="Quick genre and era filters">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <span className="text-[11px] font-medium cv-text-muted shrink-0 mr-1">Genre</span>
          {GENRES.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => onFilterChange({ genre: g, page: 1 })}
              className={`h-7 px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors shrink-0 cursor-pointer border ${
                filters.genre.toLowerCase() === g.toLowerCase()
                  ? 'cv-btn-primary border-transparent'
                  : 'cv-btn-secondary'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          <span className="text-[11px] font-medium cv-text-muted shrink-0 mr-1">Era</span>
          {ERA_FILTERS.map((era) => (
            <button
              key={era.label}
              type="button"
              onClick={() =>
                onFilterChange({
                  year: era.value,
                  min_year: undefined,
                  max_year: undefined,
                  decade: 'All',
                  page: 1,
                })
              }
              className={`h-7 px-2.5 rounded-lg text-xs font-medium tabular-nums whitespace-nowrap transition-colors shrink-0 cursor-pointer border ${
                (filters.year || 'All') === era.value
                  ? 'cv-nav-soft-active'
                  : 'cv-btn-secondary'
              }`}
            >
              {era.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
};
