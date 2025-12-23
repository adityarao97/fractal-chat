import { useState, useEffect, useCallback } from 'react';
import { PersonalTheme } from '@/lib/theme-generator';

const CACHE_KEY = 'personal_theme';
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

interface CachedTheme {
    theme: PersonalTheme;
    css: string;
    timestamp: number;
}

export function usePersonalTheme() {
    const [theme, setTheme] = useState<PersonalTheme | null>(null);
    const [css, setCSS] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadFromCache = useCallback((): CachedTheme | null => {
        try {
            const cached = localStorage.getItem(CACHE_KEY);
            if (!cached) return null;

            const parsed: CachedTheme = JSON.parse(cached);
            const age = Date.now() - parsed.timestamp;

            if (age > CACHE_DURATION) {
                localStorage.removeItem(CACHE_KEY);
                return null;
            }

            return parsed;
        } catch {
            return null;
        }
    }, []);

    const saveToCache = useCallback((theme: PersonalTheme, css: string) => {
        const cached: CachedTheme = {
            theme,
            css,
            timestamp: Date.now(),
        };
        localStorage.setItem(CACHE_KEY, JSON.stringify(cached));
    }, []);

    const generateTheme = useCallback(async (force = false) => {
        setLoading(true);
        setError(null);

        try {
            // Check cache first
            if (!force) {
                const cached = loadFromCache();
                if (cached) {
                    setTheme(cached.theme);
                    setCSS(cached.css);
                    injectCSS(cached.css);
                    setLoading(false);
                    return;
                }
            }

            // Generate new theme
            const response = await fetch('/api/theme/generate', {
                method: 'POST',
            });

            if (!response.ok) {
                throw new Error('Failed to generate theme');
            }

            const data = await response.json();
            setTheme(data.theme);
            setCSS(data.css);
            saveToCache(data.theme, data.css);
            injectCSS(data.css);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error');
        } finally {
            setLoading(false);
        }
    }, [loadFromCache, saveToCache]);

    const injectCSS = useCallback((cssContent: string) => {
        // Remove existing personal theme style
        const existing = document.getElementById('personal-theme-style');
        if (existing) {
            existing.remove();
        }

        // Inject new style
        const style = document.createElement('style');
        style.id = 'personal-theme-style';
        style.textContent = cssContent;
        document.head.appendChild(style);
    }, []);

    const clearCache = useCallback(() => {
        localStorage.removeItem(CACHE_KEY);
        setTheme(null);
        setCSS(null);
    }, []);

    return {
        theme,
        css,
        loading,
        error,
        generateTheme,
        clearCache,
    };
}
