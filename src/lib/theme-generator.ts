import { generateText } from 'ai';
import { google } from '@ai-sdk/google';
import { recallMemory } from '@/lib/supermemory';

export interface PersonalTheme {
    colors: {
        background: string;
        foreground: string;
        card: string;
        cardForeground: string;
        primary: string;
        primaryForeground: string;
        secondary: string;
        secondaryForeground: string;
        muted: string;
        mutedForeground: string;
        accent: string;
        accentForeground: string;
        destructive: string;
        destructiveForeground: string;
        border: string;
        input: string;
        ring: string;
    };
    aesthetic: {
        radius: string;
        opacity: number;
    };
    name: string;
    description: string;
}

export async function fetchUserProfile(userName: string, userId: string): Promise<string> {
    try {
        const profileQuery = `Tell me about ${userName}'s personality, interests, hobbies, work, and aesthetic preferences`;
        const result = await recallMemory(profileQuery, userId);

        if (!result?.results || result.results.length === 0) {
            return `User name: ${userName}. No specific profile information available yet.`;
        }

        return result.results.map((r: { memory: string }) => r.memory).join('\n');
    } catch (error) {
        console.error('Failed to fetch user profile:', error);
        return `User name: ${userName}. Profile fetch failed.`;
    }
}

export async function synthesizeTheme(profileData: string, userName: string): Promise<PersonalTheme> {
    const prompt = `You are a UI/UX designer creating a personalized theme for a chat application.

User Profile:
${profileData}

Based on this profile, design a cohesive color theme that reflects their personality, interests, and aesthetic preferences.

Requirements:
- Use dark mode colors (background should be dark)
- All colors must be valid CSS color values (hex or hsl)
- The theme should feel personal and unique to this user
- Consider their interests when choosing accent colors
- Make it professional but personalized

Respond with a JSON object matching this exact structure:
{
  "name": "${userName}",
  "description": "Brief description of the theme inspiration (1 sentence)",
  "colors": {
    "background": "#...",
    "foreground": "#...",
    "card": "#...",
    "cardForeground": "#...",
    "primary": "#...",
    "primaryForeground": "#...",
    "secondary": "#...",
    "secondaryForeground": "#...",
    "muted": "#...",
    "mutedForeground": "#...",
    "accent": "#...",
    "accentForeground": "#...",
    "destructive": "#...",
    "destructiveForeground": "#...",
    "border": "#...",
    "input": "#...",
    "ring": "#..."
  },
  "aesthetic": {
    "radius": "0.5rem",
    "opacity": 0.15
  }
}`;

    try {
        const { text } = await generateText({
            model: google('gemini-2.0-flash-exp'),
            prompt,
            temperature: 0.7,
        });

        // Extract JSON from response
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
            throw new Error('No JSON found in response');
        }

        const theme = JSON.parse(jsonMatch[0]) as PersonalTheme;
        return theme;
    } catch (error) {
        console.error('Theme synthesis failed:', error);
        // Return a default personalized theme
        return {
            name: userName,
            description: 'A personalized theme created just for you',
            colors: {
                background: '#0a0a0f',
                foreground: '#e8e8f0',
                card: '#15151f',
                cardForeground: '#e8e8f0',
                primary: '#6366f1',
                primaryForeground: '#ffffff',
                secondary: '#1e1e2e',
                secondaryForeground: '#a8a8c0',
                muted: '#1a1a28',
                mutedForeground: '#6b6b8f',
                accent: '#8b5cf6',
                accentForeground: '#ffffff',
                destructive: '#ef4444',
                destructiveForeground: '#ffffff',
                border: '#2a2a3f',
                input: '#15151f',
                ring: '#6366f1',
            },
            aesthetic: {
                radius: '0.5rem',
                opacity: 0.15,
            },
        };
    }
}

export async function generatePersonalTheme(userName: string, userId: string): Promise<PersonalTheme> {
    const profileData = await fetchUserProfile(userName, userId);
    const theme = await synthesizeTheme(profileData, userName);
    return theme;
}

export function themeToCSS(theme: PersonalTheme): string {
    const { colors, aesthetic } = theme;

    return `
[data-theme='${theme.name.toLowerCase()}'] {
  --background: ${colors.background};
  --foreground: ${colors.foreground};
  --card: ${colors.card};
  --card-foreground: ${colors.cardForeground};
  --popover: ${colors.card};
  --popover-foreground: ${colors.cardForeground};
  --primary: ${colors.primary};
  --primary-foreground: ${colors.primaryForeground};
  --secondary: ${colors.secondary};
  --secondary-foreground: ${colors.secondaryForeground};
  --muted: ${colors.muted};
  --muted-foreground: ${colors.mutedForeground};
  --accent: ${colors.accent};
  --accent-foreground: ${colors.accentForeground};
  --destructive: ${colors.destructive};
  --destructive-foreground: ${colors.destructiveForeground};
  --border: ${colors.border};
  --input: ${colors.input};
  --ring: ${colors.ring};
  --radius: ${aesthetic.radius};
  
  --bg-pattern: radial-gradient(circle at 50% 50%, ${colors.primary}22 0%, transparent 60%);
  --bg-pattern-opacity: ${aesthetic.opacity};
}
  `.trim();
}
