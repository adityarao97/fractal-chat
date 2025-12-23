import { google } from 'googleapis';

export async function getDailyCalendarEvents(timeMin: string, timeMax: string) {
    // Use Service Account authentication
    // Expects GOOGLE_CLIENT_EMAIL and GOOGLE_PRIVATE_KEY in environment variables
    const clientEmail = process.env.GOOGLE_CLIENT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'); // Handle newlines in env var

    if (!clientEmail || !privateKey) {
        console.warn('Google Credentials not found. Skipping Calendar fetch.');
        return [];
    }

    const jwtClient = new google.auth.JWT({
        email: clientEmail,
        key: privateKey,
        scopes: ['https://www.googleapis.com/auth/calendar.readonly'],
    });

    await jwtClient.authorize();

    const calendar = google.calendar({ version: 'v3', auth: jwtClient });

    try {
        const res = await calendar.events.list({
            calendarId: 'primary', // Assumes 'primary' calendar of the Service Account or needs delegation (Subject)
            // Note: If using Service Account, 'primary' is the Service Account's calendar.
            // To access a user's calendar, we need Domain-Wide Delegation and `subject` option in JWT.
            // For personal Gmail, we'd need OAuth2.
            // Assuming Service Account has been shared the calendar or using OAuth for now.
            // Let's stick to basic Service Account for simplicity, alerting user if they need DWD.
            timeMin,
            timeMax,
            singleEvents: true,
            orderBy: 'startTime',
        });

        return res.data.items || [];
    } catch (error) {
        console.error('Error fetching calendar events:', error);
        return [];
    }
}
