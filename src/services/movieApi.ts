import { Movie, FilterParams, ParentalGuide } from '../types';
import { slugify, parseMovieSlug } from '../utils/seo';
import { FALLBACK_FEATURED_MOVIES } from '../data/fallbackMovies';
import { normalizeImageUrl } from '../utils/imageFallback';

export const GENRES = [
  'All',
  'Action',
  'Adventure',
  'Animation',
  'Biography',
  'Comedy',
  'Crime',
  'Documentary',
  'Drama',
  'Family',
  'Fantasy',
  'Film-Noir',
  'History',
  'Horror',
  'Music',
  'Musical',
  'Mystery',
  'Romance',
  'Sci-Fi',
  'Short',
  'Sport',
  'Thriller',
  'War',
  'Western'
] as const;

export const QUALITIES = [
  { label: 'All', value: 'All' },
  { label: '720p', value: '720p' },
  { label: '1080p', value: '1080p' },
  { label: '2160p (4K)', value: '2160p' },
  { label: '1080p.x265', value: '1080p.x265' },
  { label: '3D', value: '3D' }
] as const;

export const RATING_OPTIONS = [
  { label: 'All', value: 0 },
  { label: '9+', value: 9 },
  { label: '8+', value: 8 },
  { label: '7+', value: 7 },
  { label: '6+', value: 6 },
  { label: '5+', value: 5 },
  { label: '4+', value: 4 },
  { label: '3+', value: 3 },
  { label: '2+', value: 2 },
  { label: '1+', value: 1 }
] as const;

export const MAX_CATALOG_YEAR = Math.max(2027, new Date().getFullYear());

export const YEAR_OPTIONS = [
  { label: 'All', value: 'All' },
  { label: '2027', value: '2027' },
  { label: '2026', value: '2026' },
  { label: '2025', value: '2025' },
  { label: '2024', value: '2024' },
  { label: '2023', value: '2023' },
  { label: '2022', value: '2022' },
  { label: '2021', value: '2021' },
  { label: '2020', value: '2020' },
  { label: `2020-${MAX_CATALOG_YEAR}`, value: `2020-${MAX_CATALOG_YEAR}` },
  { label: '2010-2019', value: '2010-2019' },
  { label: '2000-2009', value: '2000-2009' },
  { label: '1990-1999', value: '1990-1999' },
  { label: '1980-1989', value: '1980-1989' },
  { label: '1970-1979', value: '1970-1979' },
  { label: '1950-1969', value: '1950-1969' },
  { label: '1900-1949', value: '1900-1949' }
] as const;

export const DECADE_OPTIONS = [
  { label: 'All Eras', value: 'All' },
  { label: '2020s', value: `2020-${MAX_CATALOG_YEAR}` },
  { label: '2010s', value: '2010-2019' },
  { label: '2000s', value: '2000-2009' },
  { label: '1990s', value: '1990-1999' },
  { label: '1980s', value: '1980-1989' },
  { label: '1970s', value: '1970-1979' },
  { label: 'Classics (<1970)', value: '1900-1969' }
] as const;

export const RUNTIME_OPTIONS = [
  { label: 'All Runtimes', value: 'all' },
  { label: 'Quick (< 90m)', value: 'short' },
  { label: 'Standard (90-120m)', value: 'medium' },
  { label: 'Long (120-150m)', value: 'long' },
  { label: 'Epic (150m+)', value: 'epic' }
] as const;

export const CODEC_AUDIO_OPTIONS = [
  { label: 'All Formats', value: 'all' },
  { label: 'x265 HEVC (Data Saver)', value: 'x265' },
  { label: '5.1 / 7.1 Surround Sound', value: 'surround' },
  { label: '4K Ultra HD Only', value: '4k' }
] as const;

export const LANGUAGE_OPTIONS = [
  { label: 'All', value: 'All' },
  { label: 'English', value: 'en' },
  { label: 'Spanish', value: 'es' },
  { label: 'French', value: 'fr' },
  { label: 'German', value: 'de' },
  { label: 'Japanese', value: 'ja' },
  { label: 'Korean', value: 'ko' },
  { label: 'Italian', value: 'it' },
  { label: 'Hindi', value: 'hi' },
  { label: 'Chinese', value: 'zh' },
  { label: 'Russian', value: 'ru' },
  { label: 'Portuguese', value: 'pt' },
  { label: 'Arabic', value: 'ar' },
  { label: 'Turkish', value: 'tr' },
  { label: 'Telugu', value: 'te' },
  { label: 'Tamil', value: 'ta' },
  { label: 'Swedish', value: 'sv' }
] as const;

export interface SortOptionItem {
  key: string;
  label: string;
  shortLabel: string;
  sortBy: string;
  orderBy: 'desc' | 'asc';
  badge?: string;
  description?: string;
}

export const MOVIE_SORT_OPTIONS: SortOptionItem[] = [
  {
    key: 'date_added_desc',
    label: 'Recently Added (Latest)',
    shortLabel: 'Recently Added',
    sortBy: 'date_added',
    orderBy: 'desc',
    badge: 'Latest',
    description: 'Most actively downloaded movies from recent uploads'
  },
  {
    key: 'year_desc',
    label: 'Release Date (Newest first)',
    shortLabel: 'Release Date ↓',
    sortBy: 'year',
    orderBy: 'desc',
    badge: `${MAX_CATALOG_YEAR}→1900`,
    description: 'Latest theatrical and cinematic releases'
  },
  {
    key: 'year_asc',
    label: 'Release Date (Oldest first)',
    shortLabel: 'Release Date ↑',
    sortBy: 'year',
    orderBy: 'asc',
    badge: `1900→${MAX_CATALOG_YEAR}`,
    description: 'Vintage and golden era classic cinema'
  },
  {
    key: 'rating_desc',
    label: 'IMDb Rating (Highest first)',
    shortLabel: 'IMDb Rating',
    sortBy: 'rating',
    orderBy: 'desc',
    badge: '★ 10→1',
    description: 'Top critic and audience rated masterpieces'
  },
  {
    key: 'title_asc',
    label: 'Alphabetical (A to Z)',
    shortLabel: 'Alphabetical A-Z',
    sortBy: 'title',
    orderBy: 'asc',
    badge: 'A → Z',
    description: 'Sorted from A to Z alphabetically'
  },
  {
    key: 'title_desc',
    label: 'Alphabetical (Z to A)',
    shortLabel: 'Alphabetical Z-A',
    sortBy: 'title',
    orderBy: 'desc',
    badge: 'Z → A',
    description: 'Sorted in reverse alphabetical order'
  },
  {
    key: 'download_count_desc',
    label: 'Most Popular (Downloads)',
    shortLabel: 'Most Popular',
    sortBy: 'download_count',
    orderBy: 'desc',
    badge: 'Trending',
    description: 'Highest total downloads across swarms'
  },
  {
    key: 'like_count_desc',
    label: 'Most Liked (User Favorites)',
    shortLabel: 'Most Liked',
    sortBy: 'like_count',
    orderBy: 'desc',
    badge: '♥ Liked',
    description: 'Highest user bookmarks and favorites'
  },
  {
    key: 'seeds_desc',
    label: 'Most Seeders (Fastest Swarm)',
    shortLabel: 'Fastest Swarm',
    sortBy: 'seeds',
    orderBy: 'desc',
    badge: '⚡ Fast',
    description: 'Highest number of active seeders'
  },
  {
    key: 'date_added_asc',
    label: 'Oldest Additions',
    shortLabel: 'Oldest Added',
    sortBy: 'date_added',
    orderBy: 'asc',
    badge: 'Archives',
    description: 'Earliest catalog additions and uploads'
  }
];

