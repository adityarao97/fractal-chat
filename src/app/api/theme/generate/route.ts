import { NextRequest, NextResponse } from 'next/server';
import { generatePersonalTheme, themeToCSS } from '@/lib/theme-generator';
import { auth } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
    try {
        const session = await auth();

        if (!session?.user?.name || !session?.user?.id) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            );
        }

        const userName = session.user.name;
        const userId = session.user.id;

        // Generate personal theme
        const theme = await generatePersonalTheme(userName, userId);
        const css = themeToCSS(theme);

        return NextResponse.json({
            theme,
            css,
            success: true,
        });
    } catch (error) {
        console.error('Theme generation failed:', error);
        return NextResponse.json(
            { error: 'Theme generation failed', details: error instanceof Error ? error.message : 'Unknown error' },
            { status: 500 }
        );
    }
}
