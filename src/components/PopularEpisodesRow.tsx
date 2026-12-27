import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, ChevronRight, Tv, Check } from 'lucide-react';
import { EztvTorrent, TvShowInfo } from '../types';
import {
  fetchEztvTorrents,
  getCachedEztvTorrents,
  extractShowTitleAndYear,
  parseQualityFromEztv,
  parseSeasonRangeFromEztv,
  formatEztvBytes,
  formatEztvDate,
  getSeriesPath,
} from '../services/eztvApi';
import { getSeriesPosterCandidates, CINEVAULT_POSTER_FALLBACK } from '../utils/imageFallback';
import { CopyIcon } from './ActionIcons';
import { useIntersectionLazyLoad } from '../hooks/useIntersectionLazyLoad';

interface PopularEpisodesRowProps {
  onSelectSeries: (params: { imdb?: string; title?: string; torrent?: EztvTorrent; show?: TvShowInfo }) => void;
  onCopyMagnet: (magnetUrl: string, title: string) => void;
  onViewAll: () => void;
}

function formatRelativeUpload(unixTimestamp: number): string {
  if (!unixTimestamp) return 'Recent';
  const diffSec = Math.max(0, Math.floor(Date.now() / 1000) - unixTimestamp);
  if (diffSec < 3600) {
    const mins = Math.max(1, Math.floor(diffSec / 60));
    return `${mins}m ago`;
  }
  if (diffSec < 86400) {
    return `${Math.floor(diffSec / 3600)}h ago`;
  }
  if (diffSec < 86400 * 7) {
    return `${Math.floor(diffSec / 86400)}d ago`;
  }
  return formatEztvDate(unixTimestamp);
}

