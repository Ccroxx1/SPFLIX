import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { Movie, buildMagnetLink } from '../types';
import { getMoviePath } from '../utils/seo';
import { handleBrandedMagnetDownload } from '../utils/downloadPack';
import {
  getBackdropCandidates,
  getPosterCandidates,
  CINEVAULT_BACKDROP_FALLBACK,
  CINEVAULT_POSTER_FALLBACK
} from '../utils/imageFallback';
import { BookmarkPlusIcon, BookmarkIcon, PlayIcon, CopyIcon } from './ActionIcons';
import { ChevronLeft, ChevronRight, Shuffle, Check, Download, Pause, Play, Film } from 'lucide-react';
import { getGenreHeroConfig, getHeroMoviesForGenre } from '../data/genreBanners';

interface FeaturedHeroProps {
  movies: Movie[];
  genreMovies?: Movie[];
  selectedGenre?: string;
  onSelectGenre?: (genre: string) => void;
  onSelectMovie: (movie: Movie) => void;
  onPlayTrailer: (ytCode: string, title: string) => void;
  onCopyMagnet: (magnetUrl: string, title: string) => void;
  isWatchlisted: (movieId: number) => boolean;
  onToggleWatchlist: (movie: Movie) => void;
  onRefreshHero?: () => void;
}

type CurationMode = 'all' | 'trending' | 'topRated' | 'scifi' | 'action';

interface CurationOption {
  id: CurationMode;
  label: string;
}

const CURATION_OPTIONS: CurationOption[] = [
  { id: 'all', label: 'Featured' },
  { id: 'trending', label: 'Trending' },
  { id: 'topRated', label: 'Top Rated' },
  { id: 'scifi', label: 'Sci-Fi' },
  { id: 'action', label: 'Action' }
];

const HERO_FEATURED_GENRES = [
  'All',
  'Action',
  'Sci-Fi',
  'Animation',
  'Horror',
  'Comedy',
  'Drama',
  'Adventure',
  'Crime',
  'Mystery',
  'Fantasy',
  'Thriller',
  'Romance'
];

const SLIDE_DURATION_MS = 12000;

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function formatRuntime(minutes?: number): string | null {
  if (!minutes || minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatSlideNumber(num: number): string {
  return String(num).padStart(2, '0');
}

interface UpNextPosterProps {
  movie: Movie;
}

const UpNextPoster: React.FC<UpNextPosterProps> = ({ movie }) => {
  const candidates = useMemo(() => getPosterCandidates(movie, 'medium'), [movie]);
  const [idx, setIdx] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setIdx(0);
    setFailed(false);
  }, [movie.id]);

  const src = candidates[idx] || CINEVAULT_POSTER_FALLBACK;

  if (failed) {
    return (
      <div className="w-11 h-[62px] rounded-md bg-white/10 border border-white/10 flex items-center justify-center shrink-0">
        <Film size={15} className="text-neutral-400" aria-hidden="true" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={movie.title}
      width="44"
      height="62"
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => {
        if (idx + 1 < candidates.length) {
          setIdx((prev) => prev + 1);
        } else {
          setFailed(true);
        }
      }}
      className="w-11 h-[62px] object-cover rounded-md bg-neutral-900 shrink-0"
    />
  );
};