export function getSortOptionKey(sortBy?: string, orderBy?: string): string {
  const safeSort = sortBy || 'date_added';
  const safeOrder = orderBy === 'asc' ? 'asc' : 'desc';
  const match = MOVIE_SORT_OPTIONS.find(
    (opt) => opt.sortBy === safeSort && opt.orderBy === safeOrder
  );
  if (match) return match.key;
  const partial = MOVIE_SORT_OPTIONS.find((opt) => opt.sortBy === safeSort);
  return partial ? partial.key : 'date_added_desc';
}

export function getSortOptionByKey(key: string): SortOptionItem {
  return MOVIE_SORT_OPTIONS.find((opt) => opt.key === key) || MOVIE_SORT_OPTIONS[0];
}

export const SORT_OPTIONS = MOVIE_SORT_OPTIONS.map((opt) => ({
  label: opt.label,
  value: opt.key,
  sortBy: opt.sortBy,
  order: opt.orderBy
}));

// API mirror candidates prioritizing same-origin proxy and fastest healthy mirrors
const PUBLIC_MIRRORS = [
  '/api/movies',
  'https://movies-api.accel.li/api/v2',
  'https://yts.am/api/v2',
  'https://yts.bz/api/v2',
  'https://yts.lt/api/v2',
  'https://yts.ag/api/v2',
  'https://yts.gg/api/v2'
];

// Client-side in-flight deduplication and short TTL response cache
const inFlightMirrorRequests = new Map<string, Promise<any>>();
const mirrorResponseCache = new Map<string, { timestamp: number; data: any }>();
const LIST_CLIENT_CACHE_TTL_MS = 45 * 1000; // 45s client cache for list queries
const DETAILS_CLIENT_CACHE_TTL_MS = 5 * 60 * 1000; // 5m client cache for details/suggestions

async function fetchFromMirrors(
  endpointName: 'list' | 'details' | 'suggestions' | 'parental_guides',
  queryParams: Record<string, string>,
  bypassCache = false
): Promise<any> {
  const sortedEntries = Object.entries(queryParams).sort(([a], [b]) => a.localeCompare(b));
  const queryString = new URLSearchParams(sortedEntries).toString();
  const cacheKey = `${endpointName}:${queryString}`;
  const cacheTtl = endpointName === 'list' ? LIST_CLIENT_CACHE_TTL_MS : DETAILS_CLIENT_CACHE_TTL_MS;

  if (!bypassCache) {
    const cached = mirrorResponseCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < cacheTtl) {
      return cached.data;
    }
    const existingPromise = inFlightMirrorRequests.get(cacheKey);
    if (existingPromise) {
      return existingPromise;
    }
  }

  let lastErrorMessage = 'Unable to connect to movie catalog';

  // Endpoint mapping
  const fileEndpointMap: Record<string, string> = {
    list: 'list_movies.json',
    details: 'movie_details.json',
    suggestions: 'movie_suggestions.json',
    parental_guides: 'movie_parental_guides.json'
  };

  const fileEndpoint = fileEndpointMap[endpointName] || 'list_movies.json';

  const requestPromise = (async () => {
    for (const mirror of PUBLIC_MIRRORS) {
      try {
        let targetUrl = '';
        if (mirror.startsWith('/api')) {
          targetUrl = `${mirror}/${endpointName}?${queryString}`;
        } else {
          targetUrl = `${mirror}/${fileEndpoint}?${queryString}`;
        }

        const controller = new AbortController();
        const timeoutMs = mirror.startsWith('/api') ? 12000 : 5000;
        const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

        const headers: Record<string, string> = {
          'Accept': 'application/json, text/plain, */*'
        };
        if (bypassCache) {
          headers['Cache-Control'] = 'no-cache';
          headers['Pragma'] = 'no-cache';
        }

        const response = await fetch(targetUrl, {
          headers,
          signal: controller.signal,
          redirect: 'follow'
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          continue;
        }

        const text = await response.text();
        const trimmed = text ? text.trim() : '';

        // Ensure response is valid JSON and not an HTML error document
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
          try {
            const parsed = JSON.parse(trimmed);
            if (endpointName === 'list') {
              const movies = parsed?.data?.movies || parsed?.movies;
              if (Array.isArray(movies) && movies.length > 0) {
                if (mirrorResponseCache.size > 120) {
                  const oldestKey = mirrorResponseCache.keys().next().value;
                  if (oldestKey) mirrorResponseCache.delete(oldestKey);
                }
                mirrorResponseCache.set(cacheKey, { timestamp: Date.now(), data: parsed });
                return parsed;
              }
              if (parsed?.data && parsed?.data?.movie_count === 0) {
                mirrorResponseCache.set(cacheKey, { timestamp: Date.now(), data: parsed });
                return parsed;
              }
              // If empty array for list query without valid 0 count, try next mirror
              continue;
            } else if (parsed && (parsed.status === 'ok' || parsed.data || parsed.movie)) {
              if (mirrorResponseCache.size > 120) {
                const oldestKey = mirrorResponseCache.keys().next().value;
                if (oldestKey) mirrorResponseCache.delete(oldestKey);
              }
              mirrorResponseCache.set(cacheKey, { timestamp: Date.now(), data: parsed });
              return parsed;
            }
          } catch {
            // JSON parsing failed for this mirror, proceed to next
          }
        }
      } catch (err: any) {
        lastErrorMessage = err?.message || lastErrorMessage;
        // Try next mirror
      }
    }

    throw new Error(lastErrorMessage);
  })();

  inFlightMirrorRequests.set(cacheKey, requestPromise);
  try {
    return await requestPromise;
  } finally {
    if (inFlightMirrorRequests.get(cacheKey) === requestPromise) {
      inFlightMirrorRequests.delete(cacheKey);
    }
  }
}

