import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeftRight, Film, Download, Check } from 'lucide-react';
import { Movie, buildMagnetLink } from '../types';
import { getMoviePath } from '../utils/seo';
import { handleBrandedMagnetDownload } from '../utils/downloadPack';
import { getPosterCandidates, CINEVAULT_POSTER_FALLBACK } from '../utils/imageFallback';
import { BookmarkPlusIcon, BookmarkIcon, PlayIcon, CopyIcon } from './ActionIcons';
import { useMovieComparison } from '../context/MovieComparisonContext';
import { TorrentSwarmHealthBadge } from './TorrentSwarmHealthBadge';
import { useIntersectionLazyLoad } from '../hooks/useIntersectionLazyLoad';

interface MovieCardProps {
  movie: Movie;
  priority?: boolean;
  onSelect: (movie: Movie) => void;
  onPlayTrailer?: (ytCode: string, title: string) => void;
  onCopyMagnet: (magnetUrl: string, title: string) => void;
  isWatchlisted: boolean;
  onToggleWatchlist: (movie: Movie) => void;
}

const MovieCardInner: React.FC<MovieCardProps> = ({
  movie,
  priority = false,
  onSelect,
  onPlayTrailer,
  onCopyMagnet,
  isWatchlisted,
  onToggleWatchlist,
}) => {
  const [cardRef, isObservedVisible] = useIntersectionLazyLoad<HTMLElement>({
    rootMargin: '280px 0px 280px 0px',
  });
  const isVisible = priority || isObservedVisible;
  const [isLoaded, setIsLoaded] = useState(false);
  const posterCandidates = useMemo(
    () => getPosterCandidates(movie, 'medium'),
    [
      movie.id,
      movie.imdb_code,
      movie.title,
      movie.title_english,
      movie.year,
      movie.medium_cover_image,
      movie.large_cover_image,
      movie.small_cover_image,
    ]
  );
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [hasAllFailed, setHasAllFailed] = useState(false);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  const { addToComparison, removeFromComparison, isInComparison } = useMovieComparison();
  const isCompared = isInComparison(movie.id);

  useEffect(() => {
    setCandidateIndex(0);
    setHasAllFailed(false);
    setIsLoaded(false);
  }, [movie.id]);

  const handleImageError = () => {
    setIsLoaded(false);
    if (candidateIndex + 1 < posterCandidates.length) {
      setCandidateIndex((prev) => prev + 1);
    } else {
      setHasAllFailed(true);
    }
  };

  const currentPosterSrc = posterCandidates[candidateIndex] || CINEVAULT_POSTER_FALLBACK;

  const torrents = movie.torrents || [];
  const torrentCount = torrents.length;
  const qualities: string[] = Array.from(new Set(torrents.map((t) => t.quality).filter(Boolean)));
  const has4k = qualities.some((q) => typeof q === 'string' && q.includes('2160p'));
  const has1080 = qualities.some((q) => typeof q === 'string' && q.includes('1080p'));
  const has3d = qualities.some((q) => typeof q === 'string' && q.includes('3D'));

  const primaryTorrent = torrents[0];
  const moviePath = getMoviePath(movie);

  const handleCopyPrimaryMagnet = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!primaryTorrent) return;
    const magnetUrl = buildMagnetLink(primaryTorrent.hash, movie.title_long || movie.title);
    onCopyMagnet(magnetUrl, `${movie.title} (${primaryTorrent.quality})`);
    setCopiedHash(primaryTorrent.hash);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  const handleToggleWatchlistClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onToggleWatchlist(movie);
  };

  const handleToggleComparisonClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isCompared) {
      removeFromComparison(movie.id);
    } else {
      addToComparison(movie);
    }
  };

  const handleTrailerClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (movie.yt_trailer_code && onPlayTrailer) {
      onPlayTrailer(movie.yt_trailer_code, movie.title);
    }
  };

  const handleCardClick = (e: React.MouseEvent) => {
    if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
      e.preventDefault();
      onSelect(movie);
    }
  };

  const qualityLabel = has4k ? '4K' : has3d ? '3D' : has1080 ? '1080p' : primaryTorrent?.quality || null;

  return (
    <article
      ref={cardRef}
      onClick={handleCardClick}
      className="movie-card-contain group relative cv-card-interactive border rounded-xl overflow-hidden cursor-pointer hover:shadow-xl transition-[transform,box-shadow,border-color] duration-200 flex flex-col text-inherit select-none"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-neutral-950">
        {/* Shimmer skeleton while loading */}
        {!isLoaded && !hasAllFailed && (
          <div
            aria-hidden="true"
            className="absolute inset-0 skeleton-shimmer z-0 flex items-center justify-center pointer-events-none"
          >
            <Film className="w-5 h-5 cv-text-muted opacity-50" />
          </div>
        )}

        {!hasAllFailed ? (
          isVisible ? (
            <img
              key={`poster-${movie.id}-${candidateIndex}`}
              ref={(imgEl) => {
                if (imgEl && imgEl.complete && imgEl.naturalWidth > 0 && !isLoaded) {
                  setIsLoaded(true);
                }
              }}
              src={currentPosterSrc}
              alt={`${movie.title} (${movie.year}) Poster`}
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : 'auto'}
              decoding="async"
              width="240"
              height="360"
              referrerPolicy="no-referrer"
              onLoad={() => setIsLoaded(true)}
              onError={handleImageError}
              className={`relative z-[1] w-full h-full object-cover transition-[transform,opacity] duration-300 ease-out group-hover:scale-[1.04] ${
                isLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ) : null
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-neutral-900 text-neutral-300 gap-2">
            <Film className="w-6 h-6 text-neutral-500" aria-hidden="true" />
            <span className="text-xs font-semibold text-neutral-200 line-clamp-2">{movie.title}</span>
          </div>
        )}

        {/* Quiet Top Overlay: single quality mark + quick save/compare */}
        <div className="absolute top-2 inset-x-2 flex items-start justify-between z-10 pointer-events-none">
          {qualityLabel ? (
            <span
              className={`poster-badge px-1.5 py-0.5 text-[10px] font-bold tracking-wide rounded-md ${
                has4k
                  ? 'bg-rose-600 text-white'
                  : 'bg-black/80 text-neutral-100 border border-white/15'
              }`}
            >
              {qualityLabel}
            </span>
          ) : (
            <span />
          )}

          <div
            className={`flex items-center gap-1 pointer-events-auto transition-opacity duration-200 ${
              isCompared || isWatchlisted ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={handleToggleComparisonClick}
              className={`w-7 h-7 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                isCompared
                  ? 'bg-amber-400 text-slate-950 border-amber-300'
                  : 'bg-black/80 text-neutral-200 hover:text-white hover:bg-black border-white/15'
              }`}
              title={isCompared ? 'Remove from comparison' : 'Compare movie'}
              aria-label={isCompared ? 'Remove from comparison' : 'Compare movie'}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleToggleWatchlistClick}
              className={`w-7 h-7 rounded-md border flex items-center justify-center transition-colors cursor-pointer ${
                isWatchlisted
                  ? 'cv-btn-primary border-transparent'
                  : 'bg-black/80 text-neutral-200 hover:text-white hover:bg-black border-white/15'
              }`}
              title={isWatchlisted ? 'Remove from Watchlist' : 'Add to Watchlist'}
              aria-label={isWatchlisted ? 'Remove from Watchlist' : 'Add to Watchlist'}
            >
              {isWatchlisted ? <BookmarkIcon size={14} /> : <BookmarkPlusIcon size={14} />}
            </button>
          </div>
        </div>

        {/* Hover Actions Scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-2.5 gap-1.5 z-10">
          <div className="flex items-center gap-1.5">
            <span className="flex-1 h-8 flex items-center justify-center bg-white text-neutral-950 font-semibold text-xs rounded-lg">
              Details
            </span>

            {movie.yt_trailer_code && (
              <button
                type="button"
                onClick={handleTrailerClick}
                className="cv-btn-playback w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title="Watch Trailer"
                aria-label="Watch Trailer"
              >
                <PlayIcon size={14} />
              </button>
            )}
          </div>

          {primaryTorrent && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleBrandedMagnetDownload(movie, primaryTorrent, {
                    onStart: () => {
                      onCopyMagnet(
                        buildMagnetLink(primaryTorrent.hash, movie.title_long || movie.title),
                        `${movie.title} (${primaryTorrent.quality}) — Starting Download & SPflix+ Info`
                      );
                    },
                  });
                }}
                className="cv-btn-magnet flex-1 h-8 flex items-center justify-center gap-1.5 px-2 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                title={`Download ${primaryTorrent.quality} magnet`}
              >
                <Download className="w-3 h-3 shrink-0" />
                <span>{primaryTorrent.quality}</span>
              </button>

              <button
                type="button"
                onClick={handleCopyPrimaryMagnet}
                className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  copiedHash === primaryTorrent.hash
                    ? 'cv-btn-magnet border-emerald-400'
                    : 'bg-black/80 hover:bg-black text-neutral-100 border-white/20'
                }`}
                title={copiedHash === primaryTorrent.hash ? 'Copied Magnet Link' : 'Copy Magnet Link'}
                aria-label={copiedHash === primaryTorrent.hash ? 'Copied Magnet Link' : 'Copy Magnet Link'}
              >
                {copiedHash === primaryTorrent.hash ? <Check size={14} /> : <CopyIcon size={14} />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Clean Unboxed Card Metadata */}
      <div className="p-2.5 sm:p-3 flex-1 flex flex-col justify-between gap-2 min-w-0">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center justify-between gap-2 text-[11px] cv-text-muted tabular-nums">
            <span>{movie.year || 'N/A'}</span>
            <span className="cv-rating font-semibold">
              {movie.rating ? `★ ${movie.rating.toFixed(1)}` : 'NR'}
            </span>
          </div>

          <h3 className="font-display font-semibold text-[13px] sm:text-sm cv-text cv-group-hover-accent transition-colors line-clamp-1 leading-snug">
            <a
              href={moviePath}
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
                  e.preventDefault();
                  onSelect(movie);
                }
              }}
              className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 rounded-sm"
            >
              {movie.title}
            </a>
          </h3>

          <p className="text-[11px] cv-text-muted truncate">
            {movie.genres?.slice(0, 2).join(' · ') || 'Feature'}
          </p>
        </div>

        <div className="pt-2 border-t cv-border-subtle flex items-center justify-between gap-1.5 text-[10px] sm:text-[11px] cv-text-muted select-none min-w-0">
          <span className="truncate tabular-nums min-w-0">
            {torrentCount > 0
              ? [torrentCount > 1 ? `${torrentCount} opts` : primaryTorrent?.quality, primaryTorrent?.size]
                  .filter(Boolean)
                  .join(' · ')
              : 'Streaming'}
          </span>

          {primaryTorrent ? (
            <div className="shrink-0">
              <TorrentSwarmHealthBadge
                seeds={primaryTorrent.seeds}
                peers={primaryTorrent.peers}
                compact={true}
              />
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
};

export const MovieCard = React.memo(MovieCardInner);
