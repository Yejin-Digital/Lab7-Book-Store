const API_ORIGIN = 'https://api.itbook.store/1.0';
const DEV_PROXY_PREFIX = '/itbook';
const BASE_URL =
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV
    ? DEV_PROXY_PREFIX
    : API_ORIGIN;
const PROXIES = [
  (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url) => `https://thingproxy.freeboard.io/fetch/${url}`,
  (url) => `https://cors.isomorphic-git.org/${url}`,
  (url) => {
    const sanitized = url.replace(/^https?:\/\//i, '');
    return `https://r.jina.ai/https://${sanitized}`;
  },
];

class HttpError extends Error {
  constructor(status, statusText) {
    super(`Request failed with status ${status}`);
    this.name = 'HttpError';
    this.status = status;
    this.statusText = statusText;
  }
}

function isNetworkError(error) {
  if (!error) return false;
  if (error.name === 'TypeError') return true;
  const message = error.message || '';
  return (
    message.includes('Failed to fetch') ||
    message.includes('NetworkError') ||
    message.includes('Load failed')
  );
}

async function fetchJson(url, init) {
  const response = await fetch(url, {
    mode: 'cors',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      ...(init && init.headers),
    },
    ...init,
  });

  if (!response.ok) {
    throw new HttpError(response.status, response.statusText);
  }

  return await response.json();
}

async function request(endpoint, init) {
  const isAbsolute = endpoint.startsWith('http');
  const absoluteUrl = isAbsolute ? endpoint : `${API_ORIGIN}${endpoint}`;
  const requestUrl = isAbsolute ? endpoint : `${BASE_URL}${endpoint}`;

  try {
    return await fetchJson(requestUrl, init);
  } catch (error) {
    const shouldRetry =
      isNetworkError(error) ||
      (error instanceof HttpError &&
        [401, 403, 429, 503].includes(error.status));

    if (!shouldRetry) {
      throw error;
    }

    for (const makeProxyUrl of PROXIES) {
      try {
        const proxiedUrl = makeProxyUrl(absoluteUrl);
        return await fetchJson(proxiedUrl, init);
      } catch (proxyError) {
        if (!isNetworkError(proxyError)) {
          throw proxyError;
        }
      }
    }

    throw error;
  }
}

function createId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `itbook_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function mapSearchResultToPreview(book) {
  if (!book) {
    return null;
  }

  return {
    id: book.isbn13 || book.isbn10 || createId(),
    title: book.title || '',
    subtitle: book.subtitle || '',
    image: book.image || '',
    isbn13: book.isbn13 || '',
    url: book.url || '',
  };
}

export async function searchBooks(query, limit = 8, options = {}) {
  if (!query) {
    return [];
  }

  const { signal } = options;
  const cacheKey = `${query.toLowerCase()}::${limit}`;
  if (searchBooks.cache.has(cacheKey)) {
    return searchBooks.cache.get(cacheKey);
  }

  const searchEndpoint = `/search/${encodeURIComponent(query)}`;

  const data = await request(searchEndpoint, {
    signal,
  });

  if (!data?.books || !Array.isArray(data.books)) {
    return [];
  }

  const previews = data.books
    .map(mapSearchResultToPreview)
    .filter(Boolean)
    .slice(0, limit);

  searchBooks.cache.set(cacheKey, previews);

  return previews;
}

searchBooks.cache = new Map();

export async function fetchBookDetailByIsbn(isbn13, options = {}) {
  if (!isbn13) {
    throw new Error('ISBN13 is required to fetch book detail.');
  }

  const { signal } = options;
  const endpoint = `/books/${isbn13}`;

  return await request(endpoint, {
    signal,
  });
}