/**
 * Helper to check if a raw movie object has minimal required fields and valid poster/image sources
 * Used specifically for homepage UI card rendering (MovieCard, MovieSectionRow, PopularTopFive, FeaturedHero)
 */
export function isUsableMovie(m: any): boolean {
  if (!m || typeof m !== 'object') return false;
  const id = Number(m.id);
  if (!id || isNaN(id) || id <= 0) return false;

  const title = (m.title || m.title_english || '').trim();
  if (!title) return false;

  // Validate image sources: accept medium, large, small, or background image
  const hasImage = Boolean(
    m.medium_cover_image ||
    m.large_cover_image ||
    m.small_cover_image ||
    m.background_image ||
    m.background_image_original
  );

  return hasImage;
}

/**
 * Prerender validation: less restrictive than homepage card validation.
 * Verifies valid movie ID and non-empty title so canonical slug can be generated.
 * Optional metadata (posters, year, synopsis, torrents) uses fallbacks if absent.
 */
export function isPrerenderableMovie(m: any): boolean {
  if (!m || typeof m !== 'object') return false;
  const id = Number(m.id);
  if (!id || isNaN(id) || id <= 0) return false;

  const title = (m.title || m.title_english || '').trim();
  if (!title) return false;

  return true;
}

// Helper to validate, clean, deduplicate, and normalize image URLs to yts.gg
export function validateAndCleanMovies(movies: any[]): Movie[] {
  if (!Array.isArray(movies)) return [];
  const seenIds = new Set<number>();
  const cleanList: Movie[] = [];

  for (const m of movies) {
    if (!isUsableMovie(m)) continue;
    const id = Number(m.id);
    if (seenIds.has(id)) continue;

    const title = (m.title || m.title_english || '').trim();
    seenIds.add(id);

    // Normalize all image URLs from yts.mx to yts.gg
    const small_cover_image = normalizeImageUrl(m.small_cover_image);
    const medium_cover_image = normalizeImageUrl(m.medium_cover_image);
    const large_cover_image = normalizeImageUrl(m.large_cover_image);
    const background_image = normalizeImageUrl(m.background_image);
    const background_image_original = normalizeImageUrl(m.background_image_original);

    // Extract base directory for YTS movies to auto-populate high-resolution screenshots
    const anyUrl = background_image_original || background_image || large_cover_image || medium_cover_image || '';
    const match = anyUrl.match(/(https?:\/\/[^\/]+\/assets\/images\/movies\/[^\/]+)/i);
    const ytsBaseDir = match ? match[1] : '';

    const large_screenshot_image1 = normalizeImageUrl(m.large_screenshot_image1) || (ytsBaseDir ? `${ytsBaseDir}/large-screenshot1.jpg` : '');
    const large_screenshot_image2 = normalizeImageUrl(m.large_screenshot_image2) || (ytsBaseDir ? `${ytsBaseDir}/large-screenshot2.jpg` : '');
    const large_screenshot_image3 = normalizeImageUrl(m.large_screenshot_image3) || (ytsBaseDir ? `${ytsBaseDir}/large-screenshot3.jpg` : '');

    const medium_screenshot_image1 = normalizeImageUrl(m.medium_screenshot_image1) || (ytsBaseDir ? `${ytsBaseDir}/medium-screenshot1.jpg` : '');
    const medium_screenshot_image2 = normalizeImageUrl(m.medium_screenshot_image2) || (ytsBaseDir ? `${ytsBaseDir}/medium-screenshot2.jpg` : '');
    const medium_screenshot_image3 = normalizeImageUrl(m.medium_screenshot_image3) || (ytsBaseDir ? `${ytsBaseDir}/medium-screenshot3.jpg` : '');

    const cast = Array.isArray(m.cast)
      ? m.cast.map((c: any) => ({
          ...c,
          url_small_image: normalizeImageUrl(c.url_small_image)
        }))
      : [];

    cleanList.push({
      ...m,
      id,
      title,
      small_cover_image,
      medium_cover_image,
      large_cover_image,
      background_image,
      background_image_original,
      large_screenshot_image1,
      large_screenshot_image2,
      large_screenshot_image3,
      medium_screenshot_image1,
      medium_screenshot_image2,
      medium_screenshot_image3,
      cast,
      year: typeof m.year === 'number' && m.year >= 1880 ? m.year : undefined,
      rating: typeof m.rating === 'number' && !isNaN(m.rating) && m.rating >= 0 ? Math.min(m.rating, 10) : 0,
      genres: Array.isArray(m.genres) ? m.genres.filter(Boolean) : [],
      torrents: Array.isArray(m.torrents) ? m.torrents.filter(Boolean) : []
    });
  }

  return cleanList;
}

/**
 * Robust in-memory filtering and sorting matching all API filter parameters.
 * Used for curated sections, fallbacks, and local refinements.
 */
