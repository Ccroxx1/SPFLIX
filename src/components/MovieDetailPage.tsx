import React, { useState, useEffect } from 'react';
import { ArrowLeft, Share2, Check, Archive, Magnet, FileDown, Layers } from 'lucide-react';
import { Movie, Torrent, ParentalGuide, buildMagnetLink, RECOMMENDED_TRACKERS } from '../types';
import { fetchMovieDetails, fetchMovieSuggestions, fetchParentalGuides } from '../services/movieApi';
import { getMoviePath, getMovieCanonicalUrl, updateDocumentSeo, formatPageTitle } from '../utils/seo';
import { downloadMoviePackage, downloadBrandedCompanionFile, handleBrandedMagnetDownload } from '../utils/downloadPack';
import { getSafeExternalUrl } from '../utils/safeUrl';
import { AdSenseSlot } from './AdSenseSlot';
import { MovieCard } from './MovieCard';
import { SubtitlesModal } from './SubtitlesModal';
import { BatchQualityModal } from './BatchQualityModal';
import { TorrentSwarmHealthBadge } from './TorrentSwarmHealthBadge';
import { DownloadSpeedEstimator } from './DownloadSpeedEstimator';
import { BookmarkPlusIcon, BookmarkIcon, PlayIcon, CopyIcon } from './ActionIcons';
import { getPosterCandidates, CINEVAULT_POSTER_FALLBACK } from '../utils/imageFallback';
import { EztvMovieSection } from './EztvMovieSection';
import { ShareMovieModal } from './ShareMovieModal';

interface MovieDetailPageProps {
  movie: Movie;
  onBack?: () => void;
  onNavigateHome: () => void;
  onSelectMovie: (movie: Movie) => void;
  onSelectGenre: (genre: string) => void;
  onPlayTrailer: (ytCode: string, title: string) => void;
  onCopyMagnet: (magnetUrl: string, title: string) => void;
  isWatchlisted: (movieId: number) => boolean;
  onToggleWatchlist: (movie: Movie) => void;
  onOpenGuide: () => void;
  onOpenFilmography?: (name: string, role?: 'director' | 'actor' | 'cast') => void;
  onAskCineBot?: (prompt: string) => void;
  onNavigateToSeries?: () => void;
  onSelectSeries?: (params: { imdb?: string; title?: string; torrent?: any }) => void;
}

