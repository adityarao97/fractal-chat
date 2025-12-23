
import 'dotenv/config';
import { db } from '../db/drizzle';
import { sql } from 'drizzle-orm';

async function reset() {
    console.log("⚠️  Dropping account table...");
    try {
        await db.execute(sql`DROP TABLE IF EXISTS "account" CASCADE`);
        console.log("✅ Account table dropped.");
        process.exit(0);
    } catch (error) {
        console.error("❌ Failed to drop table:", error);
        process.exit(1);
    }
}

reset();