export function filterMoviesByParams(movies: Movie[], params: Partial<FilterParams> = {}): Movie[] {
  let list = validateAndCleanMovies(movies);

  // 1. Search Query
  if (params.query_term && params.query_term.trim() && params.query_term !== 'All') {
    const q = params.query_term.toLowerCase().trim();
    list = list.filter(m => 
      (m.title && m.title.toLowerCase().includes(q)) || 
      (m.title_english && m.title_english.toLowerCase().includes(q)) ||
      (m.summary && m.summary.toLowerCase().includes(q)) ||
      (m.description_full && m.description_full.toLowerCase().includes(q))
    );
  }

  // 2. Genre
  if (params.genre && params.genre !== 'All') {
    const gTarget = params.genre.toLowerCase();
    list = list.filter(m => m.genres?.some(g => g.toLowerCase() === gTarget));
  }

  // 3. Quality
  if (params.quality && params.quality !== 'All') {
    const qTarget = params.quality.toLowerCase();
    list = list.filter(m => m.torrents?.some(t => t.quality?.toLowerCase().includes(qTarget)));
  }

  // 4. Rating (minimum)
  if (typeof params.minimum_rating === 'number' && params.minimum_rating > 0) {
    list = list.filter(m => (m.rating || 0) >= params.minimum_rating!);
  }

  // 5. Year (exact or range like 1990-2005, or min_year/max_year)

  if (typeof params.min_year === 'number' && params.min_year > 0) {
    list = list.filter(m => (m.year || 0) >= params.min_year!);
  }
  if (typeof params.max_year === 'number' && params.max_year > 0) {
    list = list.filter(m => (m.year || 0) <= params.max_year!);
  }
  if (params.year && params.year !== 'All') {
    if (params.year.includes('-')) {
      const [start, end] = params.year.split('-').map(Number);
      list = list.filter(m => m.year && m.year >= start && m.year <= end);
    } else {
      const targetYear = Number(params.year);
      if (!isNaN(targetYear)) {
        list = list.filter(m => m.year === targetYear);
      }
    }
  }

  // 6. Language
  if (params.language && params.language !== 'All') {
    const langTarget = params.language.toLowerCase();
    list = list.filter(m => m.language?.toLowerCase() === langTarget);
  }

  // 7. Decade
  if (params.decade && params.decade !== 'All') {
    if (params.decade.includes('-')) {
      const [start, end] = params.decade.split('-').map(Number);
      list = list.filter(m => m.year && m.year >= start && m.year <= end);
    }
  }

  // 8. Runtime Bracket
  if (params.runtime_bracket && params.runtime_bracket !== 'all') {
    if (params.runtime_bracket === 'short') {
      list = list.filter(m => (m.runtime || 0) > 0 && (m.runtime || 0) < 90);
    } else if (params.runtime_bracket === 'medium') {
      list = list.filter(m => (m.runtime || 0) >= 90 && (m.runtime || 0) <= 120);
    } else if (params.runtime_bracket === 'long') {
      list = list.filter(m => (m.runtime || 0) > 120 && (m.runtime || 0) <= 150);
    } else if (params.runtime_bracket === 'epic') {
      list = list.filter(m => (m.runtime || 0) > 150);
    }
  }

  // 9. Codec & Audio
  if (params.codec && params.codec !== 'all') {
    if (params.codec === 'x265') {
      list = list.filter(m => m.torrents?.some(t => t.video_codec?.includes('x265') || t.quality?.includes('x265')));
    } else if (params.codec === 'surround') {
      list = list.filter(m => m.torrents?.some(t => t.audio_channels === '5.1' || t.audio_channels === '7.1'));
    } else if (params.codec === '4k') {
      list = list.filter(m => m.torrents?.some(t => t.quality === '2160p'));
    }
  }

  // 10. Sorting
  const sortField = params.sort_by || 'date_added';
  const isAsc = params.order_by === 'asc';
  list.sort((a, b) => {
    let valA: any = 0;
    let valB: any = 0;
    if (sortField === 'title') {
      valA = (a.title || '').toLowerCase();
      valB = (b.title || '').toLowerCase();
      return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    } else if (sortField === 'rating') {
      valA = a.rating || 0;
      valB = b.rating || 0;
    } else if (sortField === 'year') {
      valA = a.year || 0;
      valB = b.year || 0;
    } else if (sortField === 'download_count') {
      valA = a.download_count || 0;
      valB = b.download_count || 0;
    } else if (sortField === 'like_count') {
      valA = a.like_count || 0;
      valB = b.like_count || 0;
    } else if (sortField === 'seeds') {
      valA = Math.max(0, ...(a.torrents?.map(t => Number(t.seeds) || 0) || [0]));
      valB = Math.max(0, ...(b.torrents?.map(t => Number(t.seeds) || 0) || [0]));
    } else {
      valA = a.date_uploaded_unix || a.id || 0;
      valB = b.date_uploaded_unix || b.id || 0;
    }
    return isAsc ? (valA > valB ? 1 : -1) : (valA < valB ? 1 : -1);
  });

  return list;
}

function resolveYearBounds(params: Partial<FilterParams>): {
  exactYear: number | null;
  minYear: number | null;
  maxYear: number | null;
} {
  let minYear: number | null = null;
  let maxYear: number | null = null;
  const maxDefaultYear = MAX_CATALOG_YEAR;

  const applyRange = (start: number, end: number) => {
    if (!Number.isFinite(start) || !Number.isFinite(end)) return;
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    minYear = minYear === null ? lo : Math.max(minYear, lo);
    maxYear = maxYear === null ? hi : Math.min(maxYear, hi);
  };

  if (typeof params.min_year === 'number' && params.min_year > 0) {
    minYear = minYear === null ? params.min_year : Math.max(minYear, params.min_year);
  }
  if (typeof params.max_year === 'number' && params.max_year > 0) {
    maxYear = maxYear === null ? params.max_year : Math.min(maxYear, params.max_year);
  }

  if (params.decade && params.decade !== 'All' && params.decade.includes('-')) {
    const [start, end] = params.decade.split('-').map(Number);
    applyRange(start, end);
  }

  if (params.year && params.year !== 'All') {
    if (params.year.includes('-')) {
      const [start, end] = params.year.split('-').map(Number);
      applyRange(start, end);
    } else {
      const targetYear = Number(params.year);
      if (Number.isFinite(targetYear) && targetYear > 0) {
        applyRange(targetYear, targetYear);
      }
    }
  }

  if (minYear !== null && maxYear === null) maxYear = maxDefaultYear;
  if (maxYear !== null && minYear === null) minYear = 1900;

  if (minYear !== null && maxYear !== null && minYear === maxYear) {
    return { exactYear: minYear, minYear, maxYear };
  }
  return { exactYear: null, minYear, maxYear };
}

function sampleYearsInRange(minYear: number, maxYear: number, maxSamples = 10): number[] {
  const span = maxYear - minYear + 1;
  if (span <= 0) return [];
  if (span <= maxSamples) {
    const all: number[] = [];
    for (let y = maxYear; y >= minYear; y--) {
      all.push(y);
    }
    return all;
  }
  const picked = new Set<number>();
  for (let i = 0; i < maxSamples; i++) {
    const y = Math.round(maxYear - (i * (span - 1)) / (maxSamples - 1));
    picked.add(y);
  }
  return Array.from(picked).sort((a, b) => b - a);
}

