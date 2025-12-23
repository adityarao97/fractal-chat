import 'dotenv/config';
import { db } from '../db/drizzle';
import { messages } from '../db/schema';
import { eq } from 'drizzle-orm';

const MESSAGE_ID = '8806de76-c023-49e7-a26e-cb7d2904a297';

async function main() {
    console.log(`Deleting orphan tool result message: ${MESSAGE_ID}`);
    await db.delete(messages).where(eq(messages.id, MESSAGE_ID));
    console.log("Deleted.");
}

main();
