// Browser-safe configuration helpers for local development and Vercel.
// The browser app loads values from:
// 1. window.__FITZONE_CONFIG__ / window.FITZONE_CONFIG
// 2. /api/env on Vercel
// 3. local fallback defaults for development

export const TABLES = Object.freeze({
    PROFILES: 'profiles',
    TRAINERS: 'trainers',
    BOOKINGS: 'bookings',
    CLASSES: 'classes',
    MEMBERSHIP_PLANS: 'membership_plans',
    WORKOUT_PLANS: 'workout_plans',
    TESTIMONIALS: 'testimonials'
});

export const DEFAULT_CONFIG = Object.freeze({
    SUPABASE_URL: 'https://your-project.supabase.co',
    SUPABASE_ANON_KEY: 'your-anon-key',
    UNSPLASH_ACCESS_KEY: '',
    PEXELS_API_KEY: '',
    IMAGE_API_KEY: ''
});

function pickConfig(source) {
    if (!source || typeof source !== 'object') {
        return {};
    }

    return {
        SUPABASE_URL: source.SUPABASE_URL || source.supabaseUrl || '',
        SUPABASE_ANON_KEY: source.SUPABASE_ANON_KEY || source.supabaseAnonKey || '',
        UNSPLASH_ACCESS_KEY: source.UNSPLASH_ACCESS_KEY || source.unsplashAccessKey || '',
        PEXELS_API_KEY: source.PEXELS_API_KEY || source.pexelsApiKey || '',
        IMAGE_API_KEY: source.IMAGE_API_KEY || source.imageApiKey || ''
    };
}

export async function loadRuntimeConfig() {
    const inlineConfig = pickConfig(window.__FITZONE_CONFIG__ || window.FITZONE_CONFIG);

    let remoteConfig = {};
    try {
        const response = await fetch('/api/env', { cache: 'no-store' });
        if (response.ok) {
            remoteConfig = pickConfig(await response.json());
        }
    } catch {
        remoteConfig = {};
    }

    const merged = {
        ...DEFAULT_CONFIG,
        ...remoteConfig,
        ...inlineConfig
    };

    return {
        ...merged,
        SUPABASE_URL: merged.SUPABASE_URL || DEFAULT_CONFIG.SUPABASE_URL,
        SUPABASE_ANON_KEY: merged.SUPABASE_ANON_KEY || DEFAULT_CONFIG.SUPABASE_ANON_KEY
    };
}

export function isSupabaseConfigured(config) {
    return Boolean(
        config &&
        config.SUPABASE_URL &&
        config.SUPABASE_URL !== DEFAULT_CONFIG.SUPABASE_URL &&
        config.SUPABASE_ANON_KEY &&
        config.SUPABASE_ANON_KEY !== DEFAULT_CONFIG.SUPABASE_ANON_KEY
    );
}

export function getImageKeys(config) {
    const imageKey = config?.IMAGE_API_KEY || '';
    return {
        unsplash: config?.UNSPLASH_ACCESS_KEY || imageKey,
        pexels: config?.PEXELS_API_KEY || imageKey
    };
}

export function safeParseJson(value, fallback = null) {
    if (typeof value !== 'string') {
        return fallback;
    }

    try {
        return JSON.parse(value);
    } catch {
        return fallback;
    }
}

export function formatMoney(value) {
    const number = Number(value || 0);
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0
    }).format(number);
}

export function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

export function slugify(value) {
    return String(value || '')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
}

export function toSentence(value) {
    if (!value) {
        return '';
    }

    return String(value)
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}