function applyClientSideRefinements(movies: Movie[], params: Partial<FilterParams>): Movie[] {
  let result = movies;

  if (typeof params.min_year === 'number' && params.min_year > 0) {
    result = result.filter(m => (m.year || 0) >= params.min_year!);
  }
  if (typeof params.max_year === 'number' && params.max_year > 0) {
    result = result.filter(m => (m.year || 0) <= params.max_year!);
  }
  if (params.year && params.year !== 'All') {
    if (params.year.includes('-')) {
      const [start, end] = params.year.split('-').map(Number);
      result = result.filter(m => m.year && m.year >= start && m.year <= end);
    } else {
      const targetYear = Number(params.year);
      if (!isNaN(targetYear)) {
        result = result.filter(m => m.year === targetYear);
      }
    }
  }

  if (params.decade && params.decade !== 'All' && params.decade.includes('-')) {
    const [start, end] = params.decade.split('-').map(Number);
    result = result.filter(m => m.year && m.year >= start && m.year <= end);
  }

  if (params.runtime_bracket && params.runtime_bracket !== 'all') {
    if (params.runtime_bracket === 'short') {
      result = result.filter(m => (m.runtime || 0) > 0 && (m.runtime || 0) < 90);
    } else if (params.runtime_bracket === 'medium') {
      result = result.filter(m => (m.runtime || 0) >= 90 && (m.runtime || 0) <= 120);
    } else if (params.runtime_bracket === 'long') {
      result = result.filter(m => (m.runtime || 0) > 120 && (m.runtime || 0) <= 150);
    } else if (params.runtime_bracket === 'epic') {
      result = result.filter(m => (m.runtime || 0) > 150);
    }
  }

  if (params.codec && params.codec !== 'all') {
    if (params.codec === 'x265') {
      result = result.filter(m => m.torrents?.some(t => t.video_codec?.includes('x265') || t.quality?.includes('x265')));
    } else if (params.codec === 'surround') {
      result = result.filter(m => m.torrents?.some(t => t.audio_channels === '5.1' || t.audio_channels === '7.1'));
    } else if (params.codec === '4k') {
      result = result.filter(m => m.torrents?.some(t => t.quality === '2160p'));
    }
  }

  if (params.language && params.language !== 'All') {
    result = result.filter(m => m.language?.toLowerCase() === params.language?.toLowerCase());
  }

  return result;
}

function sortMovieList(movies: Movie[], sortBy?: string, orderBy?: string): Movie[] {
  const sortField = sortBy || 'date_added';
  const isAsc = orderBy === 'asc';
  return [...movies].sort((a, b) => {
    if (sortField === 'title') {
      const valA = (a.title || '').toLowerCase();
      const valB = (b.title || '').toLowerCase();
      return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    }
    let valA = 0;
    let valB = 0;
    if (sortField === 'rating') {
      valA = a.rating || 0;
      valB = b.rating || 0;
    } else if (sortField === 'year') {
      valA = a.year || 0;
      valB = b.year || 0;
    } else if (sortField === 'download_count') {
      valA = a.download_count || 0;
      valB = b.download_count || 0;
    } else if (sortField === 'like_count') {
      valA = a.like_count || 0;
      valB = b.like_count || 0;
    } else if (sortField === 'seeds') {
      valA = Math.max(0, ...(a.torrents?.map(t => Number(t.seeds) || 0) || [0]));
      valB = Math.max(0, ...(b.torrents?.map(t => Number(t.seeds) || 0) || [0]));
    } else {
      valA = a.date_uploaded_unix || a.id || 0;
      valB = b.date_uploaded_unix || b.id || 0;
    }
    return isAsc ? valA - valB : valB - valA;
  });
}

export async function fetchMovies(
  params: Partial<FilterParams> = {},
  options: { bypassCache?: boolean } = {}
): Promise<{
  movies: Movie[];
  totalCount: number;
  limit: number;
  page: number;
}> {
  const page = Math.max(1, params.page || 1);
  const limit = Math.max(1, params.limit || 20);
  const hasTextQuery = Boolean(params.query_term && params.query_term.trim());
  const { exactYear, minYear, maxYear } = resolveYearBounds(params);

  // Conflicting year bounds (e.g. exact year outside selected range)
  if (minYear !== null && maxYear !== null && minYear > maxYear) {
    return { movies: [], totalCount: 0, limit, page };
  }

  const baseQueryParams: Record<string, string> = {};
  if (params.genre && params.genre !== 'All') {
    baseQueryParams.genre = params.genre.toLowerCase();
  }
  if (params.quality && params.quality !== 'All') {
    baseQueryParams.quality = params.quality;
  }
  if (params.minimum_rating && params.minimum_rating > 0) {
    baseQueryParams.minimum_rating = params.minimum_rating.toString();
  }
  if (params.sort_by) {
    baseQueryParams.sort_by = params.sort_by;
  }
  if (params.order_by) {
    baseQueryParams.order_by = params.order_by;
  }
  baseQueryParams.with_rt_ratings = 'true';

  try {
    // Year range / decade / slider fetch without a text query:
    // YTS API ignores `year=` param, so query representative years in parallel via `query_term`.
    if (!hasTextQuery && exactYear === null && minYear !== null && maxYear !== null) {
      const sampledYears = sampleYearsInRange(minYear, maxYear, 10);
      const totalSpan = maxYear - minYear + 1;
      const perYearLimit = Math.min(50, Math.max(8, Math.ceil((limit * page) / Math.max(1, sampledYears.length)) + 6));

      const responses = await Promise.allSettled(
        sampledYears.map((y) =>
          fetchFromMirrors(
            'list',
            {
              ...baseQueryParams,
              query_term: String(y),
              limit: String(perYearLimit),
              page: '1'
            },
            Boolean(options.bypassCache)
          ).then((json) => ({ year: y, json }))
        )
      );

      const deduped = new Map<number, Movie>();
      let sampledTotalCount = 0;
      let fulfilledCount = 0;

      for (const r of responses) {
        if (r.status !== 'fulfilled') continue;
        fulfilledCount++;
        const data = r.value.json?.data || {};
        sampledTotalCount += Number(data.movie_count) || 0;
        const cleaned = validateAndCleanMovies(data.movies || []).filter(
          (m) => m.year === r.value.year
        );
        for (const m of cleaned) {
          if (!deduped.has(m.id)) {
            deduped.set(m.id, m);
          }
        }
      }

      if (fulfilledCount > 0) {
        const refined = applyClientSideRefinements(Array.from(deduped.values()), params);
        const sorted = sortMovieList(refined, params.sort_by, params.order_by);
        const startIndex = (page - 1) * limit;
        const paginated = sorted.slice(startIndex, startIndex + limit);
        const scaledTotal =
          sampledYears.length > 0 && sampledYears.length < totalSpan
            ? Math.round((sampledTotalCount * totalSpan) / sampledYears.length)
            : sampledTotalCount;

        return {
          movies: paginated,
          totalCount: Math.max(sorted.length, scaledTotal),
          limit,
          page
        };
      }
    }

    const queryParams: Record<string, string> = {
      ...baseQueryParams,
      page: page.toString(),
      limit: limit.toString()
    };

    if (hasTextQuery) {
      queryParams.query_term = params.query_term!.trim();
    } else if (exactYear !== null) {
      queryParams.query_term = String(exactYear);
    }

    const json = await fetchFromMirrors('list', queryParams, Boolean(options.bypassCache));
    const data = json?.data || {};
    const rawMovies = data.movies || [];
    const movies = applyClientSideRefinements(validateAndCleanMovies(rawMovies), params);

    return {
      movies,
      totalCount: data.movie_count || movies.length,
      limit: data.limit || limit,
      page: data.page_number || page
    };
  } catch (err) {
    console.warn('Live API list fetch failed, utilizing resilient fallback dataset:', err);
    // If live API is down, filter fallback movies so user can still browse and test
    const filteredFallback = filterMoviesByParams(FALLBACK_FEATURED_MOVIES, params);

    // Pagination
    const totalCount = filteredFallback.length;
    const startIndex = (page - 1) * limit;
    const paginatedMovies = filteredFallback.slice(startIndex, startIndex + limit);

    return {
      movies: paginatedMovies,
      totalCount,
      limit,
      page
    };
  }
}

