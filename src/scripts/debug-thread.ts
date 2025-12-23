import 'dotenv/config';
import { db } from '../db/drizzle';
import { messages } from '../db/schema';
import { eq, asc } from 'drizzle-orm';

const THREAD_ID = '19c29d3d-0dac-4813-8037-17a7c445d5fa'; // From user logs

async function main() {
    console.log(`Fetching messages for thread: ${THREAD_ID}`);
    const msgs = await db.select().from(messages).where(eq(messages.threadId, THREAD_ID)).orderBy(asc(messages.createdAt));

    console.log("--- Raw DB Messages ---");
    msgs.forEach((m, i) => {
        console.log(`[${i}] Role: ${m.role}, ID: ${m.id}`);
        console.log(`Content: ${m.content.substring(0, 200)}...`);
        console.log("-----------------------");
    });
}

main();