export const MovieDetailPage: React.FC<MovieDetailPageProps> = ({
  movie: initialMovie,
  onBack,
  onNavigateHome,
  onSelectMovie,
  onSelectGenre,
  onPlayTrailer,
  onCopyMagnet,
  isWatchlisted,
  onToggleWatchlist,
  onOpenGuide,
  onOpenFilmography,
  onAskCineBot,
  onNavigateToSeries,
  onSelectSeries
}) => {
  const [movie, setMovie] = useState<Movie>(initialMovie);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [suggestions, setSuggestions] = useState<Movie[]>([]);
  const [parentalGuides, setParentalGuides] = useState<ParentalGuide[]>([]);
  const [copiedHash, setCopiedHash] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'torrents' | 'cast' | 'screenshots' | 'guides'>('torrents');
  const [selectedScreenshotIndex, setSelectedScreenshotIndex] = useState<number | null>(null);
  const [isSubtitlesOpen, setIsSubtitlesOpen] = useState(false);
  const [isBatchModalOpen, setIsBatchModalOpen] = useState(false);
  const [packagingHash, setPackagingHash] = useState<string | null>(null);
  const [packageProgress, setPackageProgress] = useState<string | null>(null);
  const [globalSpeed, setGlobalSpeed] = useState<number>(100);

  // Sync state if initialMovie changes
  useEffect(() => {
    setMovie(initialMovie);
  }, [initialMovie]);

  // Update dynamic SEO head tags & Schema.org JSON-LD whenever movie changes
  useEffect(() => {
    const canonicalUrl = getMovieCanonicalUrl(movie);
    const seoTitle = formatPageTitle(movie.title, {
      year: movie.year || 'HD',
      suffix: 'SPflix+'
    });
    const seoDescription = movie.description_full || movie.summary || movie.synopsis || 
      `Download & stream ${movie.title} (${movie.year}) in 720p, 1080p, and 4K Ultra HD. View cast, trailers, IMDb ratings, and high-speed magnet links on SPflix+.`;

    const breadcrumbs = [
      { name: 'Home', item: '/' },
      { name: 'Movies', item: '/' }
    ];
    if (movie.genres?.[0]) {
      breadcrumbs.push({ name: movie.genres[0], item: `/?genre=${encodeURIComponent(movie.genres[0])}` });
    }
    breadcrumbs.push({ name: movie.title, item: getMoviePath(movie) });

    updateDocumentSeo({
      title: seoTitle,
      description: seoDescription.slice(0, 160),
      canonicalUrl: canonicalUrl,
      ogImage: movie.large_cover_image || movie.background_image_original || movie.medium_cover_image,
      ogType: 'video.movie',
      movie: movie,
      breadcrumbs
    });

    // Scroll to top on page mount
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [movie]);

  // Fetch full details (cast, screenshots, etc.), suggestions, and parental guides
  useEffect(() => {
    let isMounted = true;
    setLoadingDetails(true);

    const loadData = async () => {
      try {
        const [fullDetails, sugg, guides] = await Promise.all([
          fetchMovieDetails(movie.id),
          fetchMovieSuggestions(movie.id),
          fetchParentalGuides(movie.id)
        ]);

        if (isMounted) {
          if (fullDetails) setMovie(fullDetails);
          setSuggestions(sugg);
          setParentalGuides(guides);
        }
      } catch (err) {
        console.error('Error loading movie page details:', err);
      } finally {
        if (isMounted) setLoadingDetails(false);
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [movie.id]);

  const handleCopyMagnet = (torrent: Torrent) => {
    const magnetUrl = buildMagnetLink(torrent.hash, movie.title_long || movie.title);
    onCopyMagnet(magnetUrl, `${movie.title} (${torrent.quality})`);
    setCopiedHash(torrent.hash);
    setTimeout(() => setCopiedHash(null), 2500);
  };

  const handleSharePage = () => {
    setIsShareModalOpen(true);
  };

  const handleDownloadMediaPack = async (torrent?: Torrent) => {
    const hashKey = torrent?.hash || 'primary';
    setPackagingHash(hashKey);
    setPackageProgress('Preparing Media Pack...');
    try {
      await downloadMoviePackage(movie, torrent, (msg) => {
        setPackageProgress(msg);
      });
    } catch (err) {
      console.error('Failed to download media pack:', err);
    } finally {
      setTimeout(() => {
        setPackagingHash(null);
        setPackageProgress(null);
      }, 1500);
    }
  };

  const handleDirectMagnetDownload = (e: React.MouseEvent, torrent: Torrent) => {
    e.preventDefault();
    handleBrandedMagnetDownload(movie, torrent, {
      onStart: () => {
        onCopyMagnet(
          buildMagnetLink(torrent.hash, movie.title_long || movie.title),
          `${movie.title} (${torrent.quality}) — Starting Download & SPflix+ Branded Info`
        );
      },
      autoCompanion: true
    });
  };

  const primaryTorrent = movie.torrents?.[0];
  const isCurrentWatchlisted = isWatchlisted(movie.id);

  const screenshots = [
    movie.large_screenshot_image1 || movie.medium_screenshot_image1,
    movie.large_screenshot_image2 || movie.medium_screenshot_image2,
    movie.large_screenshot_image3 || movie.medium_screenshot_image3,
    movie.background_image_original || movie.background_image
  ].filter((s) => typeof s === 'string' && s.trim().length > 0) as string[];

  // Keyboard navigation for screenshot lightbox preview
  useEffect(() => {
    if (selectedScreenshotIndex === null || screenshots.length === 0) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedScreenshotIndex(null);
      } else if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSelectedScreenshotIndex((prev) =>
          prev === null ? 0 : (prev + 1) % screenshots.length
        );
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSelectedScreenshotIndex((prev) =>
          prev === null ? 0 : (prev - 1 + screenshots.length) % screenshots.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedScreenshotIndex, screenshots.length]);

  const rawBackdrop = movie.background_image_original || movie.background_image || screenshots[0];
  const backdropImage = (typeof rawBackdrop === 'string' && rawBackdrop.trim().length > 0) ? rawBackdrop : null;

  const posterCandidates = getPosterCandidates(movie);
  const [posterIndex, setPosterIndex] = useState(0);

  useEffect(() => {
    setPosterIndex(0);
  }, [movie.id]);

  const handlePosterError = () => {
    if (posterIndex + 1 < posterCandidates.length) {
      setPosterIndex((prev) => prev + 1);
    }
  };

  const currentPosterSrc = posterCandidates[posterIndex] || CINEVAULT_POSTER_FALLBACK;

  return (
    <article className="w-full space-y-8 animate-in fade-in duration-300">
      
      {/* Top Breadcrumb Navigation */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs cv-text-muted py-2 border-b cv-border-subtle overflow-x-auto whitespace-nowrap">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigateHome();
          }}
          className="flex items-center gap-1 hover:text-[var(--cv-text)] transition-colors"
        >
          <span>Home</span>
        </a>
        <span aria-hidden="true">/</span>
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            if (onBack) {
              onBack();
            } else {
              onNavigateHome();
            }
          }}
          className="hover:text-[var(--cv-text)] transition-colors"
        >
          Movies
        </a>
        {movie.genres?.[0] && (
          <>
            <span aria-hidden="true">/</span>
            <button
              onClick={() => onSelectGenre(movie.genres[0])}
              className="hover:text-[var(--cv-accent-text)] transition-colors cursor-pointer"
            >
              {movie.genres[0]}
            </button>
          </>
        )}
        <span aria-hidden="true">/</span>
        <span className="cv-text font-semibold truncate max-w-xs sm:max-w-md">
          {movie.title} ({movie.year})
        </span>
      </nav>

      {/* Hero Movie Presentation Header */}
      <header className="movie-detail-hero hero-cinema-container relative rounded-2xl overflow-hidden border border-white/10 bg-[#0a0a0a] shadow-2xl">
        
        {/* Backdrop Banner */}
        <div className="relative h-64 sm:h-80 md:h-96 w-full overflow-hidden bg-[#050505]">
          {backdropImage ? (
            <img
              src={backdropImage}
              alt={`${movie.title} Backdrop Still`}
              loading="eager"
              decoding="async"
              fetchPriority="high"
              referrerPolicy="no-referrer"
              width="1280"
              height="720"
              className="w-full h-full object-cover object-center opacity-55"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-tr from-rose-950/35 via-neutral-900 to-[#0a0a0a]" />
          )}

          {/* Measured Gradients */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0a] via-[#0a0a0a]/65 to-black/20" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0a0a0a]/90 via-transparent to-[#0a0a0a]/75" />

          {/* Top Quick Actions Bar */}
          <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-20">
            <button
              type="button"
              onClick={onBack || onNavigateHome}
              className="h-9 flex items-center gap-1.5 px-3 bg-black/75 hover:bg-black text-neutral-200 hover:text-white rounded-lg border border-white/15 text-xs font-medium transition-colors cursor-pointer"
              aria-label="Go back"
            >
              <ArrowLeft size={15} />
              <span>Back</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSharePage}
                className="h-9 flex items-center gap-1.5 px-3 bg-black/75 hover:bg-black text-neutral-200 hover:text-white rounded-lg border border-white/15 text-xs font-medium transition-colors cursor-pointer"
                title="Share movie"
                aria-label="Share movie"
              >
                <Share2 size={14} className="text-rose-400" />
                <span>Share</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleWatchlist(movie)}
                className={`h-9 flex items-center gap-1.5 px-3 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  isCurrentWatchlisted
                    ? 'cv-btn-primary border-transparent'
                    : 'bg-black/75 hover:bg-black text-neutral-200 hover:text-white border-white/15'
                }`}
              >
                {isCurrentWatchlisted ? <BookmarkIcon size={15} /> : <BookmarkPlusIcon size={15} />}
                <span>{isCurrentWatchlisted ? 'Saved' : 'Watchlist'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Content Overlap Banner */}
        <div className="relative px-4 sm:px-8 pb-8 -mt-32 sm:-mt-44 z-10">
          <div className="flex flex-col md:flex-row gap-6 lg:gap-8 items-start md:items-end">
            
            {/* Poster Card */}
            <div className="shrink-0 mx-auto md:mx-0 w-44 sm:w-52 md:w-56 aspect-[2/3] rounded-xl overflow-hidden shadow-2xl border border-white/15 bg-[#050505] relative group">
              <img
                key={`detail-poster-${movie.id}-${posterIndex}`}
                src={currentPosterSrc}
                alt={`${movie.title} (${movie.year}) Official Poster`}
                width="224"
                height="336"
                loading="eager"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={handlePosterError}
                className="w-full h-full object-cover transition-opacity duration-300"
              />

              {movie.yt_trailer_code && (
                <button
                  type="button"
                  onClick={() => onPlayTrailer(movie.yt_trailer_code, movie.title)}
                  className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2 text-white cursor-pointer"
                >
                  <PlayIcon size={28} />
                  <span className="text-xs font-semibold">Play Trailer</span>
                </button>
              )}
            </div>

            {/* Movie Title & Clean Unboxed Metadata */}
            <div className="flex-1 space-y-3.5 text-center md:text-left min-w-0">
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2 gap-y-1 text-xs sm:text-[13px] font-medium text-neutral-300 tabular-nums">
                {movie.rating > 0 && (
                  <>
                    <span className="text-amber-400 font-semibold">
                      ★ {movie.rating.toFixed(1)} / 10 IMDb
                    </span>
                    <span aria-hidden="true" className="text-white/25">·</span>
                  </>
                )}
                <span className="text-white font-semibold">{movie.year || 'HD'}</span>
                {movie.runtime > 0 && (
                  <>
                    <span aria-hidden="true" className="text-white/25">·</span>
                    <span>
                      {Math.floor(movie.runtime / 60)}h {movie.runtime % 60}m
                    </span>
                  </>
                )}
                {movie.mpa_rating && (
                  <>
                    <span aria-hidden="true" className="text-white/25">·</span>
                    <span>{movie.mpa_rating}</span>
                  </>
                )}
                {movie.language && (
                  <>
                    <span aria-hidden="true" className="text-white/25">·</span>
                    <span className="uppercase">{movie.language}</span>
                  </>
                )}
                {movie.torrents?.some((t) => t.quality?.includes('2160p')) && (
                  <>
                    <span aria-hidden="true" className="text-white/25">·</span>
                    <span className="text-rose-400 font-semibold">4K UHD</span>
                  </>
                )}
              </div>

              <div>
                <h1 className="movie-hero-title text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold font-display text-white tracking-tight leading-[1.08] [text-wrap:balance]">
                  {movie.title}
                </h1>
                {movie.title_english && movie.title_english !== movie.title && (
                  <p className="movie-hero-subtitle text-sm text-neutral-300 font-normal mt-1">
                    {movie.title_english}
                  </p>
                )}
              </div>

              {movie.genres && movie.genres.length > 0 && (
                <div className="movie-hero-genres flex flex-wrap items-center justify-center md:justify-start gap-x-2 gap-y-1 text-xs sm:text-sm text-neutral-300">
                  {movie.genres.map((genre, idx) => (
                    <React.Fragment key={genre}>
                      {idx > 0 && <span aria-hidden="true" className="text-white/25">·</span>}
                      <button
                        type="button"
                        onClick={() => onSelectGenre(genre)}
                        className="hover:text-white hover:underline underline-offset-4 transition-colors cursor-pointer"
                      >
                        {genre}
                      </button>
                    </React.Fragment>
                  ))}
                  {movie.torrents && movie.torrents.length > 0 && (
                    <>
                      <span aria-hidden="true" className="text-white/25">·</span>
                      <span className="text-neutral-400 tabular-nums">
                        {movie.torrents.length} {movie.torrents.length === 1 ? 'format' : 'formats'}
                      </span>
                    </>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-2">
                {movie.yt_trailer_code && (
                  <button
                    type="button"
                    onClick={() => onPlayTrailer(movie.yt_trailer_code, movie.title)}
                    className="h-10 px-5 cv-btn-playback font-semibold text-xs sm:text-sm rounded-lg flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <PlayIcon size={15} />
                    <span>Watch Trailer</span>
                  </button>
                )}

                {primaryTorrent && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => handleDirectMagnetDownload(e, primaryTorrent)}
                      className="h-10 px-5 cv-btn-magnet font-semibold text-xs sm:text-sm rounded-lg flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      title={`Launch ${primaryTorrent.quality} Magnet Download directly`}
                    >
                      <Magnet size={15} />
                      <span>Download ({primaryTorrent.quality})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadMediaPack(primaryTorrent)}
                      disabled={packagingHash === (primaryTorrent.hash || 'primary')}
                      className="h-10 px-4 bg-white/10 hover:bg-white/20 text-white border border-white/20 font-medium text-xs sm:text-sm rounded-lg flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                      title="Download folder with .torrent file and poster"
                    >
                      <Archive size={15} />
                      <span>
                        {packagingHash === (primaryTorrent.hash || 'primary')
                          ? (packageProgress || 'Creating Pack…')
                          : 'Pack (.zip)'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyMagnet(primaryTorrent)}
                      className="h-10 px-4 bg-white text-neutral-950 hover:bg-neutral-200 font-semibold text-xs sm:text-sm rounded-lg flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                      title="Copy Magnet URI"
                    >
                      {copiedHash === primaryTorrent.hash ? <Check size={15} className="text-emerald-700" /> : <CopyIcon size={15} />}
                      <span>{copiedHash === primaryTorrent.hash ? 'Copied' : 'Copy Magnet'}</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setIsSubtitlesOpen(true)}
                  className="movie-action-pill h-10 px-3.5 sm:px-4 bg-white/10 hover:bg-white/20 text-neutral-100 hover:text-white font-medium text-xs sm:text-sm rounded-lg border border-white/15 transition-colors flex items-center gap-1.5 cursor-pointer backdrop-blur-sm whitespace-nowrap"
                >
                  <span>Subtitles</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenGuide}
                  className="movie-action-pill h-10 px-3.5 sm:px-4 bg-white/10 hover:bg-white/20 text-neutral-100 hover:text-white font-medium text-xs sm:text-sm rounded-lg border border-white/15 transition-colors flex items-center gap-1.5 cursor-pointer backdrop-blur-sm whitespace-nowrap"
                >
                  <span>How to Download</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsShareModalOpen(true)}
                  className="movie-action-pill h-10 px-3.5 sm:px-4 bg-white/10 hover:bg-white/20 text-neutral-100 hover:text-white font-medium text-xs sm:text-sm rounded-lg border border-white/15 transition-colors flex items-center gap-1.5 cursor-pointer backdrop-blur-sm whitespace-nowrap"
                  title="Share movie poster, title & synopsis across social platforms"
                >
                  <Share2 size={15} className="text-rose-400" />
                  <span>Share</span>
                </button>

                {onAskCineBot && (
                  <button
                    type="button"
                    onClick={() => onAskCineBot(`Recommend 3 films that share a similar mood, tension, or cinematic style with "${movie.title}" (${movie.year})`)}
                    className="h-10 px-3.5 sm:px-4 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 hover:text-white font-semibold text-xs sm:text-sm rounded-lg border border-rose-500/35 transition-colors flex items-center cursor-pointer whitespace-nowrap"
                    title="Ask SP+ for movies like this"
                  >
                    <span>Ask SP+</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Mid-Page AdSense */}
      <AdSenseSlot format="auto" responsive={true} />

      {/* Main Content Sections */}
      <div className="space-y-6">
        
        {/* Tabs Navigation */}
        <nav aria-label="Movie Details Navigation" className="flex items-center gap-2 border-b cv-border overflow-x-auto pb-2">
          <button
            onClick={() => setActiveTab('torrents')}
            aria-pressed={activeTab === 'torrents'}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'torrents' ? 'cv-nav-pill-active shadow-lg' : 'cv-nav-pill'
            }`}
          >
            <span>Torrents & Magnets ({movie.torrents?.length || 0})</span>
          </button>

          {movie.cast && movie.cast.length > 0 && (
            <button
              onClick={() => setActiveTab('cast')}
              aria-pressed={activeTab === 'cast'}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'cast' ? 'cv-nav-pill-active shadow-lg' : 'cv-nav-pill'
              }`}
            >
              <span>Cast & Characters ({movie.cast.length})</span>
            </button>
          )}

          {screenshots.length > 0 && (
            <button
              onClick={() => setActiveTab('screenshots')}
              aria-pressed={activeTab === 'screenshots'}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'screenshots' ? 'cv-nav-pill-active shadow-lg' : 'cv-nav-pill'
              }`}
            >
              <span>Screenshots ({screenshots.length})</span>
            </button>
          )}

          {parentalGuides.length > 0 && (
            <button
              onClick={() => setActiveTab('guides')}
              aria-pressed={activeTab === 'guides'}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                activeTab === 'guides' ? 'cv-nav-pill-active shadow-lg' : 'cv-nav-pill'
              }`}
            >
              <span>Parental Guide ({parentalGuides.length})</span>
            </button>
          )}
        </nav>

        {/* Tab 1: Torrents & Synopsis */}
        {activeTab === 'torrents' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <section className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold cv-text flex items-center gap-2">
                  <span>Available Download Formats</span>
                  <span className="text-xs font-normal cv-text-muted font-mono">
                    ({movie.torrents?.length || 0})
                  </span>
                </h2>
                {movie.torrents && movie.torrents.length > 1 && (
                  <button
                    onClick={() => setIsBatchModalOpen(true)}
                    className="text-xs font-semibold cv-btn-secondary px-3 py-1.5 rounded-xl transition-colors flex items-center gap-1.5 cursor-pointer"
                    title="Compare all resolutions and formats"
                  >
                    <Layers className="w-3.5 h-3.5" style={{ color: 'var(--cv-success-soft-fg)' }} />
                    <span>Compare Qualities</span>
                  </button>
                )}
              </div>

              {movie.torrents && movie.torrents.length > 0 ? (
                <div className="space-y-3">
                  {movie.torrents.map((torrent, idx) => {
                    const is4k = torrent.quality?.includes('2160p');
                    const isCopied = copiedHash === torrent.hash;
                    return (
                      <div
                        key={`${torrent.hash}-${idx}`}
                        className={`rounded-2xl border transition-all p-4 sm:p-5 flex flex-col justify-between gap-3.5 ${
                          is4k
                            ? 'cv-4k-card shadow-sm'
                            : 'cv-card hover:border-[var(--cv-border-hover)] shadow-xs'
                        }`}
                      >
                        {/* Primary Format Bar: Technical Details & Action Toolbar */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                          {/* Left: Resolution, Source, Codec, Size, and Swarm */}
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`px-2.5 py-1 text-xs font-black rounded-lg uppercase tracking-wider border ${
                                  is4k
                                    ? 'bg-amber-500 text-black border-amber-400 font-extrabold shadow-sm'
                                    : 'cv-badge-neutral'
                                }`}
                              >
                                {torrent.quality}
                              </span>
                              <span className="text-xs font-semibold uppercase px-2.5 py-1 rounded-lg cv-surface-muted border">
                                {torrent.type || 'WEB'}
                              </span>
                              {torrent.video_codec && (
                                <span className="text-xs font-mono px-2 py-0.5 rounded cv-surface-muted border cv-text-muted">
                                  {torrent.video_codec}
                                </span>
                              )}
                              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg cv-surface-muted border cv-text">
                                {torrent.size}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                              <TorrentSwarmHealthBadge seeds={torrent.seeds} peers={torrent.peers} showDetails />
                              <span className="text-xs font-mono cv-text-muted">
                                <span className="font-semibold" style={{ color: 'var(--cv-success-soft-fg)' }}>{torrent.seeds} Seeds</span>
                                <span className="mx-1.5 cv-text-subtle">•</span>
                                <span>{torrent.peers} Peers</span>
                              </span>
                            </div>
                          </div>

                          {/* Right: Uniform Action Toolbar */}
                          <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center w-full sm:w-auto">
                            {/* 1. Media Pack */}
                            <button
                              onClick={() => handleDownloadMediaPack(torrent)}
                              disabled={packagingHash === torrent.hash}
                              className="px-3.5 py-2 rounded-xl text-xs font-bold cv-rating-badge hover:opacity-90 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap"
                              title="Download ZIP media package with cover art & specs"
                            >
                              <Archive className={`w-3.5 h-3.5 ${packagingHash === torrent.hash ? 'animate-spin' : ''}`} />
                              <span>{packagingHash === torrent.hash ? 'Packaging...' : 'Media Pack'}</span>
                            </button>

                            {/* 2. Magnet Download */}
                            <button
                              onClick={(e) => handleDirectMagnetDownload(e, torrent)}
                              className="px-4 py-2 rounded-xl text-xs font-bold cv-btn-magnet shadow-md flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                              title="Launch BitTorrent client"
                            >
                              <Magnet className="w-3.5 h-3.5" />
                              <span>Magnet Download</span>
                            </button>

                            {/* 3. Copy URI */}
                            <button
                              onClick={() => handleCopyMagnet(torrent)}
                              className={`p-2 rounded-xl border transition-all cursor-pointer flex items-center justify-center ${
                                isCopied
                                  ? 'cv-btn-primary'
                                  : 'cv-btn-secondary'
                              }`}
                              title={isCopied ? 'Copied to clipboard' : 'Copy raw magnet URI'}
                              aria-label="Copy Magnet URI"
                            >
                              {isCopied ? <Check size={16} className="text-white" /> : <CopyIcon size={16} />}
                            </button>

                            {/* 4. Direct .torrent file download */}
                            {getSafeExternalUrl(torrent.url) && (
                              <a
                                href={getSafeExternalUrl(torrent.url)!}
                                target="_blank"
                                rel="noreferrer noopener"
                                download
                                className="p-2 rounded-xl cv-btn-secondary transition-all flex items-center justify-center"
                                title="Download .torrent file"
                                aria-label="Download .torrent file"
                              >
                                <FileDown className="w-4 h-4" />
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Bottom Row: Uniform Download Speed Estimator Strip */}
                        <div className="pt-2.5 border-t cv-border-subtle">
                          <DownloadSpeedEstimator
                            sizeBytes={torrent.size_bytes}
                            sizeFormatted={torrent.size}
                            selectedSpeed={globalSpeed}
                            onSpeedChange={setGlobalSpeed}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="cv-text-muted text-sm">No files indexed for this title.</p>
              )}
            </section>

            {/* EZTV TV & Episode Releases Section */}
            {movie.imdb_code && (
              <section className="space-y-3">
                <EztvMovieSection
                  imdbCode={movie.imdb_code}
                  movieTitle={movie.title}
                  onShowToast={(_msg, _type) => {
                    // Feedback handled within or passed
                  }}
                  onNavigateToSeries={onNavigateToSeries}
                  onSelectSeries={onSelectSeries}
                />
              </section>
            )}

            <section className="space-y-4">
              <div className="p-5 rounded-2xl cv-card border space-y-3">
                <h2 className="text-sm font-bold cv-text uppercase tracking-wider">Synopsis</h2>
                <p className="text-xs sm:text-sm cv-text-secondary leading-relaxed">
                  {movie.description_full || movie.summary || movie.synopsis || 'No synopsis available.'}
                </p>
                {movie.imdb_code && (
                  <div className="pt-3 border-t cv-border-subtle">
                    <a href={`https://www.imdb.com/title/${movie.imdb_code}`} target="_blank" rel="noopener noreferrer" className="text-xs cv-rating hover:underline font-semibold">
                      View on IMDb ({movie.imdb_code})
                    </a>
                  </div>
                )}
              </div>
            </section>
          </div>
        )}

        {/* Tab 2: Cast */}
        {activeTab === 'cast' && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold cv-text">Full Cast & Billing</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {movie.cast?.map((actor, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onOpenFilmography && onOpenFilmography(actor.name, 'actor')}
                  className="p-3 rounded-2xl cv-card-interactive border flex flex-col items-center text-center gap-2 transition group cursor-pointer w-full"
                  title={`Explore filmography for ${actor.name}`}
                >
                  <div className="w-16 h-16 rounded-full overflow-hidden cv-surface-muted border group-hover:border-[var(--cv-border-hover)] transition flex items-center justify-center">
                    {actor.url_small_image && actor.url_small_image.trim().length > 0 ? (
                      <img
                        src={actor.url_small_image}
                        alt={actor.name}
                        loading="eager"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        onError={(e) => (e.currentTarget.style.display = 'none')}
                      />
                    ) : (
                      <div className="w-full h-full cv-surface-muted cv-text-accent font-bold text-lg flex items-center justify-center">
                        {actor.name ? actor.name.charAt(0) : '?'}
                      </div>
                    )}
                  </div>
                  <div className="w-full">
                    <h4 className="text-xs font-bold cv-text cv-group-hover-accent transition-colors truncate">
                      {actor.name}
                    </h4>
                    <p className="text-[10px] cv-text-muted truncate">{actor.character_name || 'Cast'}</p>
                    <span className="inline-block mt-1 text-[9px] cv-text-accent font-semibold underline">
                      View Filmography
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Tab 3: Screenshots */}
        {activeTab === 'screenshots' && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold cv-text">Movie Stills & Screenshots</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {screenshots.map((src, i) => (
                <div key={i} onClick={() => setSelectedScreenshotIndex(i)} className="aspect-video rounded-2xl overflow-hidden cv-surface-muted border cursor-pointer group">
                  <img src={src} alt={`Screenshot ${i + 1}`} loading="eager" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Tab 4: Parental Guide */}
        {activeTab === 'guides' && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold cv-text">Parental Advisory</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {parentalGuides.map((guide, i) => (
                <div key={i} className="p-4 rounded-2xl cv-card border space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold cv-text uppercase">{guide.type}</span>
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded cv-badge-neutral border">{guide.severity}</span>
                  </div>
                  <p className="text-xs cv-text-muted leading-relaxed">{guide.parental_guide_text}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Suggestions Section */}
      {suggestions.length > 0 && (
        <section className="pt-8 border-t cv-border space-y-4">
          <h2 className="text-lg font-bold cv-text">Recommended Movies</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {suggestions.slice(0, 5).map((sug) => (
              <MovieCard key={sug.id} movie={sug} onSelect={onSelectMovie} isWatchlisted={isWatchlisted(sug.id)} onToggleWatchlist={onToggleWatchlist} onPlayTrailer={onPlayTrailer} onCopyMagnet={onCopyMagnet} />
            ))}
          </div>
        </section>
      )}

      {/* Lightbox Screenshot Modal */}
      {selectedScreenshotIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Screenshot preview"
          className="fixed inset-0 z-50 bg-black/95 flex flex-col items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setSelectedScreenshotIndex(null)}
        >
           <img src={screenshots[selectedScreenshotIndex]} alt="Full Screenshot" className="max-w-full max-h-[80vh] object-contain rounded-2xl shadow-2xl" onClick={(e) => e.stopPropagation()} />
           <button onClick={() => setSelectedScreenshotIndex(null)} className="mt-6 px-6 py-2 cv-btn-primary font-bold rounded-full cursor-pointer">Close Preview</button>
        </div>
      )}

      <SubtitlesModal movie={movie} isOpen={isSubtitlesOpen} onClose={() => setIsSubtitlesOpen(false)} />
      <BatchQualityModal movie={movie} isOpen={isBatchModalOpen} onClose={() => setIsBatchModalOpen(false)} onCopyMagnet={onCopyMagnet} />
      <ShareMovieModal isOpen={isShareModalOpen} onClose={() => setIsShareModalOpen(false)} movie={movie} />

    </article>
  );
};