function formatSeedCount(seeds: number): string {
  if (seeds >= 1000) {
    return `${(seeds / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(seeds);
}

function getEpisodeBadge(torrent: EztvTorrent): string {
  const sNum = parseInt(String(torrent.season || '0'), 10);
  const eNum = parseInt(String(torrent.episode || '0'), 10);
  if (sNum > 0 && eNum > 0) {
    return `S${String(sNum).padStart(2, '0')}E${String(eNum).padStart(2, '0')}`;
  }
  const range = parseSeasonRangeFromEztv(torrent);
  if (range) {
    return `S${String(range[0]).padStart(2, '0')}–S${String(range[1]).padStart(2, '0')}`;
  }
  if (sNum > 0) {
    return `Season ${sNum}`;
  }
  return 'New';
}

function selectPopularRecentEpisodes(torrents: EztvTorrent[], maxItems = 16): EztvTorrent[] {
  if (!Array.isArray(torrents) || torrents.length === 0) return [];

  const singleEpisodes = torrents.filter((t) => {
    const s = parseInt(String(t.season || '0'), 10);
    const e = parseInt(String(t.episode || '0'), 10);
    return s > 0 && e > 0;
  });

  const pool = singleEpisodes.length >= 6 ? singleEpisodes : torrents;

  // Rank recently uploaded episodes by active download demand (seeds weighted + peers)
  const ranked = [...pool].sort((a, b) => {
    const scoreA = Number(a.seeds || 0) * 2 + Number(a.peers || 0);
    const scoreB = Number(b.seeds || 0) * 2 + Number(b.peers || 0);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return Number(b.date_released_unix || 0) - Number(a.date_released_unix || 0);
  });

  // Keep the hottest recent upload per show for carousel variety
  const seenShows = new Set<string>();
  const picked: EztvTorrent[] = [];
  for (const item of ranked) {
    const imdbKey = item.imdb_id && item.imdb_id !== '0' ? `imdb:${item.imdb_id}` : '';
    const { title } = extractShowTitleAndYear(item.title);
    const titleKey = `title:${(item.clean_title || title || item.title).toLowerCase().trim()}`;
    const showKey = imdbKey || titleKey;
    if (seenShows.has(showKey)) continue;
    seenShows.add(showKey);
    picked.push(item);
    if (picked.length >= maxItems) break;
  }

  return picked;
}

interface PopularEpisodeCardProps {
  torrent: EztvTorrent;
  onSelectSeries: (params: { imdb?: string; title?: string; torrent?: EztvTorrent }) => void;
  onCopyMagnet: (magnetUrl: string, title: string) => void;
}

const PopularEpisodeCard: React.FC<PopularEpisodeCardProps> = ({
  torrent,
  onSelectSeries,
  onCopyMagnet,
}) => {
  const [cardRef, isVisible] = useIntersectionLazyLoad<HTMLElement>({
    rootMargin: '250px 0px 250px 0px',
  });
  const [isLoaded, setIsLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  const { title: showTitle, year: showYear } = useMemo(
    () => extractShowTitleAndYear(torrent.title),
    [torrent.title]
  );
  const cleanTitle = (torrent.clean_title || showTitle || torrent.title).trim();
  const imdbParam = torrent.imdb_id && torrent.imdb_id !== '0' ? `tt${torrent.imdb_id}` : '';
  const { quality } = useMemo(
    () => parseQualityFromEztv(torrent.title, torrent.filename),
    [torrent.title, torrent.filename]
  );
  const episodeBadge = useMemo(() => getEpisodeBadge(torrent), [torrent]);
  const seeds = Number(torrent.seeds || 0);

  const posterCandidates = useMemo(
    () =>
      getSeriesPosterCandidates({
        name: cleanTitle,
        imdb_code: imdbParam,
        imdb_id: torrent.imdb_id,
        year: showYear,
        poster_url: torrent.poster_url,
      }),
    [cleanTitle, imdbParam, torrent.imdb_id, showYear, torrent.poster_url]
  );

  const [candidateIndex, setCandidateIndex] = useState(0);
  const [hasAllFailed, setHasAllFailed] = useState(false);

  useEffect(() => {
    setCandidateIndex(0);
    setHasAllFailed(false);
    setIsLoaded(false);
  }, [torrent.id, torrent.hash]);

  const handleImageError = () => {
    setIsLoaded(false);
    if (candidateIndex + 1 < posterCandidates.length) {
      setCandidateIndex((prev) => prev + 1);
    } else {
      setHasAllFailed(true);
    }
  };

  const currentPosterSrc = posterCandidates[candidateIndex] || CINEVAULT_POSTER_FALLBACK;
  const seriesHref = getSeriesPath({ name: cleanTitle, imdb_code: imdbParam, imdb_id: torrent.imdb_id });

  const handleOpen = (e: React.MouseEvent) => {
    if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
      e.preventDefault();
      onSelectSeries({ imdb: imdbParam || undefined, title: cleanTitle, torrent });
    }
  };

  const handleCopy = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!torrent.magnet_url) return;
    onCopyMagnet(torrent.magnet_url, `${cleanTitle} ${episodeBadge} (${quality})`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <article
      ref={cardRef}
      onClick={handleOpen}
      className="movie-card-contain group relative shrink-0 w-[44vw] max-w-[176px] sm:w-44 sm:max-w-none md:w-48 snap-start rounded-xl overflow-hidden cv-card-interactive border hover:shadow-xl transition-[transform,box-shadow,border-color] duration-200 flex flex-col cursor-pointer text-inherit select-none"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-neutral-950">
        {!isLoaded && !hasAllFailed && (
          <div
            aria-hidden="true"
            className="absolute inset-0 skeleton-shimmer z-0 flex items-center justify-center pointer-events-none"
          >
            <Tv className="w-4 h-4 cv-text-muted opacity-50" />
          </div>
        )}

        {!hasAllFailed ? (
          isVisible ? (
            <img
              key={`ep-poster-${torrent.id}-${candidateIndex}`}
              ref={(imgEl) => {
                if (imgEl && imgEl.complete && imgEl.naturalWidth > 0 && !isLoaded) {
                  setIsLoaded(true);
                }
              }}
              src={currentPosterSrc}
              alt={`${cleanTitle} ${episodeBadge} Poster`}
              width="192"
              height="288"
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              onLoad={() => setIsLoaded(true)}
              onError={handleImageError}
              className={`relative z-[1] w-full h-full object-cover transition-[transform,opacity] duration-300 ease-out group-hover:scale-[1.04] ${
                isLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : null
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center bg-neutral-900 text-neutral-300 gap-1.5">
            <Tv className="w-5 h-5 text-neutral-500" aria-hidden="true" />
            <span className="text-xs font-semibold text-neutral-200 line-clamp-2">{cleanTitle}</span>
          </div>
        )}

        {quality && (
          <span className="poster-badge absolute top-2 left-2 z-10 px-1.5 py-0.5 rounded-md bg-black/80 border border-white/15 text-[10px] font-bold text-neutral-100 pointer-events-none">
            {quality}
          </span>
        )}

        {/* Bottom scrim for hover actions */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-2.5 z-10">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleOpen}
              className="cv-btn-playback flex-1 h-8 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
              aria-label={`View ${cleanTitle} episodes`}
            >
              <span>Episodes</span>
            </button>

            {torrent.magnet_url && (
              <button
                type="button"
                onClick={handleCopy}
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  copied
                    ? 'cv-btn-magnet border-emerald-400'
                    : 'bg-black/80 hover:bg-black border-white/20 text-white'
                }`}
                title={copied ? 'Copied Magnet Link' : 'Copy Magnet Link'}
                aria-label={copied ? 'Copied Magnet Link' : 'Copy Magnet Link'}
              >
                {copied ? <Check size={14} /> : <CopyIcon size={14} />}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="p-2.5 flex-1 flex flex-col justify-between gap-1">
        <div className="flex items-center justify-between gap-1.5 text-[11px] cv-text-muted tabular-nums font-mono">
          <span className="font-semibold cv-text-secondary truncate">{episodeBadge}</span>
          {seeds > 0 && (
            <span className="cv-rating font-semibold shrink-0">{formatSeedCount(seeds)} seeds</span>
          )}
        </div>
        <h3 className="text-xs sm:text-sm font-semibold cv-text cv-group-hover-accent line-clamp-1 transition-colors">
          <a href={seriesHref} onClick={handleOpen} className="hover:underline">
            {cleanTitle}
          </a>
        </h3>
        <span className="text-[11px] cv-text-muted truncate tabular-nums">
          {formatEztvBytes(torrent.size_bytes)} · {formatRelativeUpload(torrent.date_released_unix)}
        </span>
      </div>
    </article>
  );
};

const MemoizedPopularEpisodeCard = React.memo(PopularEpisodeCard);

export const PopularEpisodesRow: React.FC<PopularEpisodesRowProps> = ({
  onSelectSeries,
  onCopyMagnet,
  onViewAll,
}) => {
  const [sectionVisRef, isNearViewport] = useIntersectionLazyLoad<HTMLElement>({
    rootMargin: '450px 0px 450px 0px',
  });
  const rowRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const hasFetchedRef = useRef(false);

  const cachedInitial = useMemo(() => {
    const cached = getCachedEztvTorrents({ page: 1, limit: 100 });
    return cached?.torrents ? selectPopularRecentEpisodes(cached.torrents, 16) : [];
  }, []);

  const [episodes, setEpisodes] = useState<EztvTorrent[]>(cachedInitial);
  const [isLoading, setIsLoading] = useState<boolean>(cachedInitial.length === 0);

  useEffect(() => {
    if (!isNearViewport || hasFetchedRef.current) return;
    hasFetchedRef.current = true;

    let cancelled = false;
    if (episodes.length === 0) {
      setIsLoading(true);
    }

    fetchEztvTorrents({ page: 1, limit: 100 })
      .then((res) => {
        if (cancelled) return;
        const picked = selectPopularRecentEpisodes(res.torrents || [], 16);
        setEpisodes(picked);
      })
      .catch(() => {
        if (cancelled) return;
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isNearViewport]);

  const checkScrollBounds = useCallback(() => {
    if (rowRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = rowRef.current;
      setCanScrollLeft(scrollLeft > 8);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 8);
    }
  }, []);

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;
    checkScrollBounds();
    el.addEventListener('scroll', checkScrollBounds, { passive: true });
    window.addEventListener('resize', checkScrollBounds, { passive: true });
    return () => {
      el.removeEventListener('scroll', checkScrollBounds);
      window.removeEventListener('resize', checkScrollBounds);
    };
  }, [episodes, checkScrollBounds]);

  if (!isLoading && episodes.length === 0 && hasFetchedRef.current) return null;

  const scroll = (direction: 'left' | 'right') => {
    if (rowRef.current) {
      const step = Math.max(280, rowRef.current.clientWidth * 0.75);
      rowRef.current.scrollBy({ left: direction === 'left' ? -step : step, behavior: 'smooth' });
    }
  };

  return (
    <section
      ref={sectionVisRef}
      className="movie-section-contain space-y-4 my-8"
      aria-labelledby="popular-episodes-heading"
    >
      <div className="flex items-end justify-between gap-4 pb-2 border-b cv-border-subtle">
        <div className="space-y-0.5 min-w-0">
          <h2 id="popular-episodes-heading" className="font-display text-lg sm:text-xl font-bold cv-text tracking-tight">
            Popular Recent Episodes
          </h2>
          <p className="text-xs cv-text-muted truncate">
            Most actively downloaded episodes from recent uploads
          </p>
        </div>

        <nav aria-label="Popular Recent Episodes controls" className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onViewAll}
            className="text-xs font-medium cv-text-muted hover:text-[var(--cv-text)] px-2.5 h-8 rounded-lg hover:bg-[var(--cv-surface-muted)] transition-colors cursor-pointer whitespace-nowrap mr-1"
          >
            View all
          </button>
          <button
            type="button"
            onClick={() => scroll('left')}
            disabled={!canScrollLeft}
            className="hidden sm:flex w-8 h-8 items-center justify-center cv-text-muted hover:text-[var(--cv-text)] disabled:opacity-30 disabled:cursor-not-allowed rounded-lg hover:bg-[var(--cv-surface-muted)] transition-colors cursor-pointer"
            aria-label="Scroll left"
            title="Scroll left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scroll('right')}
            disabled={!canScrollRight}
            className="hidden sm:flex w-8 h-8 items-center justify-center cv-text-muted hover:text-[var(--cv-text)] disabled:opacity-30 disabled:cursor-not-allowed rounded-lg hover:bg-[var(--cv-surface-muted)] transition-colors cursor-pointer"
            aria-label="Scroll right"
            title="Scroll right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </nav>
      </div>

      <div
        ref={rowRef}
        className="flex items-stretch gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory -mx-4 px-4 sm:mx-0 sm:px-0 no-scrollbar"
      >
        {isLoading ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div
              key={`ep-skeleton-${i}`}
              className="movie-card-contain shrink-0 w-[44vw] max-w-[176px] sm:w-44 sm:max-w-none md:w-48 snap-start rounded-xl overflow-hidden cv-card border flex flex-col select-none"
            >
              <div className="aspect-[2/3] w-full skeleton-shimmer" />
              <div className="p-2.5 space-y-1.5">
                <div className="h-3 w-16 rounded skeleton-shimmer" />
                <div className="h-4 w-4/5 rounded skeleton-shimmer" />
                <div className="h-3 w-20 rounded skeleton-shimmer" />
              </div>
            </div>
          ))
        ) : (
          episodes.map((torrent) => (
            <MemoizedPopularEpisodeCard
              key={`pop-ep-${torrent.id || torrent.hash}`}
              torrent={torrent}
              onSelectSeries={onSelectSeries}
              onCopyMagnet={onCopyMagnet}
            />
          ))
        )}
      </div>
    </section>
  );
};
