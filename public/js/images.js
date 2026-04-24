import { clamp, getImageKeys, slugify } from './runtime.js';

const cache = new Map();
const DEFAULT_TTL = 1000 * 60 * 30;

function cacheKey(provider, query, count, orientation) {
    return [provider, slugify(query), count, orientation].join(':');
}

function readCache(key) {
    const now = Date.now();
    const memory = cache.get(key);
    if (memory && memory.expiresAt > now) {
        return memory.value;
    }

    try {
        const raw = localStorage.getItem(`fitzone:${key}`);
        if (!raw) {
            return null;
        }

        const parsed = JSON.parse(raw);
        if (!parsed || parsed.expiresAt <= now) {
            localStorage.removeItem(`fitzone:${key}`);
            return null;
        }

        cache.set(key, parsed);
        return parsed.value;
    } catch {
        return null;
    }
}

function writeCache(key, value, ttl = DEFAULT_TTL) {
    const record = { expiresAt: Date.now() + ttl, value };
    cache.set(key, record);

    try {
        localStorage.setItem(`fitzone:${key}`, JSON.stringify(record));
    } catch {
        // localStorage may be unavailable in private mode; silently ignore.
    }
}

function fallbackImage(query, width = 1200, height = 900) {
    const encoded = encodeURIComponent(query || 'fitness');
    return `https://source.unsplash.com/${width}x${height}/?${encoded}`;
}

async function fetchUnsplashImages(query, count, orientation, accessKey) {
    const url = new URL('https://api.unsplash.com/photos/random');
    url.searchParams.set('query', query);
    url.searchParams.set('count', String(count));
    url.searchParams.set('orientation', orientation);
    url.searchParams.set('content_filter', 'high');

    const response = await fetch(url.toString(), {
        headers: {
            Authorization: `Client-ID ${accessKey}`,
            'Accept-Version': 'v1'
        }
    });

    if (!response.ok) {
        throw new Error(`Unsplash request failed: ${response.status}`);
    }

    const payload = await response.json();
    const items = Array.isArray(payload) ? payload : [payload];

    return items
        .map((item) => ({
            url: item?.urls?.regular || item?.urls?.full || item?.urls?.small,
            alt: item?.alt_description || query,
            provider: 'unsplash',
            creditName: item?.user?.name || 'Unsplash creator',
            creditUrl: item?.user?.links?.html || 'https://unsplash.com'
        }))
        .filter((item) => Boolean(item.url));
}

async function fetchPexelsImages(query, count, orientation, apiKey) {
    const url = new URL('https://api.pexels.com/v1/search');
    url.searchParams.set('query', query);
    url.searchParams.set('per_page', String(count));
    url.searchParams.set('orientation', orientation);

    const response = await fetch(url.toString(), {
        headers: {
            Authorization: apiKey
        }
    });

    if (!response.ok) {
        throw new Error(`Pexels request failed: ${response.status}`);
    }

    const payload = await response.json();
    return (payload.photos || [])
        .map((item) => ({
            url: item?.src?.large2x || item?.src?.large || item?.src?.medium,
            alt: item?.alt || query,
            provider: 'pexels',
            creditName: item?.photographer || 'Pexels photographer',
            creditUrl: item?.photographer_url || 'https://www.pexels.com'
        }))
        .filter((item) => Boolean(item.url));
}

function normalizeImages(items, query, count) {
    const list = Array.isArray(items) ? items.slice(0, count) : [];
    while (list.length < count) {
        list.push({
            url: fallbackImage(`${query} fitness ${list.length + 1}`),
            alt: query,
            provider: 'fallback',
            creditName: 'Unsplash Source',
            creditUrl: 'https://unsplash.com'
        });
    }
    return list;
}

export async function getDynamicImages(query, count = 1, options = {}) {
    const orientation = options.orientation || 'landscape';
    const ttl = clamp(Number(options.ttl || DEFAULT_TTL), 1000 * 60, 1000 * 60 * 60 * 6);
    const keys = getImageKeys(options.config || {});
    const provider = keys.unsplash ? 'unsplash' : keys.pexels ? 'pexels' : 'fallback';
    const key = cacheKey(provider, query, count, orientation);
    const cached = readCache(key);

    if (cached) {
        return cached;
    }

    let images = [];
    try {
        if (keys.unsplash) {
            images = await fetchUnsplashImages(query, count, orientation, keys.unsplash);
        } else if (keys.pexels) {
            images = await fetchPexelsImages(query, count, orientation, keys.pexels);
        } else {
            images = normalizeImages([], query, count);
        }
    } catch {
        images = normalizeImages([], query, count);
    }

    const normalized = normalizeImages(images, query, count);
    writeCache(key, normalized, ttl);
    return normalized;
}

export async function getDynamicImage(query, options = {}) {
    const [image] = await getDynamicImages(query, 1, options);
    return image;
}

export async function applyDynamicImage(element, query, options = {}) {
    if (!element) {
        return null;
    }

    const image = await getDynamicImage(query, options);
    if (!image) {
        return null;
    }

    element.src = image.url;
    element.alt = image.alt || query;
    element.dataset.creditName = image.creditName || '';
    element.dataset.creditUrl = image.creditUrl || '';
    element.classList.remove('is-loading');
    return image;
}