/**
 * Computes live download activity for a movie using torrent swarm peers (active downloaders)
 * and seeders across all available quality releases.
 */
export function getMovieActiveDownloadScore(movie: Movie): number {
  const torrents = Array.isArray(movie.torrents) ? movie.torrents : [];
  let totalSeeds = 0;
  let totalPeers = 0;
  for (const t of torrents) {
    totalSeeds += Math.max(0, Number(t?.seeds) || 0);
    totalPeers += Math.max(0, Number(t?.peers) || 0);
  }
  return totalPeers * 2 + totalSeeds;
}

/**
 * Ranks movies by most active download demand first, breaking ties by total download count,
 * upload recency, and movie ID for deterministic ordering.
 */
export function rankMoviesByActiveDownloads(movies: Movie[]): Movie[] {
  return [...movies].sort((a, b) => {
    const scoreDiff = getMovieActiveDownloadScore(b) - getMovieActiveDownloadScore(a);
    if (scoreDiff !== 0) return scoreDiff;

    const dlDiff = (Number(b.download_count) || 0) - (Number(a.download_count) || 0);
    if (dlDiff !== 0) return dlDiff;

    const dateA = Number(a.date_uploaded_unix) || Number(a.id) || 0;
    const dateB = Number(b.date_uploaded_unix) || Number(b.id) || 0;
    if (dateB !== dateA) return dateB - dateA;

    return (Number(b.id) || 0) - (Number(a.id) || 0);
  });
}

// Stable snapshot cache for "Recently Added & Latest Films" so pagination slices
// from one consistent ranked pool instead of re-shuffling items between page clicks.
interface ActiveRecentPoolSnapshot {
  timestamp: number;
  rankedPool: Movie[];
  poolIds: Set<number>;
  totalCount: number;
}

const ACTIVE_RECENT_POOL_TTL_MS = 5 * 60 * 1000; // 5 minutes
const activeRecentPoolCache = new Map<string, ActiveRecentPoolSnapshot>();
const activeRecentPoolInFlight = new Map<string, Promise<ActiveRecentPoolSnapshot | null>>();

function getActiveRecentPoolKey(params: Partial<FilterParams>): string {
  return JSON.stringify({
    genre: params.genre || 'All',
    quality: params.quality || 'All',
    minimum_rating: params.minimum_rating || 0,
    language: params.language || 'All',
    runtime_bracket: params.runtime_bracket || 'all',
    codec: params.codec || 'all'
  });
}

async function getOrBuildActiveRecentPool(
  params: Partial<FilterParams>,
  bypassCache: boolean
): Promise<ActiveRecentPoolSnapshot | null> {
  const poolKey = getActiveRecentPoolKey(params);

  if (!bypassCache) {
    const cached = activeRecentPoolCache.get(poolKey);
    if (cached && Date.now() - cached.timestamp < ACTIVE_RECENT_POOL_TTL_MS) {
      return cached;
    }
    const existing = activeRecentPoolInFlight.get(poolKey);
    if (existing) {
      return existing;
    }
  }

  const baseParams: Partial<FilterParams> = {
    ...params,
    sort_by: 'date_added',
    order_by: 'desc',
    limit: 50
  };

  const fetchPoolPage = async (poolPage: number) => {
    try {
      return await fetchMovies({ ...baseParams, page: poolPage }, { bypassCache });
    } catch {
      // Retry once on transient failure so we don't produce a partial overlapping pool
      return await fetchMovies({ ...baseParams, page: poolPage }, { bypassCache: true });
    }
  };

  const promise = (async (): Promise<ActiveRecentPoolSnapshot | null> => {
    try {
      const [firstRes, secondRes] = await Promise.allSettled([
        fetchPoolPage(1),
        fetchPoolPage(2)
      ]);

      // Require BOTH pool pages so the ranked snapshot exactly covers YTS indices [0..99]
      // and never overlaps with raw page 3+ / page 6+ requests.
      if (firstRes.status !== 'fulfilled' || secondRes.status !== 'fulfilled') {
        return null;
      }

      const poolMap = new Map<number, Movie>();
      let totalCount = 0;

      for (const res of [firstRes, secondRes]) {
        totalCount = Math.max(totalCount, res.value.totalCount || 0);
        for (const m of res.value.movies || []) {
          if (m?.id && !poolMap.has(m.id)) {
            poolMap.set(m.id, m);
          }
        }
      }

      if (poolMap.size === 0) {
        return null;
      }

      const rankedPool = rankMoviesByActiveDownloads(Array.from(poolMap.values()));
      const poolIds = new Set<number>(rankedPool.map((m) => m.id));
      const snapshot: ActiveRecentPoolSnapshot = {
        timestamp: Date.now(),
        rankedPool,
        poolIds,
        totalCount: totalCount || rankedPool.length
      };

      if (activeRecentPoolCache.size > 24) {
        const oldestKey = activeRecentPoolCache.keys().next().value;
        if (oldestKey) activeRecentPoolCache.delete(oldestKey);
      }
      activeRecentPoolCache.set(poolKey, snapshot);
      return snapshot;
    } finally {
      if (activeRecentPoolInFlight.get(poolKey) === promise) {
        activeRecentPoolInFlight.delete(poolKey);
      }
    }
  })();

  activeRecentPoolInFlight.set(poolKey, promise);
  return promise;
}

