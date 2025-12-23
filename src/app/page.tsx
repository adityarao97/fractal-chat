import { auth } from '@/lib/auth';
import { db } from '@/db/drizzle';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import FractalChat from '@/components/FractalChat';

export default async function Page({ searchParams }: { searchParams: Promise<{ threadId?: string }> }) {
    const session = await auth();

    if (session?.user?.id) {
        const user = await db.query.users.findFirst({
            where: eq(users.id, session.user.id)
        });

        // Ensure user completes onboarding
        if (user && user.onboardingCompleted !== 'true') {
            redirect('/onboarding');
        }
    }

    const userName = session?.user?.name?.split(' ')[0]; // Get first name
    const threadId = (await searchParams)?.threadId;

    return (
        <Suspense fallback={<div className="bg-black h-screen w-screen flex items-center justify-center text-white">Loading Fractal...</div>}>
            <FractalChat userName={userName} threadId={threadId} />
        </Suspense>
    );
}
