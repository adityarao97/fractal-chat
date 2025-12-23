
import 'dotenv/config';
import { db } from '../db/drizzle';
import { threads } from '../db/schema';
import { sql } from 'drizzle-orm';

async function main() {
    const threadId = "95dcf3a6-b74d-4aa5-b00b-39e5cf3e7394";
    const userId = "82800c8e-7086-449f-8911-dca8b8f8b6f9";
    const title = "Simulation Test Thread";

    console.log(`🚀 Attempting to insert thread ${threadId} for user ${userId}...`);

    try {
        const result = await db.insert(threads).values({
            id: threadId,
            userId: userId,
            title: title,
        }).returning();

        console.log("✅ Success! Result:", JSON.stringify(result, null, 2));
    } catch (error: any) {
        console.error("❌ INSERT FAILED!");
        console.error("Error Message:", error.message);
        console.error("Error Detail:", error.detail);
        console.error("Error Code:", error.code);
        console.error("Full Error:", error);
    } finally {
        process.exit(0);
    }
}

main();
