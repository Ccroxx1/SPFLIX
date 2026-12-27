import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  X,
  Send,
  RotateCcw,
  Star,
  Play,
  SlidersHorizontal,
  Bookmark,
  BookmarkCheck,
  Minimize2,
  Maximize2,
  Film,
  Tv
} from 'lucide-react';
import { Movie, CineBotMessage, FilterParams, CineBotShowSuggestion } from '../types';
import { sendCineBotMessage, CINEBOT_QUICK_PROMPTS } from '../services/cinebotService';
import { CINEVAULT_POSTER_FALLBACK, normalizeImageUrl, getPrimaryMoviePoster, getPrimarySeriesPoster } from '../utils/imageFallback';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

interface CineBotModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectMovie: (movie: Movie) => void;
  onPlayTrailer?: (ytCode: string, title: string) => void;
  watchlist: Movie[];
  onToggleWatchlist: (movie: Movie) => void;
  onApplyFilters?: (filters: Partial<FilterParams>) => void;
  initialPrompt?: string | null;
  onClearInitialPrompt?: () => void;
  activeMovie?: Movie | null;
  activeSeriesTitle?: string;
  activeSeriesImdb?: string;
  onSelectSeries?: (params: { imdb?: string; title?: string; torrent?: any; show?: any }) => void;
  onNavigateToSeries?: (query?: string, imdbId?: string) => void;
}

