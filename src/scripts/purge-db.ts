import 'dotenv/config';
import { db } from '../db/drizzle';
import { users, accounts, sessions, verificationTokens, threads, messages, userFacts } from '../db/schema';
import { sql } from 'drizzle-orm';

async function purge() {
    console.log("⚠️  PURGING DATABASE...");

    try {
        // Delete in order to avoid foreign key constraints (though cascade might handle it, better safe)
        // Child tables first
        console.log("Deleting messages...");
        await db.delete(messages);

        console.log("Deleting user facts...");
        await db.delete(userFacts);

        console.log("Deleting threads...");
        await db.delete(threads);

        console.log("Deleting accounts...");
        await db.delete(accounts);

        console.log("Deleting sessions...");
        await db.delete(sessions);

        console.log("Deleting verification tokens...");
        await db.delete(verificationTokens);

        console.log("Deleting users...");
        await db.delete(users);

        console.log("✅ Database purged successfully.");
        process.exit(0);
    } catch (error) {
        console.error("❌ Failed to purge database:", error);
        process.exit(1);
    }
}

purge();