/**
 * Fetches recent catalog uploads and ranks them by live download activity
 * (active peers + seeders) so "Recently Added & Latest Films" surfaces the
 * most actively downloaded movies from recent uploads without repeating titles across pages.
 */
export async function fetchActiveRecentMovies(
  params: Partial<FilterParams> = {},
  options: { bypassCache?: boolean } = {}
): Promise<{
  movies: Movie[];
  totalCount: number;
  limit: number;
  page: number;
}> {
  const limit = Math.max(1, params.limit || 20);
  const page = Math.max(1, params.page || 1);
  const startIndex = (page - 1) * limit;
  const bypassCache = Boolean(options.bypassCache);

  const pool = await getOrBuildActiveRecentPool(params, bypassCache);

  if (pool && pool.rankedPool.length > 0) {
    // Pages fully contained within the pinned ranked snapshot (e.g. pages 1–5 at limit 20, pages 1–2 at limit 50)
    if (startIndex + limit <= pool.rankedPool.length) {
      return {
        movies: pool.rankedPool.slice(startIndex, startIndex + limit),
        totalCount: pool.totalCount,
        limit,
        page
      };
    }

    // Boundary page straddling the end of the snapshot (e.g. page 4 at limit 30: [90..119])
    if (startIndex < pool.rankedPool.length) {
      const head = pool.rankedPool.slice(startIndex);
      const needed = limit - head.length;
      const tailRes = await fetchMovies(
        { ...params, sort_by: 'date_added', order_by: 'desc', limit: 50, page: 3 },
        options
      );
      const seenIds = new Set<number>(pool.poolIds);
      const tail: Movie[] = [];
      for (const m of tailRes.movies || []) {
        if (m?.id && !seenIds.has(m.id)) {
          seenIds.add(m.id);
          tail.push(m);
          if (tail.length >= needed) break;
        }
      }
      return {
        movies: [...head, ...tail],
        totalCount: Math.max(pool.totalCount, tailRes.totalCount || 0),
        limit,
        page
      };
    }

    // Pages strictly after the pinned snapshot: fetch raw catalog page and exclude any pooled IDs
    const fallbackRes = await fetchMovies(
      { ...params, sort_by: 'date_added', order_by: 'desc', limit, page },
      options
    );
    const deduped = (fallbackRes.movies || []).filter((m) => m?.id && !pool.poolIds.has(m.id));
    return {
      ...fallbackRes,
      totalCount: Math.max(pool.totalCount, fallbackRes.totalCount || 0),
      movies: deduped
    };
  }

  // Clean non-overlapping fallback when the 2-page pool could not be loaded completely
  return await fetchMovies(
    { ...params, sort_by: 'date_added', order_by: 'desc', limit, page },
    options
  );
}

export async function fetchMovieDetails(movieId: number | string): Promise<Movie | null> {
  try {
    const json = await fetchFromMirrors('details', {
      movie_id: movieId.toString(),
      with_images: 'true',
      with_cast: 'true'
    });
    const movie = json?.data?.movie;
    if (!movie || typeof movie !== 'object') return null;
    const validated = validateAndCleanMovies([movie]);
    const resolved = validated[0] || null;
    if (resolved) {
      cacheMovieForSlug(resolved);
    }
    return resolved;
  } catch (err) {
    console.warn(`Movie details could not be retrieved for ID ${movieId}:`, err);
    return null;
  }
}

export async function fetchMovieSuggestions(movieId: number | string): Promise<Movie[]> {
  try {
    const json = await fetchFromMirrors('suggestions', {
      movie_id: movieId.toString()
    });
    const rawList = json?.data?.movies || [];
    return validateAndCleanMovies(rawList);
  } catch {
    return [];
  }
}

export async function fetchParentalGuides(movieId: number | string): Promise<ParentalGuide[]> {
  try {
    const json = await fetchFromMirrors('parental_guides', {
      movie_id: movieId.toString()
    });
    return json?.data?.parental_guides || [];
  } catch {
    return [];
  }
}

// In-memory cache for slug to movie resolution
const slugCache = new Map<string, Movie>();

export function cacheMovieForSlug(movie: Movie, explicitSlug?: string): void {
  if (!movie || typeof movie !== 'object') return;
  const keys = new Set<string>();
  if (explicitSlug) keys.add(slugify(explicitSlug));
  if (movie.slug) keys.add(slugify(movie.slug));
  if (movie.title) {
    keys.add(slugify(movie.year ? `${movie.title}-${movie.year}` : movie.title));
  }
  if (movie.title_english) {
    keys.add(slugify(movie.year ? `${movie.title_english}-${movie.year}` : movie.title_english));
  }
  keys.forEach((key) => {
    if (key) slugCache.set(key, movie);
  });
}

export function getCachedMovieBySlug(slug: string): Movie | null {
  const normalizedSlug = slugify(slug);
  if (!normalizedSlug) return null;
  return slugCache.get(normalizedSlug) || null;
}

function findVerifiedMovieMatch(
  movies: Movie[],
  normalizedSlug: string,
  titleQuery: string,
  year: number | null
): Movie | undefined {
  if (!movies.length) return undefined;
  const normalizedTitleQuery = slugify(titleQuery);

  // Closest exact slug match
  let matched = movies.find((m) => {
    const mSlug = slugify(m.slug || '');
    const computedSlug = slugify(`${m.title}-${m.year}`);
    const computedEnglishSlug = slugify(`${m.title_english || ''}-${m.year}`);
    return (
      mSlug === normalizedSlug ||
      computedSlug === normalizedSlug ||
      computedEnglishSlug === normalizedSlug
    );
  });

  // Fallback: match by title and year
  if (!matched && year) {
    matched = movies.find((m) => {
      const titleMatch =
        slugify(m.title) === normalizedTitleQuery ||
        slugify(m.title_english || '') === normalizedTitleQuery;
      return titleMatch && Number(m.year) === year;
    });
  }

  // Fallback: match by title alone
  if (!matched) {
    matched = movies.find(
      (m) =>
        slugify(m.title) === normalizedTitleQuery ||
        slugify(m.title_english || '') === normalizedTitleQuery
    );
  }

  return matched;
}