export const CineBotModal: React.FC<CineBotModalProps> = ({
  isOpen,
  onClose,
  onSelectMovie,
  onPlayTrailer,
  watchlist,
  onToggleWatchlist,
  onApplyFilters,
  initialPrompt,
  onClearInitialPrompt,
  activeMovie,
  activeSeriesTitle,
  activeSeriesImdb,
  onSelectSeries,
  onNavigateToSeries
}) => {
  const [messages, setMessages] = useState<CineBotMessage[]>([
    {
      id: 'welcome-msg',
      sender: 'cinebot',
      text: "What would you like to watch?\n\nDescribe a mood, name a show you loved, or sketch a scene you barely remember — I'll find matches from the catalog.",
      timestamp: Date.now()
    }
  ]);

  const [inputVal, setInputVal] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  useBodyScrollLock(isOpen && !isMinimized && isMobile);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close Ask SP+ on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Hydrate any suggested movies and TV series missing catalog data in background
  useEffect(() => {
    let isMounted = true;
    const missingMovies: { msgId: string; suggIdx: number; term: string }[] = [];
    const missingShows: { msgId: string; suggIdx: number; term: string; imdb?: string }[] = [];

    messages.forEach((msg) => {
      if (msg.suggestedMovies && Array.isArray(msg.suggestedMovies)) {
        msg.suggestedMovies.forEach((sugg, idx) => {
          if (!sugg.movieData && (sugg.searchTerm || sugg.title)) {
            missingMovies.push({
              msgId: msg.id,
              suggIdx: idx,
              term: sugg.searchTerm || sugg.title
            });
          }
        });
      }

      if (msg.suggestedShows && Array.isArray(msg.suggestedShows)) {
        msg.suggestedShows.forEach((sugg, idx) => {
          if (!sugg.showData && (sugg.imdb_code || sugg.searchTerm || sugg.title)) {
            missingShows.push({
              msgId: msg.id,
              suggIdx: idx,
              term: sugg.searchTerm || sugg.title,
              imdb: sugg.imdb_code
            });
          }
        });
      }
    });

    if (missingMovies.length > 0) {
      missingMovies.forEach(async ({ msgId, suggIdx, term }) => {
        try {
          const res = await fetch(`/api/movies?query_term=${encodeURIComponent(term)}&limit=1`);
          if (res.ok) {
            const data = await res.json();
            const found = data?.data?.movies?.[0];
            if (found && isMounted) {
              setMessages((prev) =>
                prev.map((m) => {
                  if (m.id !== msgId || !m.suggestedMovies) return m;
                  const updated = [...m.suggestedMovies];
                  if (updated[suggIdx]) {
                    updated[suggIdx] = {
                      ...updated[suggIdx],
                      movieData: found
                    };
                  }
                  return { ...m, suggestedMovies: updated };
                })
              );
            }
          }
        } catch {
          // ignore lookup error
        }
      });
    }

    if (missingShows.length > 0) {
      missingShows.forEach(async ({ msgId, suggIdx, term, imdb }) => {
        try {
          const queryParam = imdb ? `imdb=${encodeURIComponent(imdb)}` : `title=${encodeURIComponent(term)}`;
          const res = await fetch(`/api/tv/details?${queryParam}`);
          if (res.ok) {
            const data = await res.json();
            if (data?.status === 'ok' && data?.show && isMounted) {
              setMessages((prev) =>
                prev.map((m) => {
                  if (m.id !== msgId || !m.suggestedShows) return m;
                  const updated = [...m.suggestedShows];
                  if (updated[suggIdx]) {
                    updated[suggIdx] = {
                      ...updated[suggIdx],
                      imdb_code: data.show.imdb_code || updated[suggIdx].imdb_code,
                      showData: data.show
                    };
                  }
                  return { ...m, suggestedShows: updated };
                })
              );
            }
          }
        } catch {
          // ignore lookup error
        }
      });
    }

    return () => {
      isMounted = false;
    };
  }, [messages]);

  // Safe movie click handler that resolves movieData on demand if not already loaded
  const handleMovieClick = async (sugg: { title: string; searchTerm?: string; movieData?: Movie }) => {
    if (sugg.movieData) {
      onSelectMovie(sugg.movieData);
      return;
    }
    try {
      const res = await fetch(`/api/movies?query_term=${encodeURIComponent(sugg.searchTerm || sugg.title)}&limit=1`);
      if (res.ok) {
        const data = await res.json();
        const found = data?.data?.movies?.[0];
        if (found) {
          onSelectMovie(found);
          return;
        }
      }
    } catch (err) {
      console.warn('[Ask SP+] Could not resolve movie:', err);
    }
  };

  // Safe TV series click handler that resolves showData on demand and opens SeriesDetailPage
  const handleSeriesClick = async (sugg: CineBotShowSuggestion) => {
    if (onSelectSeries) {
      if (sugg.showData) {
        onSelectSeries({
          imdb: sugg.imdb_code || sugg.showData.imdb_code,
          title: sugg.title || sugg.showData.name,
          show: sugg.showData
        });
        onClose();
        return;
      }
      try {
        const queryParam = sugg.imdb_code 
          ? `imdb=${encodeURIComponent(sugg.imdb_code)}` 
          : `title=${encodeURIComponent(sugg.searchTerm || sugg.title)}`;
        const res = await fetch(`/api/tv/details?${queryParam}`);
        if (res.ok) {
          const data = await res.json();
          if (data.status === 'ok' && data.show) {
            onSelectSeries({
              imdb: data.show.imdb_code || sugg.imdb_code,
              title: data.show.name || sugg.title,
              show: data.show
            });
            onClose();
            return;
          }
        }
      } catch {}

      onSelectSeries({
        imdb: sugg.imdb_code,
        title: sugg.title
      });
      onClose();
    } else if (onNavigateToSeries) {
      onNavigateToSeries(sugg.title);
      onClose();
    }
  };

  // Keep welcome message anchored at top; auto-scroll only once conversation begins
  useEffect(() => {
    if (!isOpen || isMinimized) return;
    if (messages.length <= 1 && !isLoading) {
      if (messagesContainerRef.current) {
        messagesContainerRef.current.scrollTop = 0;
      }
      return;
    }
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, isOpen, isMinimized]);

  // Handle incoming initial prompt
  useEffect(() => {
    if (isOpen && initialPrompt && initialPrompt.trim()) {
      handleSendMessage(initialPrompt.trim());
      if (onClearInitialPrompt) onClearInitialPrompt();
    }
  }, [isOpen, initialPrompt]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen && !isMinimized) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
    }
  }, [isOpen, isMinimized]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputVal).trim();
    if (!text || isLoading) return;

    const userMessage: CineBotMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text,
      timestamp: Date.now()
    };

    setMessages((prev) => [...prev, userMessage]);
    if (!textToSend) setInputVal('');
    setIsLoading(true);

    try {
      // Build previous turn history for conversation context
      const history = messages.slice(-6).map((m) => ({
        role: m.sender === 'user' ? ('user' as const) : ('model' as const),
        text: m.text
      }));

      const context = (activeMovie || activeSeriesTitle || activeSeriesImdb) ? {
        activeMovieTitle: activeMovie?.title,
        activeMovieYear: activeMovie?.year,
        activeMovieGenres: activeMovie?.genres,
        activeSeriesTitle: activeSeriesTitle,
        activeSeriesImdb: activeSeriesImdb
      } : undefined;

      const res = await sendCineBotMessage({
        message: text,
        history,
        context
      });

      const botMessage: CineBotMessage = {
        id: `cinebot-${Date.now()}`,
        sender: 'cinebot',
        text: res.reply,
        timestamp: Date.now(),
        suggestedMovies: res.suggestedMovies,
        suggestedShows: res.suggestedShows,
        recommendedFilters: res.recommendedFilters,
        followUpSuggestions: res.followUpSuggestions,
        source: res.source
      };

      setMessages((prev) => [...prev, botMessage]);
    } catch (err) {
      const errorMessage: CineBotMessage = {
        id: `err-${Date.now()}`,
        sender: 'cinebot',
        text: "I ran into a temporary hiccup connecting to the film archives. Let's try another movie query or genre!",
        timestamp: Date.now()
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        sender: 'cinebot',
        text: "What would you like to watch?\n\nDescribe a mood, name a show you loved, or sketch a scene you barely remember — I'll find matches from the catalog.",
        timestamp: Date.now()
      }
    ]);
  };

  const renderFormattedMarkdown = (text: string) => {
    // Split by paragraphs
    const paragraphs = text.split(/\n\n+/);

    return (
      <div className="space-y-2.5 text-xs sm:text-[13px] leading-relaxed cv-text-secondary">
        {paragraphs.map((para, idx) => {
          // Check for bullet lists
          if (para.startsWith('- ') || para.startsWith('* ')) {
            const listItems = para.split(/\n[-*]\s+/).filter(Boolean);
            return (
              <ul key={idx} className="space-y-1.5 pl-4 list-disc marker:text-[var(--cv-accent-text)]">
                {listItems.map((item, itemIdx) => (
                  <li key={itemIdx}>
                    {renderInlineFormatting(item.replace(/^[-*]\s+/, ''))}
                  </li>
                ))}
              </ul>
            );
          }

          return (
            <p key={idx}>
              {renderInlineFormatting(para)}
            </p>
          );
        })}
      </div>
    );
  };

  const renderInlineFormatting = (text: string) => {
    // Support both **bold** and *italic* without leaking raw asterisks
    const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={i} className="font-semibold cv-text">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <em key={i} className="italic cv-text-secondary">
            {part.slice(1, -1)}
          </em>
        );
      }
      return part;
    });
  };

  if (!isOpen) return null;

  // Minimized Floating Pill
  if (isMinimized) {
    return (
      <div className="fixed bottom-5 right-5 z-50 animate-in fade-in slide-in-from-bottom-3 duration-200">
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-full text-xs font-semibold transition-colors cursor-pointer group cv-surface-elevated border hover:border-[#E6B83F]/60 shadow-lg"
          title="Restore Ask SP+"
        >
          <span className="font-display font-black text-xs tracking-tight text-white">
            SP<span className="text-[#E6B83F]">+</span>
          </span>
          <span className="cv-text">Ask SP+</span>
          <Maximize2 className="w-3.5 h-3.5 cv-text-muted group-hover:text-[var(--cv-text)]" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div 
      id="cinebot-modal-window"
      className="fixed inset-0 sm:inset-auto sm:bottom-4 sm:right-4 sm:w-[420px] sm:h-[600px] max-h-[100vh] sm:max-h-[calc(100vh-2rem)] z-50 flex flex-col sm:border sm:rounded-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 cinebot-modal-window cv-surface-elevated modal-dialog-surface"
      role="dialog"
      aria-modal="true"
      aria-label="Ask SP+"
    >
      {/* Top Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b shrink-0 cinebot-header cv-surface-muted cv-border-subtle">
        <div className="min-w-0">
          <h2 className="text-sm font-bold tracking-tight flex items-baseline gap-0.5 cinebot-header-title cv-text">
            <span>Ask</span>
            <span className="ml-1 font-black">SP</span>
            <span className="text-[#E6B83F] font-extrabold">+</span>
          </h2>
          <p className="text-[11px] leading-tight cinebot-header-sub cv-text-muted mt-0.5">
            Find movies and TV shows
          </p>
        </div>

        <div className="flex items-center gap-1 cv-text-muted">
          <button
            type="button"
            onClick={handleClearHistory}
            className="p-1.5 rounded-lg transition-colors cursor-pointer cinebot-header-btn hover:text-[var(--cv-text)] hover:bg-[var(--cv-surface-hover)]"
            title="New chat"
            aria-label="New chat"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setIsMinimized(true)}
            className="hidden sm:flex p-1.5 rounded-lg transition-colors cursor-pointer cinebot-header-btn hover:text-[var(--cv-text)] hover:bg-[var(--cv-surface-hover)]"
            title="Minimize"
            aria-label="Minimize"
          >
            <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg transition-colors cursor-pointer cinebot-header-btn hover:text-[var(--cv-text)] hover:bg-[var(--cv-surface-hover)]"
            title="Close"
            aria-label="Close"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Active Context Banner (if viewing a movie) */}
      {activeMovie && (
        <div className="px-3.5 py-2 border-b flex items-center justify-between text-xs cv-nav-soft-active">
          <span className="truncate">
            Targeting: <strong className="cv-text font-bold">{activeMovie.title}</strong> ({activeMovie.year})
          </span>
          <button
            type="button"
            onClick={() => handleSendMessage(`What are the best movies with a similar vibe or theme to "${activeMovie.title}" (${activeMovie.year})?`)}
            className="cv-btn-primary text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded transition-colors shrink-0 ml-2 cursor-pointer"
          >
            Find Similar
          </button>
        </div>
      )}

      {/* Messages Scroll Area */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-4 scrollbar-thin cinebot-messages-area cv-shell"
      >
        {messages.map((msg) => {
          const isBot = msg.sender === 'cinebot';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isBot ? 'items-start' : 'items-end'} animate-in fade-in duration-200`}
            >
              {/* Message Bubble */}
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                  isBot
                    ? 'cv-card border shadow-sm cinebot-bubble-bot'
                    : 'cv-btn-primary shadow-lg rounded-br-xs cinebot-bubble-user'
                }`}
              >
                {isBot ? (
                  renderFormattedMarkdown(msg.text)
                ) : (
                  <p className="text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap font-medium">
                    {msg.text}
                  </p>
                )}

                {/* Filter recommendation button */}
                {isBot && msg.recommendedFilters && (
                  <div className="mt-3 pt-2.5 border-t cv-border-subtle">
                    {msg.recommendedFilters.format === 'tv' && onNavigateToSeries ? (
                      <button
                        type="button"
                        onClick={() => {
                          onNavigateToSeries(msg.suggestedShows?.[0]?.title);
                          onClose();
                        }}
                        className="cv-badge-info flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all cursor-pointer cinebot-filter-btn"
                        title="Explore TV Series Catalog"
                      >
                        <Tv className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Explore TV Series Catalog</span>
                      </button>
                    ) : onApplyFilters ? (
                      <button
                        type="button"
                        onClick={() => {
                          const filtersToApply: Partial<FilterParams> = {};
                          if (msg.recommendedFilters?.genre) filtersToApply.genre = msg.recommendedFilters.genre;
                          if (msg.recommendedFilters?.minimum_rating) filtersToApply.minimum_rating = msg.recommendedFilters.minimum_rating;
                          if (msg.recommendedFilters?.decade) filtersToApply.decade = msg.recommendedFilters.decade;
                          onApplyFilters(filtersToApply);
                          onClose();
                        }}
                        className="cv-nav-soft-active flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg transition-all cursor-pointer cinebot-filter-btn"
                        title="Apply recommended filters to main catalog"
                      >
                        <SlidersHorizontal className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span>
                          Apply Catalog Filter {msg.recommendedFilters.genre ? `(${msg.recommendedFilters.genre})` : ''}
                        </span>
                      </button>
                    ) : null}
                  </div>
                )}
              </div>

              {/* Suggested Movies Carousel / Mini Cards */}
              {isBot && msg.suggestedMovies && msg.suggestedMovies.length > 0 && (
                <div className="w-full mt-2.5 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 pl-1 cv-text-muted">
                    <Film className="w-3 h-3 cv-text-accent" aria-hidden="true" />
                    <span>Recommended Films</span>
                  </div>

                  <div className="space-y-2">
                    {msg.suggestedMovies.map((sugg, sIdx) => {
                      const movieObj = sugg.movieData;
                      const isBookmarked = movieObj ? watchlist.some((w) => w.id === movieObj.id) : false;
                      const posterUrl = getPrimaryMoviePoster(movieObj);

                      return (
                        <div
                          key={sIdx}
                          className="flex items-center gap-3 p-2.5 rounded-xl border transition-all group cinebot-movie-card cv-card-interactive shadow-xs"
                        >
                          {/* Movie Poster */}
                          <div 
                            onClick={() => handleMovieClick(sugg)}
                            className="relative w-11 h-16 rounded-lg overflow-hidden shrink-0 bg-neutral-900 cursor-pointer shadow-sm"
                          >
                            <img
                              src={normalizeImageUrl(posterUrl)}
                              alt={sugg.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = CINEVAULT_POSTER_FALLBACK;
                              }}
                            />
                            {movieObj?.rating ? (
                              <div className="poster-badge absolute bottom-0 inset-x-0 bg-black/85 backdrop-blur-xs py-0.5 text-center text-[9px] font-bold cv-rating-overlay flex items-center justify-center gap-0.5">
                                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                                <span>{movieObj.rating.toFixed(1)}</span>
                              </div>
                            ) : null}
                          </div>

                          {/* Movie Details & Actions */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline justify-between gap-1">
                              <h4 
                                onClick={() => handleMovieClick(sugg)}
                                className="text-xs font-bold truncate cursor-pointer transition-colors cinebot-movie-title cv-text cv-group-hover-accent"
                              >
                                {sugg.title}
                              </h4>
                              {sugg.year && (
                                <span className="text-[10px] font-mono shrink-0 cinebot-movie-year cv-text-muted">
                                  {sugg.year}
                                </span>
                              )}
                            </div>

                            <p className="text-[11px] line-clamp-2 mt-0.5 cinebot-movie-reason cv-text-secondary">
                              {sugg.reason}
                            </p>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-2 mt-2">
                              <button
                                type="button"
                                onClick={() => handleMovieClick(sugg)}
                                className="cv-btn-secondary text-[10px] font-semibold px-2 py-0.5 rounded transition-colors cursor-pointer cinebot-action-btn-neutral"
                              >
                                Details
                              </button>

                              {movieObj?.yt_trailer_code && onPlayTrailer && (
                                <button
                                  type="button"
                                  onClick={() => onPlayTrailer(movieObj.yt_trailer_code, movieObj.title)}
                                  className="cv-btn-playback-soft flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded transition-colors cursor-pointer cinebot-trailer-btn"
                                >
                                  <Play className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                                  <span>Trailer</span>
                                </button>
                              )}

                              {movieObj && (
                                <button
                                  type="button"
                                  onClick={() => onToggleWatchlist(movieObj)}
                                  className={`flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded transition-colors cursor-pointer cinebot-save-btn ${
                                    isBookmarked ? 'is-saved cv-rating-badge' : 'cv-btn-secondary'
                                  }`}
                                  title={isBookmarked ? 'Remove from Watchlist' : 'Add to Watchlist'}
                                >
                                  {isBookmarked ? (
                                    <>
                                      <BookmarkCheck className="w-2.5 h-2.5" aria-hidden="true" />
                                      <span>Saved</span>
                                    </>
                                  ) : (
                                    <>
                                      <Bookmark className="w-2.5 h-2.5" aria-hidden="true" />
                                      <span>Save</span>
                                    </>
                                  )}
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Suggested TV Series Cards */}
              {isBot && msg.suggestedShows && msg.suggestedShows.length > 0 && (
                <div className="w-full mt-2.5 space-y-2">
                  <div
                    className="text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 pl-1"
                    style={{ color: 'var(--cv-info-soft-fg)' }}
                  >
                    <Tv className="w-3 h-3" aria-hidden="true" />
                    <span>Recommended TV Series & Shows</span>
                  </div>

                  <div className="space-y-2">
                    {msg.suggestedShows.map((showSugg, showIdx) => {
                      const showObj = showSugg.showData;
                      const posterUrl = getPrimarySeriesPoster(showObj || {
                        name: showSugg.title,
                        imdb_code: showSugg.imdb_code,
                        year: showSugg.year
                      });
                      const networkName = showObj?.network;
                      const ratingVal = showObj?.rating;
                      const displayYear = showSugg.year || showObj?.year;

                      return (
                        <div
                          key={showIdx}
                          className="flex items-center gap-3 p-2.5 rounded-xl border transition-all group cinebot-movie-card cv-card-interactive shadow-xs"
                        >
                          {/* Series Poster */}
                          <div 
                            onClick={() => handleSeriesClick(showSugg)}
                            className="relative w-11 h-16 rounded-lg overflow-hidden shrink-0 bg-neutral-900 cursor-pointer shadow-sm"
                          >
                            <img
                              src={normalizeImageUrl(posterUrl)}
                              alt={showSugg.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              onError={(e) => {
                                (e.target as HTMLImageElement).src = CINEVAULT_POSTER_FALLBACK;
                              }}
                            />
                            <div className="absolute top-0 right-0 bg-sky-700 text-[8px] font-bold text-white px-1 py-0.5 rounded-bl">
                              TV
                            </div>
                            {ratingVal ? (
                              <div className="poster-badge absolute bottom-0 inset-x-0 bg-black/85 backdrop-blur-xs py-0.5 text-center text-[9px] font-bold cv-rating-overlay flex items-center justify-center gap-0.5">
                                <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                                <span>{Number(ratingVal).toFixed(1)}</span>
                              </div>
                            ) : null}
                          </div>

                          {/* Series Details & Actions */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline justify-between gap-1">
                              <h4 
                                onClick={() => handleSeriesClick(showSugg)}
                                className="text-xs font-bold truncate cursor-pointer transition-colors cinebot-movie-title cv-text cv-group-hover-accent"
                              >
                                {showSugg.title}
                              </h4>
                              <div className="flex items-center gap-1 shrink-0">
                                {displayYear && (
                                  <span className="text-[10px] font-mono cv-text-muted">
                                    {String(displayYear).slice(0, 4)}
                                  </span>
                                )}
                              </div>
                            </div>

                            {networkName && (
                              <div
                                className="text-[9px] font-medium"
                                style={{ color: 'var(--cv-info-soft-fg)' }}
                              >
                                {networkName}
                              </div>
                            )}

                            <p className="text-[11px] line-clamp-2 mt-0.5 cinebot-movie-reason cv-text-secondary">
                              {showSugg.reason || showObj?.summary?.replace(/<[^>]*>/g, '') || 'Critically acclaimed television series.'}
                            </p>

                            {/* Action Buttons */}
                            <div className="flex items-center gap-2 mt-2">
                              <button
                                type="button"
                                onClick={() => handleSeriesClick(showSugg)}
                                className="cv-badge-info flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded border transition-colors cursor-pointer"
                              >
                                <Tv className="w-2.5 h-2.5" aria-hidden="true" />
                                <span>Episodes & Torrents</span>
                              </button>

                              {onNavigateToSeries && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onNavigateToSeries(showSugg.title, showSugg.imdb_code);
                                    onClose();
                                  }}
                                  className="cv-btn-secondary text-[10px] font-semibold px-2 py-0.5 rounded transition-colors cursor-pointer cinebot-action-btn-neutral"
                                >
                                  Search TV Tab
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Follow-up Question Chips */}
              {isBot && msg.followUpSuggestions && msg.followUpSuggestions.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2 pl-1 max-w-[95%]">
                  {msg.followUpSuggestions.map((suggestion, sugIdx) => (
                    <button
                      type="button"
                      key={sugIdx}
                      onClick={() => handleSendMessage(suggestion)}
                      className="cv-btn-secondary text-[11px] px-2.5 py-1 rounded-full text-left transition-all cursor-pointer cinebot-chip-btn"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Typing Loading Indicator */}
        {isLoading && (
          <div className="flex items-center gap-2 text-xs px-3 py-2 rounded-xl border cv-card cv-text-muted w-max">
            <Sparkles className="w-3.5 h-3.5 cv-text-accent" aria-hidden="true" />
            <span>Finding matches...</span>
          </div>
        )}

        {/* Single clean starter prompt list on fresh chat */}
        {messages.length <= 1 && !isLoading && (
          <div className="pt-1 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider cv-text-muted px-0.5">
              Try asking
            </p>
            <div className="flex flex-col gap-1.5">
              {CINEBOT_QUICK_PROMPTS.slice(0, 4).map((qp, qIdx) => (
                <button
                  type="button"
                  key={qIdx}
                  onClick={() => handleSendMessage(qp.prompt)}
                  className="cv-btn-secondary w-full text-left text-xs px-3 py-2.5 rounded-xl transition-colors cursor-pointer hover:border-[#E6B83F]/45"
                >
                  {qp.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form Bar */}
      <footer className="p-3 border-t shrink-0 cinebot-footer-area cv-card cv-border">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1">
            <label htmlFor="cinebot-chat-input" className="sr-only">
              Ask SP+
            </label>
            <input
              id="cinebot-chat-input"
              name="cinebotPrompt"
              ref={inputRef}
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Ask for a movie, show, or mood..."
              className="cv-input w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border focus:outline-none transition-colors cinebot-input-field"
              disabled={isLoading}
            />
          </div>

          <button
            type="submit"
            disabled={!inputVal.trim() || isLoading}
            className={`p-2.5 rounded-xl flex items-center justify-center transition-colors ${
              inputVal.trim() && !isLoading
                ? 'cv-btn-playback shadow-sm cursor-pointer'
                : 'cv-surface-muted cv-text-subtle cursor-not-allowed'
            }`}
            aria-label="Send Message"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </footer>
    </div>
  );
};
