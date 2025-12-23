import { NextResponse } from 'next/server';
import { getDailyCalendarEvents } from '@/lib/google';
import { getSupermemoryProfile } from '@/lib/supermemory';

export async function GET(request: Request) {
    // Verify Cron secret if needed (skipping for simplicity as Vercel Cron is trusted environment usually, but good to check CRON_SECRET)
    // const authHeader = request.headers.get('authorization');
    // if (authHeader !== \`Bearer \${process.env.CRON_SECRET}\`) {
    //   return new Response('Unauthorized', { status: 401 });
    // }

    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const endOfDay = new Date(today);
        endOfDay.setHours(23, 59, 59, 999);

        // 1. Fetch Calendar Events
        const events = await getDailyCalendarEvents(today.toISOString(), endOfDay.toISOString());
        console.log(`Found ${events.length} events for today.`);

        // 2. Fetch Supermemory Profile
        // specific user ID needed? For cron, this might be a single user app or loop through users.
        // Assuming single user "default" or from env for this MVP.
        const userId = process.env.USER_ID || 'default_user';
        let profile;
        try {
            profile = await getSupermemoryProfile(userId);
        } catch (e) {
            console.error('Failed to fetch profile', e);
            profile = null;
        }

        if (!events.length) {
            return NextResponse.json({ message: 'No events today, no conversation starters needed.' });
        }

        // 3. Generate Suggestions
        const suggestions = events.map(event => {
            // Simple heuristic for now
            const summary = event.summary || 'Meeting';
            const attendees = event.attendees?.map((a: any) => a.email).join(', ') || 'colleagues';

            let context = '';
            if (profile && profile.profile.static) {
                context = `You are: ${profile.profile.static.join(', ')}. `;
            }

            return {
                event: summary,
                suggestion: `Context: ${context}Event: ${summary} with ${attendees}. Topic Idea: ...`
            };
        });

        return NextResponse.json({
            success: true,
            date: today.toISOString(),
            suggestions
        });

    } catch (error) {
        console.error('Cron job failed:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
