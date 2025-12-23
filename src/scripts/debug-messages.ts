
import 'dotenv/config';
import { db } from '../db/drizzle';
import { messages } from '../db/schema';
import { desc } from 'drizzle-orm';

async function main() {
    try {
        const msgs = await db.select().from(messages).orderBy(desc(messages.createdAt)).limit(10);
        console.log(JSON.stringify(msgs, null, 2));
    } catch (error) {
        console.error(error);
    }
}
main();
