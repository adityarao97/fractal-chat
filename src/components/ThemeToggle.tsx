'use client';

import { useTheme } from 'next-themes';
import { useState, useEffect } from 'react';
import {
    Palette, Moon, Ghost, Zap,
    Wand2, Skull, Terminal, Anchor,
    Sword, Flame, Crown, User, Loader2
} from 'lucide-react';
import { usePersonalTheme } from '@/hooks/usePersonalTheme';

interface ThemeToggleProps {
    userName?: string;
}

export function ThemeToggle({ userName }: ThemeToggleProps) {
    const { setTheme, theme } = useTheme();
    const [mounted, setMounted] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const { loading: themeLoading, generateTheme } = usePersonalTheme();

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    const userThemeId = userName?.toLowerCase() || 'personal';
    const userThemeName = userName || 'Personal';

    const themes = [
        { id: 'system', name: 'Default', icon: <Moon size={16} className="text-blue-500" /> },
        { id: userThemeId, name: `${userThemeName} (AI)`, icon: themeLoading ? <Loader2 size={16} className="text-purple-500 animate-spin" /> : <User size={16} className="text-purple-500" />, isPersonal: true },
        { id: 'clair-obscure', name: 'Clair Obscur', icon: <Ghost size={16} className="text-rose-500" /> },
        { id: 'batman', name: 'Batman', icon: <Zap size={16} className="text-yellow-400" /> },
        { id: 'harry-potter', name: 'Hogwarts', icon: <Wand2 size={16} className="text-amber-600" /> },
        { id: 'rdr2', name: 'Outlaw', icon: <Skull size={16} className="text-red-700" /> },
        { id: 'coding', name: 'Matrix', icon: <Terminal size={16} className="text-green-500" /> },
        { id: 'one-piece', name: 'Grand Line', icon: <Anchor size={16} className="text-blue-400" /> },
        { id: 'bleach', name: 'Soul Society', icon: <Sword size={16} className="text-sky-300" /> },
        { id: 'naruto', name: 'Will of Fire', icon: <Flame size={16} className="text-orange-500" /> },
        { id: 'solo-leveling', name: 'Monarch', icon: <Crown size={16} className="text-purple-500" /> },
    ];

    return (
        <div className="relative">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all bg-card border border-border text-foreground hover:bg-muted hover:text-primary"
            >
                <Palette size={14} />
                <span className="hidden sm:inline">Theme</span>
            </button>

            {isOpen && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
                    <div className="absolute top-full right-0 mt-2 w-36 bg-card border border-border rounded-xl shadow-2xl z-50 overflow-hidden">
                        <div className="flex flex-col p-1">
                            {themes.map((t) => (
                                <button
                                    key={t.id}
                                    onClick={async () => {
                                        if (t.isPersonal) {
                                            await generateTheme();
                                        }
                                        setTheme(t.id);
                                        setIsOpen(false);
                                    }}
                                    className={`flex items-center gap-3 px-3 py-2 text-xs text-left rounded-lg transition-colors hover:bg-secondary ${theme === t.id ? 'text-primary font-bold bg-secondary/50' : 'text-muted-foreground'}`}
                                    disabled={t.isPersonal && themeLoading}
                                >
                                    {t.icon}
                                    {t.name}
                                </button>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