export async function fetchMovieBySlug(slug: string): Promise<Movie | null> {
  const normalizedSlug = slugify(slug);
  if (!normalizedSlug) return null;

  const cached = getCachedMovieBySlug(normalizedSlug);
  if (cached) {
    return cached;
  }

  try {
    const { titleQuery, year } = parseMovieSlug(normalizedSlug);
    if (!titleQuery) return null;

    let matchedMovie: Movie | undefined;

    // 1. Search by parsed title query + year
    if (year) {
      const res = await fetchMovies({
        query_term: titleQuery,
        year: String(year),
        limit: 25
      });
      matchedMovie = findVerifiedMovieMatch(res.movies || [], normalizedSlug, titleQuery, year);
    }

    // 2. Search by parsed title query without year constraint
    if (!matchedMovie) {
      const res = await fetchMovies({
        query_term: titleQuery,
        limit: 30
      });
      matchedMovie = findVerifiedMovieMatch(res.movies || [], normalizedSlug, titleQuery, year);
    }

    // 3. Fallback: try distinctive phrase chunks for titles with punctuation/commas
    if (!matchedMovie) {
      const words = titleQuery.split(/\s+/).filter(Boolean);
      const fallbackTerms = new Set<string>();
      if (words.length >= 3) {
        fallbackTerms.add(words.slice(0, 2).join(' '));
        fallbackTerms.add(words.slice(-2).join(' '));
      }
      const longestWords = [...words]
        .filter((w) => w.length >= 4 && !['with', 'from', 'that', 'this', 'your', 'into', 'over', 'when'].includes(w))
        .sort((a, b) => b.length - a.length)
        .slice(0, 2);
      longestWords.forEach((w) => fallbackTerms.add(w));

      for (const term of fallbackTerms) {
        const res = await fetchMovies({
          query_term: term,
          limit: 50
        });
        matchedMovie = findVerifiedMovieMatch(res.movies || [], normalizedSlug, titleQuery, year);
        if (matchedMovie) break;
      }
    }

    // 4. Fallback: scan recent uploads when year is recent (YTS search index can lag behind date_added)
    const currentYear = new Date().getFullYear();
    if (!matchedMovie && (!year || year >= currentYear - 1)) {
      for (let page = 1; page <= 3; page++) {
        const recentRes = await fetchMovies({
          sort_by: 'date_added',
          order_by: 'desc',
          limit: 50,
          page
        });
        matchedMovie = findVerifiedMovieMatch(recentRes.movies || [], normalizedSlug, titleQuery, year);
        if (matchedMovie || (recentRes.movies || []).length === 0) break;
      }
    }

    // 5. Fallback: check built-in featured catalog
    if (!matchedMovie) {
      matchedMovie = findVerifiedMovieMatch(FALLBACK_FEATURED_MOVIES, normalizedSlug, titleQuery, year);
    }

    // If no verified match found by slug or title, do not display an unrelated movie
    if (!matchedMovie) {
      return null;
    }

    // Fetch full details with cast, screenshots, etc.
    const fullMovie = await fetchMovieDetails(matchedMovie.id);
    const finalMovie = fullMovie || matchedMovie;

    cacheMovieForSlug(finalMovie, normalizedSlug);
    return finalMovie;
  } catch (err) {
    console.error(`Failed to fetch movie for slug ${slug}:`, err);
    return null;
  }
}

/**
 * Fetches filmography for an actor or director.
 * Uses the SPflix+ backend proxy (Wikidata graph + mirror index resolution)
 * with a resilient client-side Wikidata SPARQL + mirror fallback.
 */
export async function fetchFilmography(
  personName: string,
  role: 'director' | 'actor' | 'cast' = 'cast'
): Promise<Movie[]> {
  const trimmed = personName?.trim();
  if (!trimmed) return [];

  // 1. Primary: SPflix+ server API endpoint
  try {
    const res = await fetch(
      `/api/movies/filmography?name=${encodeURIComponent(trimmed)}&role=${encodeURIComponent(role)}`
    );
    if (res.ok) {
      const json = await res.json();
      const list = json?.data?.movies;
      if (Array.isArray(list) && list.length > 0) {
        return validateAndCleanMovies(list);
      }
    }
  } catch (err) {
    console.debug('Backend filmography fetch notice, attempting client fallback:', err);
  }

  // 2. Client-side fallback via Wikidata SPARQL
  try {
    const searchUrl = `https://www.wikidata.org/w/api.php?origin=*&action=wbsearchentities&search=${encodeURIComponent(
      trimmed
    )}&type=item&language=en&limit=1&format=json`;
    const searchRes = await fetch(searchUrl, { signal: AbortSignal.timeout(6000) });
    if (searchRes.ok) {
      const searchData = await searchRes.json();
      const qid = searchData?.search?.[0]?.id;
      if (qid) {
        const sparql = `SELECT DISTINCT ?movieLabel ?imdb ?year WHERE { VALUES ?prop { wdt:P161 wdt:P57 wdt:P725 } ?movie ?prop wd:${qid} ; wdt:P345 ?imdb . OPTIONAL { ?movie wdt:P577 ?pubDate . BIND(YEAR(?pubDate) AS ?year) } SERVICE wikibase:label { bd:serviceParam wikibase:language "en". } } ORDER BY DESC(?year) LIMIT 20`;
        const sparqlUrl = `https://query.wikidata.org/sparql?query=${encodeURIComponent(sparql)}&format=json`;
        const sparqlRes = await fetch(sparqlUrl, { signal: AbortSignal.timeout(8000) });
        if (sparqlRes.ok) {
          const sparqlData = await sparqlRes.json();
          const bindings = sparqlData?.results?.bindings || [];
          const imdbs: string[] = [];
          const seen = new Set<string>();
          for (const b of bindings) {
            const id = b.imdb?.value;
            if (id && /^tt\d+$/.test(id) && !seen.has(id)) {
              seen.add(id);
              imdbs.push(id);
            }
          }

          if (imdbs.length > 0) {
            const movieLookups = await Promise.all(
              imdbs.slice(0, 15).map(async (imdbId) => {
                try {
                  const res = await fetchMovies({ query_term: imdbId, limit: 1 });
                  return res.movies?.[0] || null;
                } catch {
                  return null;
                }
              })
            );
            const found = movieLookups.filter((m): m is Movie => Boolean(m));
            if (found.length > 0) {
              return validateAndCleanMovies(found);
            }
          }
        }
      }
    }
  } catch (clientErr) {
    console.debug('Client-side Wikidata search notice:', clientErr);
  }

  // 3. Fallback: Search direct title matches in SPflix+ catalog
  try {
    const directRes = await fetchMovies({ query_term: trimmed, limit: 20 });
    return directRes.movies || [];
  } catch {
    return [];
  }
}