export const FeaturedHero: React.FC<FeaturedHeroProps> = ({
  movies,
  genreMovies = [],
  selectedGenre = 'All',
  onSelectGenre,
  onSelectMovie,
  onPlayTrailer,
  onCopyMagnet,
  isWatchlisted,
  onToggleWatchlist,
  onRefreshHero
}) => {
  const [curationMode, setCurationMode] = useState<CurationMode>('all');
  const [activeQueue, setActiveQueue] = useState<Movie[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedTorrentIdx, setSelectedTorrentIdx] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [progressCycleKey, setProgressCycleKey] = useState(0);
  const [backdropIndex, setBackdropIndex] = useState(0);
  const [prevBackdropSrc, setPrevBackdropSrc] = useState<string | null>(null);
  const [isBackdropLoaded, setIsBackdropLoaded] = useState(true);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const touchStartXRef = useRef<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remainingMsRef = useRef<number>(SLIDE_DURATION_MS);
  const startedAtRef = useRef<number>(Date.now());
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeBackdropRef = useRef<string | null>(null);
  const backdropImgRef = useRef<HTMLImageElement | null>(null);

  const activeGenre = selectedGenre || 'All';
  const isSpecificGenre = activeGenre.toLowerCase() !== 'all';
  const genreConfig = useMemo(() => getGenreHeroConfig(activeGenre), [activeGenre]);
  const siblingGenres = useMemo(
    () =>
      HERO_FEATURED_GENRES.filter((g) => g !== 'All' && g.toLowerCase() !== activeGenre.toLowerCase()).slice(0, 4),
    [activeGenre]
  );
  const lastSelectionKeyRef = useRef<string>(`${activeGenre}::${curationMode}`);

  // Respect user reduced-motion preference
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPrefersReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  const isPaused = isHovered || isManuallyPaused || prefersReducedMotion;

  // Populate active spotlight queue whenever genre, curation, or catalog changes
  useEffect(() => {
    let pool: Movie[] = [];

    if (isSpecificGenre) {
      pool = getHeroMoviesForGenre(activeGenre, genreMovies, movies);
    } else {
      const basePool = movies.length > 0 ? movies : genreMovies;
      if (curationMode === 'trending') {
        pool = [...basePool].sort((a, b) => (b.download_count || 0) - (a.download_count || 0));
      } else if (curationMode === 'topRated') {
        pool = basePool.filter((m) => (m.rating || 0) >= 7.8);
        if (pool.length < 5) {
          pool = [...basePool].sort((a, b) => (b.rating || 0) - (a.rating || 0));
        }
      } else if (curationMode === 'scifi') {
        pool = basePool.filter((m) =>
          m.genres?.some((g) => ['Sci-Fi', 'Fantasy', 'Adventure'].includes(g))
        );
        if (pool.length < 5) pool = basePool;
      } else if (curationMode === 'action') {
        pool = basePool.filter((m) =>
          m.genres?.some((g) => ['Action', 'Thriller', 'Crime'].includes(g))
        );
        if (pool.length < 5) pool = basePool;
      } else {
        pool = basePool;
      }
    }

    if (pool.length === 0) {
      pool = getHeroMoviesForGenre(activeGenre, [], movies);
    }

    const selectionKey = `${activeGenre}::${curationMode}`;
    const selectionChanged = lastSelectionKeyRef.current !== selectionKey;
    lastSelectionKeyRef.current = selectionKey;

    setActiveQueue((prevQueue) => {
      // Pin active slide 0 during background hydration so the LCP image isn't aborted
      if (!selectionChanged && prevQueue.length > 0 && currentIndex === 0) {
        const pinnedSlide = prevQueue[0];
        const remainingLive = pool.filter((m) => m.id !== pinnedSlide.id);
        return [pinnedSlide, ...remainingLive];
      }

      if (pool.length > 2) {
        const topTitle = pool[0];
        const remainder = shuffleArray(pool.slice(1));
        return [topTitle, ...remainder];
      }
      return pool;
    });

    if (selectionChanged) {
      setCurrentIndex(0);
      setBackdropIndex(0);
      setSelectedTorrentIdx(0);
      remainingMsRef.current = SLIDE_DURATION_MS;
      setProgressCycleKey((k) => k + 1);
    }
  }, [activeGenre, isSpecificGenre, movies, genreMovies, curationMode]);

  const totalSlides = activeQueue.length;
  const currentMovie = activeQueue[currentIndex] || movies[0];

  const backdropCandidates = useMemo(
    () => (currentMovie ? getBackdropCandidates(currentMovie) : [CINEVAULT_BACKDROP_FALLBACK]),
    [currentMovie]
  );
  const currentBackdropSrc = backdropCandidates[backdropIndex] || CINEVAULT_BACKDROP_FALLBACK;

  // Crossfade transition between previous and incoming backdrop without unmounting container
  useEffect(() => {
    if (activeBackdropRef.current && activeBackdropRef.current !== currentBackdropSrc) {
      setPrevBackdropSrc(activeBackdropRef.current);
      const isAlreadyLoaded = Boolean(
        backdropImgRef.current?.complete && backdropImgRef.current?.naturalWidth > 0
      );
      setIsBackdropLoaded(isAlreadyLoaded);
    }
    activeBackdropRef.current = currentBackdropSrc;
  }, [currentBackdropSrc]);

  const goToSlide = useCallback(
    (nextIdx: number) => {
      if (totalSlides <= 1) return;
      const normalized = ((nextIdx % totalSlides) + totalSlides) % totalSlides;
      if (normalized === currentIndex) return;
      setCurrentIndex(normalized);
      setBackdropIndex(0);
      setSelectedTorrentIdx(0);
      remainingMsRef.current = SLIDE_DURATION_MS;
      startedAtRef.current = Date.now();
      setProgressCycleKey((k) => k + 1);
    },
    [totalSlides, currentIndex]
  );

  const handleNext = useCallback(() => {
    if (totalSlides <= 1) return;
    if (currentIndex >= totalSlides - 1) {
      setActiveQueue((current) => {
        const reshuffled = shuffleArray(current);
        if (reshuffled[0]?.id === current[currentIndex]?.id && reshuffled.length > 1) {
          [reshuffled[0], reshuffled[1]] = [reshuffled[1], reshuffled[0]];
        }
        return reshuffled;
      });
      setCurrentIndex(0);
      setBackdropIndex(0);
      setSelectedTorrentIdx(0);
      remainingMsRef.current = SLIDE_DURATION_MS;
      startedAtRef.current = Date.now();
      setProgressCycleKey((k) => k + 1);
      return;
    }
    goToSlide(currentIndex + 1);
  }, [totalSlides, currentIndex, goToSlide]);

  const handlePrev = useCallback(() => {
    if (totalSlides <= 1) return;
    goToSlide(currentIndex - 1);
  }, [totalSlides, currentIndex, goToSlide]);

  const showFeedback = useCallback((msg: string) => {
    setFeedbackMessage(msg);
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => setFeedbackMessage(null), 2200);
  }, []);

  const handleShuffle = useCallback(() => {
    if (activeQueue.length === 0) return;
    const freshShuffled = shuffleArray(activeQueue);
    if (freshShuffled[0]?.id === currentMovie?.id && freshShuffled.length > 1) {
      [freshShuffled[0], freshShuffled[1]] = [freshShuffled[1], freshShuffled[0]];
    }
    setActiveQueue(freshShuffled);
    setCurrentIndex(0);
    setBackdropIndex(0);
    setSelectedTorrentIdx(0);
    remainingMsRef.current = SLIDE_DURATION_MS;
    startedAtRef.current = Date.now();
    setProgressCycleKey((k) => k + 1);
    showFeedback(`Shuffled ${isSpecificGenre ? activeGenre : 'spotlight'} queue`);
    onRefreshHero?.();
  }, [activeQueue, currentMovie?.id, isSpecificGenre, activeGenre, showFeedback, onRefreshHero]);

  // True pause/resume autoplay timer that preserves remaining duration
  useEffect(() => {
    if (totalSlides <= 1) return;
    if (isPaused) {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
        const elapsed = Date.now() - startedAtRef.current;
        remainingMsRef.current = Math.max(400, remainingMsRef.current - elapsed);
      }
      return;
    }

    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      handleNext();
    }, remainingMsRef.current);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isPaused, totalSlides, handleNext, progressCycleKey]);

  // Preload next slide backdrop on idle (respecting data-saver mode)
  useEffect(() => {
    if (totalSlides <= 1 || typeof window === 'undefined') return;
    const navConn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (navConn?.saveData) return;

    const nextMovie = activeQueue[(currentIndex + 1) % totalSlides];
    if (!nextMovie) return;

    const preload = () => {
      const nextUrl = getBackdropCandidates(nextMovie)[0];
      if (nextUrl && !nextUrl.startsWith('data:')) {
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.src = nextUrl;
      }
    };

    if ('requestIdleCallback' in window) {
      const idleId = (window as unknown as { requestIdleCallback: (cb: () => void, opts?: { timeout: number }) => number }).requestIdleCallback(preload, { timeout: 1800 });
      return () => (window as unknown as { cancelIdleCallback?: (id: number) => void }).cancelIdleCallback?.(idleId);
    }
    const t = setTimeout(preload, 800);
    return () => clearTimeout(t);
  }, [currentIndex, activeQueue, totalSlides]);

  // Cleanup feedback timer on unmount
  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight') handleNext();
      else if (e.key === 'ArrowLeft') handlePrev();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleNext, handlePrev]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const diff = touchStartXRef.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) handleNext();
      else handlePrev();
    }
    touchStartXRef.current = null;
  };

  if (!currentMovie) return null;

  const torrents = currentMovie.torrents || [];
  const activeTorrent = torrents[selectedTorrentIdx] || torrents[0] || null;
  const runtimeLabel = formatRuntime(currentMovie.runtime);
  const upNextItems =
    totalSlides > 1
      ? Array.from({ length: Math.min(3, totalSlides - 1) }, (_, offset) => {
          const targetIdx = (currentIndex + offset + 1) % totalSlides;
          return { movie: activeQueue[targetIdx], index: targetIdx };
        })
      : [];

  const handleBackdropError = () => {
    if (backdropIndex + 1 < backdropCandidates.length) {
      setBackdropIndex((prev) => prev + 1);
    }
  };

  const handleCopyMagnet = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeTorrent) return;
    const magnetUrl = buildMagnetLink(activeTorrent.hash, currentMovie.title_long || currentMovie.title);
    onCopyMagnet(magnetUrl, `${currentMovie.title} (${activeTorrent.quality})`);
    setCopiedHash(activeTorrent.hash);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  const handleGenreClick = (genre: string) => {
    onSelectGenre?.(genre);
  };

  const showSegmentedBar = totalSlides > 1 && totalSlides <= 12;

  return (
    <section
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="hero-cinema-container relative w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl min-h-[420px] sm:min-h-[490px] lg:min-h-[540px] flex flex-col justify-between group select-none mb-6 sm:mb-8 [contain:layout_style]"
      aria-label={`${isSpecificGenre ? activeGenre : 'Featured'} Movies Spotlight`}
      aria-roledescription="carousel"
    >
      {/* Dual-Layer GPU Crossfade Backdrop */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-[#060608]">
        {prevBackdropSrc && prevBackdropSrc !== currentBackdropSrc && (
          <img
            src={prevBackdropSrc}
            alt=""
            aria-hidden="true"
            width="1920"
            height="1080"
            decoding="async"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-center sm:object-[center_20%] opacity-100 pointer-events-none"
          />
        )}
        <img
          ref={backdropImgRef}
          key={`spotlight-img-${currentBackdropSrc}`}
          src={currentBackdropSrc}
          alt={`${currentMovie.title} backdrop`}
          width="1920"
          height="1080"
          loading="eager"
          fetchPriority="high"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => setIsBackdropLoaded(true)}
          onError={handleBackdropError}
          className={`absolute inset-0 w-full h-full object-cover object-center sm:object-[center_20%] transition-opacity duration-500 ease-out pointer-events-none ${
            isBackdropLoaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* Measured Scrim Layers for Guaranteed Contrast Across Any Artwork */}
      <div className="absolute inset-0 z-10 hero-gradient-overlay-x pointer-events-none" />
      <div className="absolute inset-0 z-10 hero-gradient-overlay-y pointer-events-none" />

      {/* TOP BAR: Quiet Kicker & Minimal Underline Filter Tabs */}
      <div className="relative z-20 px-4 pt-4 pb-2 sm:px-8 sm:pt-6 flex flex-wrap items-center justify-between gap-x-4 sm:gap-x-6 gap-y-2">
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`text-xs font-semibold tracking-wide whitespace-nowrap ${genreConfig.themeColor.primaryText}`}
          >
            {genreConfig.badgeLabel}
          </span>
          {isSpecificGenre && (
            <>
              <span aria-hidden="true" className="text-white/25">·</span>
              <button
                type="button"
                onClick={() => handleGenreClick('All')}
                className="text-xs font-medium text-neutral-300 hover:text-white underline-offset-4 hover:underline transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded"
              >
                All genres
              </button>
            </>
          )}
          {feedbackMessage && (
            <span className="text-xs font-medium text-emerald-300 whitespace-nowrap animate-heroFadeIn">
              {feedbackMessage}
            </span>
          )}
        </div>

        <nav
          aria-label={isSpecificGenre ? 'Switch genre spotlight' : 'Spotlight curation mode'}
          className="flex items-center gap-4 sm:gap-5 overflow-x-auto no-scrollbar max-w-full"
        >
          {isSpecificGenre ? (
            <>
              <span className="text-xs font-semibold text-white pb-1.5 border-b-2 border-rose-500 whitespace-nowrap shrink-0">
                {activeGenre}
              </span>
              {siblingGenres.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleGenreClick(g)}
                  className="text-xs font-medium text-neutral-300 hover:text-white pb-1.5 border-b-2 border-transparent transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded-sm"
                >
                  {g}
                </button>
              ))}
            </>
          ) : (
            CURATION_OPTIONS.map((opt) => {
              const isActive = curationMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCurationMode(opt.id)}
                  aria-pressed={isActive}
                  className={`text-xs pb-1.5 border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded-sm ${
                    isActive
                      ? 'font-semibold text-white border-rose-500'
                      : 'font-medium text-neutral-300 hover:text-white border-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })
          )}
        </nav>
      </div>

      {/* MAIN EDITORIAL STAGE: Left Primary Story + Right Interactive Up Next Rail */}
      <div
        key={`spotlight-content-${currentMovie.id}`}
        className="relative z-20 px-4 sm:px-8 lg:px-10 pt-8 pb-5 sm:pt-14 sm:pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6 sm:gap-8 lg:gap-10 animate-heroFadeIn text-left"
      >
        {/* Left Column: Dominant Focal Anchor */}
        <div className="w-full max-w-2xl flex flex-col gap-3 sm:gap-3.5 min-w-0">
          {isSpecificGenre && (
            <p className={`text-xs font-medium ${genreConfig.themeColor.primaryText}`}>
              {genreConfig.headline}
            </p>
          )}

          {/* Unboxed Metadata Line */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-[13px] font-medium text-neutral-300">
            {currentMovie.rating > 0 && (
              <>
                <span className="text-amber-400 font-semibold tabular-nums">
                  ★ {currentMovie.rating.toFixed(1)}
                </span>
                <span aria-hidden="true" className="text-white/25">·</span>
              </>
            )}
            <span className="text-white font-semibold tabular-nums">{currentMovie.year}</span>
            {runtimeLabel && (
              <>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="tabular-nums">{runtimeLabel}</span>
              </>
            )}
            {currentMovie.mpa_rating && (
              <>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="text-neutral-400">{currentMovie.mpa_rating}</span>
              </>
            )}
            {activeTorrent?.quality && (
              <>
                <span aria-hidden="true" className="text-white/25">·</span>
                <span className="text-white font-semibold tabular-nums">{activeTorrent.quality}</span>
              </>
            )}
          </div>

          {/* Display Title */}
          <h2 className="font-display font-bold text-2xl sm:text-4xl lg:text-[3.25rem] text-white tracking-tight leading-[1.08] [text-wrap:balance]">
            <a
              href={getMoviePath(currentMovie)}
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
                  e.preventDefault();
                  onSelectMovie(currentMovie);
                }
              }}
              className="hover:text-neutral-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded-sm"
            >
              {currentMovie.title}
            </a>
          </h2>

          {/* Unboxed Interactive Genre Line */}
          {currentMovie.genres && currentMovie.genres.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-300">
              {currentMovie.genres.slice(0, 4).map((g, idx) => {
                const isThisGenre = g.toLowerCase() === activeGenre.toLowerCase();
                return (
                  <React.Fragment key={g}>
                    {idx > 0 && (
                      <span aria-hidden="true" className="text-white/25">·</span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleGenreClick(g)}
                      className={`hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded-sm ${
                        isThisGenre ? 'text-white font-semibold' : 'text-neutral-300'
                      }`}
                    >
                      {g}
                    </button>
                  </React.Fragment>
                );
              })}
            </div>
          )}

          {/* Editorial Synopsis */}
          <p className="text-neutral-200/90 text-sm sm:text-[15px] leading-relaxed line-clamp-2 sm:line-clamp-3 max-w-[60ch]">
            {currentMovie.description_full ||
              currentMovie.summary ||
              currentMovie.synopsis ||
              'Explore full film details, trailer preview, and available downloads.'}
          </p>

          {/* Focused Action Controls */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => onSelectMovie(currentMovie)}
              className="h-9 sm:h-10 px-4 sm:px-5 rounded-lg bg-white text-neutral-950 hover:bg-neutral-200 font-semibold text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:ring-white"
            >
              View Details
            </button>

            {currentMovie.yt_trailer_code && (
              <button
                type="button"
                onClick={() => onPlayTrailer(currentMovie.yt_trailer_code, currentMovie.title)}
                className="h-9 sm:h-10 px-3.5 sm:px-4 rounded-lg cv-btn-playback font-semibold text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              >
                <PlayIcon size={15} />
                <span>Trailer</span>
              </button>
            )}

            {activeTorrent && (
              <button
                type="button"
                onClick={() => {
                  handleBrandedMagnetDownload(currentMovie, activeTorrent, {
                    onStart: () => {
                      onCopyMagnet(
                        buildMagnetLink(activeTorrent.hash, currentMovie.title_long || currentMovie.title),
                        `${currentMovie.title} (${activeTorrent.quality})`
                      );
                    }
                  });
                }}
                className="h-9 sm:h-10 px-3.5 sm:px-4 rounded-lg cv-btn-magnet font-semibold text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                title={`Download ${activeTorrent.quality} magnet`}
              >
                <Download size={15} />
                <span>Get {activeTorrent.quality}</span>
              </button>
            )}

            {activeTorrent && (
              <button
                type="button"
                onClick={handleCopyMagnet}
                className={`h-9 w-9 sm:h-10 sm:w-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                  copiedHash === activeTorrent.hash
                    ? 'cv-btn-magnet border-emerald-400'
                    : 'bg-black/45 hover:bg-black/70 text-neutral-200 hover:text-white border-white/20'
                }`}
                title={copiedHash === activeTorrent.hash ? 'Copied magnet link' : 'Copy magnet link'}
                aria-label="Copy magnet link"
              >
                {copiedHash === activeTorrent.hash ? <Check size={15} /> : <CopyIcon size={15} />}
              </button>
            )}

            <button
              type="button"
              onClick={() => onToggleWatchlist(currentMovie)}
              className={`h-9 w-9 sm:h-10 sm:w-10 rounded-lg border flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
                isWatchlisted(currentMovie.id)
                  ? 'cv-btn-primary border-white/25'
                  : 'bg-black/45 hover:bg-black/70 text-neutral-200 hover:text-white border-white/20'
              }`}
              title={isWatchlisted(currentMovie.id) ? 'Remove from Watchlist' : 'Add to Watchlist'}
              aria-label={isWatchlisted(currentMovie.id) ? 'Remove from Watchlist' : 'Add to Watchlist'}
            >
              {isWatchlisted(currentMovie.id) ? <BookmarkIcon size={15} /> : <BookmarkPlusIcon size={15} />}
            </button>
          </div>

          {/* Inline Real Quality Switcher (only when multiple encodes exist) */}
          {torrents.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-neutral-300">
              <div className="flex items-center gap-2">
                {torrents.slice(0, 4).map((t, idx) => {
                  const selected = idx === selectedTorrentIdx;
                  return (
                    <button
                      key={`${t.hash || t.quality}-${idx}`}
                      type="button"
                      onClick={() => setSelectedTorrentIdx(idx)}
                      aria-pressed={selected}
                      className={`pb-0.5 border-b transition-colors cursor-pointer tabular-nums whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded-sm ${
                        selected
                          ? 'text-white font-semibold border-white'
                          : 'text-neutral-400 hover:text-white border-transparent'
                      }`}
                    >
                      {t.quality}
                    </button>
                  );
                })}
              </div>
              {activeTorrent && (activeTorrent.size || (activeTorrent.seeds ?? 0) > 0) && (
                <>
                  <span aria-hidden="true" className="text-white/25">·</span>
                  <span className="text-neutral-300 tabular-nums">
                    {[
                      activeTorrent.size,
                      activeTorrent.seeds ? `${activeTorrent.seeds.toLocaleString()} seeds` : null,
                      activeTorrent.video_codec
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Interactive Up Next Queue (Desktop Only, Real Movies) */}
        {upNextItems.length > 0 && (
          <aside
            className="hidden lg:flex flex-col w-72 xl:w-80 shrink-0 gap-2 pt-2 border-t border-white/10 lg:border-t-0 lg:pt-0"
            aria-label="Up next in spotlight"
          >
            <span className="text-xs font-medium text-neutral-400 pb-1 border-b border-white/10">
              Up Next
            </span>
            <div className="flex flex-col divide-y divide-white/10">
              {upNextItems.map(({ movie, index }) => (
                <button
                  key={`${movie.id}-${index}`}
                  type="button"
                  onClick={() => goToSlide(index)}
                  className="flex items-center gap-3 py-2.5 text-left hover:bg-white/[0.06] -mx-2 px-2 rounded-lg transition-colors cursor-pointer group/next focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                >
                  <UpNextPoster movie={movie} />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-sm font-semibold text-white group-hover/next:text-rose-300 transition-colors truncate">
                      {movie.title}
                    </div>
                    <div className="text-xs text-neutral-400 tabular-nums flex items-center gap-1.5">
                      <span>{movie.year}</span>
                      {movie.rating > 0 && (
                        <>
                          <span aria-hidden="true" className="text-white/25">·</span>
                          <span className="text-amber-400">★ {movie.rating.toFixed(1)}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <ChevronRight
                    size={15}
                    className="text-neutral-400 group-hover/next:text-white group-hover/next:translate-x-0.5 transition-all shrink-0"
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
          </aside>
        )}
      </div>

      {/* BOTTOM TRANSPORT BAR: Integrated Edge-to-Edge Progress & Controls */}
      {totalSlides > 1 && (
        <div className="relative z-20 px-4 sm:px-8 lg:px-10 py-3 sm:py-3.5 border-t border-white/10 bg-black/35 flex items-center justify-between gap-3 sm:gap-6">
          {/* Mobile: Clean Single Continuous Track (avoids crushed segments on narrow screens) */}
          <div className="flex-1 sm:hidden flex items-center min-w-0">
            <div className="relative flex-1 h-[3px] bg-white/20 rounded-full overflow-hidden">
              <span
                key={`mobile-bar-fill-${progressCycleKey}`}
                className={`absolute inset-0 bg-rose-500 origin-left ${
                  prefersReducedMotion ? 'scale-x-100' : 'animate-spotlightProgress'
                }`}
                style={{
                  animationPlayState: isPaused ? 'paused' : 'running'
                }}
              />
            </div>
          </div>

          {/* Tablet & Desktop: Interactive Progress Track */}
          <div className="hidden sm:flex flex-1 items-center gap-1.5 min-w-0" role="tablist" aria-label="Spotlight slides">
            {showSegmentedBar ? (
              activeQueue.map((m, idx) => {
                const isActive = idx === currentIndex;
                const isPassed = idx < currentIndex;
                return (
                  <button
                    key={`${m.id}-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Show slide ${idx + 1}: ${m.title}`}
                    onClick={() => goToSlide(idx)}
                    className="flex-1 py-2 group/seg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 rounded-sm"
                  >
                    <span className="block relative h-[3px] w-full bg-white/20 group-hover/seg:bg-white/35 rounded-full overflow-hidden transition-colors">
                      {isPassed && <span className="absolute inset-0 bg-white/75" />}
                      {isActive && (
                        <span
                          key={`seg-fill-${progressCycleKey}`}
                          className={`absolute inset-0 bg-rose-500 origin-left ${
                            prefersReducedMotion ? 'scale-x-100' : 'animate-spotlightProgress'
                          }`}
                          style={{
                            animationPlayState: isPaused ? 'paused' : 'running'
                          }}
                        />
                      )}
                    </span>
                  </button>
                );
              })
            ) : (
              <div className="relative flex-1 h-[3px] bg-white/20 rounded-full overflow-hidden">
                <span
                  key={`bar-fill-${progressCycleKey}`}
                  className={`absolute inset-0 bg-rose-500 origin-left ${
                    prefersReducedMotion ? 'scale-x-100' : 'animate-spotlightProgress'
                  }`}
                  style={{
                    animationPlayState: isPaused ? 'paused' : 'running'
                  }}
                />
              </div>
            )}
          </div>

          {/* Compact Single-Row Transport Controls */}
          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            <span className="font-mono text-[11px] sm:text-xs text-neutral-300 tabular-nums pr-1.5 sm:pr-2 whitespace-nowrap">
              <span className="text-white font-medium">{formatSlideNumber(currentIndex + 1)}</span>
              <span className="text-neutral-400"> / {formatSlideNumber(totalSlides)}</span>
            </span>

            <button
              type="button"
              onClick={handlePrev}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Previous slide"
              title="Previous slide"
            >
              <ChevronLeft size={17} />
            </button>

            <button
              type="button"
              onClick={() => setIsManuallyPaused((p) => !p)}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label={isManuallyPaused ? 'Resume autoplay' : 'Pause autoplay'}
              title={isManuallyPaused ? 'Resume autoplay' : 'Pause autoplay'}
            >
              {isManuallyPaused ? <Play size={14} /> : <Pause size={14} />}
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Next slide"
              title="Next slide"
            >
              <ChevronRight size={17} />
            </button>

            <button
              type="button"
              onClick={handleShuffle}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Shuffle spotlight"
              title="Shuffle spotlight"
            >
              <Shuffle size={14} />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};

export default FeaturedHero;
