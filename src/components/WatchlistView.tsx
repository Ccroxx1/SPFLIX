import React, { useState, useRef } from 'react';
import {
  Download,
  Upload,
  FileSpreadsheet,
  FileJson,
  Trash2,
  Sparkles,
  Check,
  Film,
  Share2,
  Copy,
  FileText,
} from 'lucide-react';
import { Movie } from '../types';
import { MovieCard } from './MovieCard';

interface WatchlistViewProps {
  watchlist: Movie[];
  onSelectMovie: (movie: Movie) => void;
  onPlayTrailer: (ytCode: string, title: string) => void;
  onCopyMagnet: (magnetUrl: string, title: string) => void;
  onToggleWatchlist: (movie: Movie) => void;
  onClearWatchlist: () => void;
  onImportWatchlist: (importedMovies: Movie[]) => void;
  onExploreCatalog?: () => void;
}

export const WatchlistView: React.FC<WatchlistViewProps> = ({
  watchlist,
  onSelectMovie,
  onPlayTrailer,
  onCopyMagnet,
  onToggleWatchlist,
  onClearWatchlist,
  onImportWatchlist,
  onExploreCatalog,
}) => {
  const [sortBy, setSortBy] = useState<'added' | 'rating' | 'year' | 'title'>('added');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleCopyMarkdown = () => {
    if (watchlist.length === 0) return;
    const lines = [
      `### 🎬 SPflix+ Watchlist (${watchlist.length} films)`,
      ...watchlist.map(
        (m, idx) =>
          `${idx + 1}. **${m.title}** (${m.year || 'N/A'}) — ★ ${m.rating ? m.rating.toFixed(1) : 'N/A'}/10 [${(m.genres || []).slice(0, 2).join(', ')}]`
      ),
      '',
      `_Curated on SPflix+_`,
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    showToast('Markdown list copied to clipboard!');
    setShowShareMenu(false);
  };

  const handleCopyPlainText = () => {
    if (watchlist.length === 0) return;
    const lines = [
      `SPflix+ Watchlist (${watchlist.length} films):`,
      ...watchlist.map(
        (m, idx) =>
          `${idx + 1}. ${m.title} (${m.year || 'N/A'}) - Rating: ${m.rating ? m.rating.toFixed(1) : 'N/A'}/10 - ${m.runtime ? `${m.runtime}m` : ''}`
      ),
    ];
    navigator.clipboard.writeText(lines.join('\n'));
    showToast('Plain text list copied to clipboard!');
    setShowShareMenu(false);
  };

  const handleExportJson = () => {
    const dataStr = JSON.stringify(watchlist, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cinevault_watchlist_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${watchlist.length} movies to JSON backup.`);
  };

  const handleExportCsv = () => {
    if (watchlist.length === 0) return;
    const headers = ['Title', 'Year', 'IMDb Rating', 'Runtime', 'Genres', 'IMDb Code'];
    const rows = watchlist.map((m) => [
      `"${(m.title || '').replace(/"/g, '""')}"`,
      m.year || '',
      m.rating || '',
      m.runtime ? `${m.runtime} min` : '',
      `"${(m.genres || []).join(', ')}"`,
      m.imdb_code || '',
    ]);
    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cinevault_watchlist_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${watchlist.length} movies to CSV.`);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB cap
    if (file.size > MAX_IMPORT_BYTES) {
      showToast('Import file exceeds 2 MB limit.');
      if (e.target) e.target.value = '';
      return;
    }

    const isCsv = file.name.toLowerCase().endsWith('.csv');
    const isJson = file.name.toLowerCase().endsWith('.json');
    if (!isCsv && !isJson) {
      showToast('Only .json and .csv watchlist files are supported.');
      if (e.target) e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const content = event.target?.result;
        if (typeof content !== 'string') return;

        if (isJson) {
          const parsed = JSON.parse(content);
          if (Array.isArray(parsed)) {
            const safeHttp = (u: unknown) =>
              typeof u === 'string' && /^https?:\/\//i.test(u.trim()) ? u.trim().slice(0, 500) : '';

            const valid: Movie[] = parsed
              .slice(0, 500)
              .filter((m: any) => m && typeof m === 'object' && typeof m.title === 'string' && m.title.trim().length > 0)
              .map((m: any) => {
                const title = m.title.trim().slice(0, 200);
                const numericId = Number(m.id);
                const fallbackId = Math.abs(
                  title.split('').reduce((acc: number, ch: string) => (acc << 5) - acc + ch.charCodeAt(0), 0)
                );
                return {
                  id: Number.isFinite(numericId) && numericId > 0 ? numericId : fallbackId,
                  url: safeHttp(m.url),
                  imdb_code: typeof m.imdb_code === 'string' && /^tt\d{5,9}$/i.test(m.imdb_code.trim()) ? m.imdb_code.trim() : '',
                  title,
                  title_english: typeof m.title_english === 'string' ? m.title_english.trim().slice(0, 200) : title,
                  title_long: typeof m.title_long === 'string' ? m.title_long.trim().slice(0, 220) : title,
                  slug: typeof m.slug === 'string' ? m.slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 120) : title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                  year: Number.isFinite(Number(m.year)) ? Math.min(2100, Math.max(1888, Number(m.year))) : new Date().getFullYear(),
                  rating: Number.isFinite(Number(m.rating)) ? Math.min(10, Math.max(0, Number(m.rating))) : 0,
                  runtime: Number.isFinite(Number(m.runtime)) ? Math.max(0, Number(m.runtime)) : 0,
                  genres: Array.isArray(m.genres) ? m.genres.filter((g: unknown) => typeof g === 'string').slice(0, 8) : [],
                  summary: typeof m.summary === 'string' ? m.summary.slice(0, 2000) : '',
                  description_full: typeof m.description_full === 'string' ? m.description_full.slice(0, 4000) : '',
                  yt_trailer_code: typeof m.yt_trailer_code === 'string' && /^[a-zA-Z0-9_-]{6,20}$/.test(m.yt_trailer_code) ? m.yt_trailer_code : '',
                  language: typeof m.language === 'string' ? m.language.slice(0, 24) : 'en',
                  mpa_rating: typeof m.mpa_rating === 'string' ? m.mpa_rating.slice(0, 16) : '',
                  background_image: safeHttp(m.background_image),
                  background_image_original: safeHttp(m.background_image_original),
                  small_cover_image: safeHttp(m.small_cover_image),
                  medium_cover_image: safeHttp(m.medium_cover_image),
                  large_cover_image: safeHttp(m.large_cover_image),
                  torrents: [],
                  date_uploaded: typeof m.date_uploaded === 'string' ? m.date_uploaded.slice(0, 64) : new Date().toISOString(),
                  date_uploaded_unix: Number.isFinite(Number(m.date_uploaded_unix)) ? Number(m.date_uploaded_unix) : Math.floor(Date.now() / 1000),
                };
              });

            if (valid.length > 0) {
              const existingIds = new Set(watchlist.map((w) => w.id));
              const existingTitles = new Set(watchlist.map((w) => w.title.toLowerCase().trim()));
              const fresh = valid.filter((m) => !existingIds.has(m.id) && !existingTitles.has(m.title.toLowerCase().trim()));
              const dupes = valid.length - fresh.length;

              onImportWatchlist(valid);
              showToast(
                dupes > 0
                  ? `Imported ${fresh.length} new movies (${dupes} duplicates skipped).`
                  : `Imported ${fresh.length} movies from JSON backup.`
              );
            } else {
              showToast('No valid movie objects found in JSON file.');
            }
          } else {
            showToast('Invalid JSON format: expected an array of movies.');
          }
        } else if (isCsv) {
          // Parse CSV (Letterboxd, IMDb, or generic watchlist CSV)
          const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0).slice(0, 501);
          if (lines.length <= 1) {
            showToast('CSV file is empty or missing data rows.');
            return;
          }

          const headerLine = lines[0].toLowerCase();
          const headers = headerLine.split(',').map((h) => h.trim().replace(/^["']|["']$/g, ''));

          let titleIdx = headers.findIndex((h) => h.includes('name') || h.includes('title'));
          let yearIdx = headers.findIndex((h) => h.includes('year') || h.includes('release'));
          let ratingIdx = headers.findIndex((h) => h.includes('rating'));

          if (titleIdx === -1) titleIdx = 0;

          const importedList: Movie[] = [];
          for (let i = 1; i < lines.length; i++) {
            const line = lines[i];
            const cols = line.match(/(".*?"|[^",\s]+)(?=\s*,|\s*$)/g) || line.split(',');
            if (cols.length > titleIdx) {
              const rawTitle = cols[titleIdx]?.replace(/^["']|["']$/g, '').trim().slice(0, 200);
              if (!rawTitle) continue;

              const rawYear = yearIdx !== -1 ? parseInt(cols[yearIdx]?.replace(/\D/g, '') || '0', 10) : 0;
              const rawRating = ratingIdx !== -1 ? parseFloat(cols[ratingIdx]?.replace(/[^0-9.]/g, '') || '0') : 0;

              const generatedId = Math.abs(
                rawTitle.split('').reduce((acc, char) => (acc << 5) - acc + char.charCodeAt(0), 0)
              );

              importedList.push({
                id: generatedId,
                url: '',
                imdb_code: '',
                title: rawTitle,
                title_english: rawTitle,
                title_long: `${rawTitle} (${rawYear || ''})`,
                slug: rawTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
                year: rawYear || new Date().getFullYear(),
                rating: rawRating || 7.0,
                runtime: 110,
                genres: ['Drama', 'Featured'],
                summary: 'Imported from external watchlist.',
                description_full: 'Imported movie record from CSV.',
                yt_trailer_code: '',
                language: 'en',
                mpa_rating: 'PG-13',
                background_image: '',
                background_image_original: '',
                small_cover_image: '',
                medium_cover_image: '',
                large_cover_image: '',
                torrents: [],
                date_uploaded: new Date().toISOString(),
                date_uploaded_unix: Math.floor(Date.now() / 1000),
              });
            }
          }

          if (importedList.length > 0) {
            const existingTitles = new Set(watchlist.map((w) => w.title.toLowerCase().trim()));
            const fresh = importedList.filter((m) => !existingTitles.has(m.title.toLowerCase().trim()));
            const dupes = importedList.length - fresh.length;

            onImportWatchlist(fresh);
            showToast(
              dupes > 0
                ? `Imported ${fresh.length} films from CSV (${dupes} duplicates skipped).`
                : `Imported ${fresh.length} films from CSV.`
            );
          } else {
            showToast('Could not extract valid film rows from this CSV file.');
          }
        }
      } catch {
        showToast('Could not parse uploaded file. Please verify format.');
      }
    };
    reader.readAsText(file);
    if (e.target) e.target.value = '';
  };

  const sortedMovies = [...watchlist].sort((a, b) => {
    if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
    if (sortBy === 'year') return (b.year || 0) - (a.year || 0);
    if (sortBy === 'title') return a.title.localeCompare(b.title);
    return 0;
  });

  return (
    <section className="space-y-6" aria-labelledby="watchlist-heading">
      {/* Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl cv-btn-magnet font-semibold text-xs shadow-xl border border-emerald-400/40 animate-in slide-in-from-top-3 duration-200"
        >
          <Check className="w-4 h-4" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Container */}
      <header className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b cv-border">
        <div className="space-y-1">
          <h1 id="watchlist-heading" className="text-2xl sm:text-3xl font-bold font-display cv-text tracking-tight">
            My Watchlist
          </h1>
          <p className="text-xs sm:text-sm cv-text-muted tabular-nums">
            {watchlist.length} {watchlist.length === 1 ? 'film' : 'films'} saved locally · Import or export Letterboxd, CSV, or JSON
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-2" aria-label="Watchlist actions">
          <input
            id="watchlist-import-file"
            name="watchlistImportFile"
            aria-label="Import watchlist JSON or CSV file"
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            accept=".json,.csv"
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-9 flex items-center gap-1.5 px-3 cv-btn-secondary border rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            title="Import SPflix+ JSON backup or Letterboxd / IMDb CSV"
          >
            <Upload className="w-3.5 h-3.5" style={{ color: 'var(--cv-accent-text)' }} />
            <span>Import</span>
          </button>

          {watchlist.length > 0 && (
            <>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowShareMenu(!showShareMenu)}
                  aria-expanded={showShareMenu}
                  className="h-9 flex items-center gap-1.5 px-3 cv-nav-soft-active border rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                  title="Share or copy list for friends"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>Share</span>
                </button>

                {showShareMenu && (
                  <div className="absolute left-0 sm:left-auto sm:right-0 top-full mt-2 w-56 rounded-xl cv-surface-elevated border p-1.5 z-30 space-y-1 animate-in fade-in duration-150 shadow-xl">
                    <button
                      type="button"
                      onClick={handleCopyMarkdown}
                      className="w-full flex items-center gap-2 px-3 py-2 text-left rounded-lg text-xs cv-text-secondary hover:bg-[var(--cv-surface-hover)] hover:text-[var(--cv-text)] transition-colors cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" style={{ color: 'var(--cv-accent-text)' }} />
                      <div>
                        <div className="font-semibold">Copy as Markdown</div>
                        <div className="text-[11px] cv-text-muted">Great for Discord / Reddit</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyPlainText}
                      className="w-full flex items-center gap-2 px-3 py-2 text-left rounded-lg text-xs cv-text-secondary hover:bg-[var(--cv-surface-hover)] hover:text-[var(--cv-text)] transition-colors cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 cv-rating" />
                      <div>
                        <div className="font-semibold">Copy as Plain Text</div>
                        <div className="text-[11px] cv-text-muted">Formatted text message</div>
                      </div>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleExportJson}
                className="h-9 flex items-center gap-1.5 px-3 cv-btn-secondary border rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                title="Backup full library with torrent hashes"
              >
                <FileJson className="w-3.5 h-3.5 cv-rating" />
                <span>JSON</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="h-9 flex items-center gap-1.5 px-3 cv-btn-secondary border rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                title="Export spreadsheet compatible with Excel and Letterboxd"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" style={{ color: 'var(--cv-success-soft-fg)' }} />
                <span>CSV</span>
              </button>

              <button
                type="button"
                onClick={onClearWatchlist}
                className="h-9 flex items-center gap-1.5 px-3 cv-btn-secondary border hover:bg-[var(--cv-error-soft-bg)] hover:text-[var(--cv-error-soft-fg)] hover:border-[var(--cv-error-border)] rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                title="Clear all saved movies"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            </>
          )}
        </nav>
      </header>

      {watchlist.length > 1 && (
        <nav className="flex flex-wrap items-center gap-4 text-xs" aria-label="Sorting">
          <span className="cv-text-muted font-medium">Sort by</span>
          <div className="flex flex-wrap items-center gap-4">
            {[
              { id: 'added', label: 'Recently added' },
              { id: 'rating', label: 'Top rated' },
              { id: 'year', label: 'Release year' },
              { id: 'title', label: 'Alphabetical' },
            ].map((opt) => {
              const active = sortBy === opt.id;
              return (
                <button
                  type="button"
                  key={opt.id}
                  onClick={() => setSortBy(opt.id as any)}
                  aria-pressed={active}
                  className={`pb-1 border-b-2 text-xs transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'font-semibold cv-text border-[var(--cv-brand)]'
                      : 'font-medium cv-text-muted hover:text-[var(--cv-text)] border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {watchlist.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4 lg:gap-5">
          {sortedMovies.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              onSelect={onSelectMovie}
              onPlayTrailer={onPlayTrailer}
              onCopyMagnet={onCopyMagnet}
              isWatchlisted={true}
              onToggleWatchlist={onToggleWatchlist}
            />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center flex flex-col items-center justify-center cv-card border border-dashed rounded-xl p-8 space-y-4">
          <div className="w-12 h-12 rounded-xl cv-surface-muted border flex items-center justify-center cv-text-muted">
            <Film className="w-6 h-6" />
          </div>
          <div className="space-y-1 max-w-sm">
            <h2 className="text-lg font-display font-bold cv-text">Your watchlist is empty</h2>
            <p className="text-xs sm:text-sm cv-text-muted">
              Save films from the catalog for quick access, or import your saved watchlist from Letterboxd or CSV.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            {onExploreCatalog && (
              <button
                type="button"
                onClick={onExploreCatalog}
                className="h-10 px-5 cv-btn-primary rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                Explore Catalog
              </button>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-10 flex items-center gap-1.5 px-4 cv-btn-secondary border rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" style={{ color: 'var(--cv-accent-text)' }} />
              <span>Import Backup</span>
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
