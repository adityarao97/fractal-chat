
import 'dotenv/config';
import { db } from '../db/drizzle';
import { messages, threads } from '../db/schema';
import { sql } from 'drizzle-orm';

async function clearChats() {
    console.log('🗑️  Clearing all chat messages and threads...');

    try {
        // Delete all messages first (though cascade might handle it, explicit is clearer)
        const deletedMessages = await db.delete(messages).returning();
        console.log(`✅ Deleted ${deletedMessages.length} messages.`);

        // Delete all threads
        const deletedThreads = await db.delete(threads).returning();
        console.log(`✅ Deleted ${deletedThreads.length} threads.`);

        console.log('🎉 Chat history cleared successfully! User profile and memory are intact.');
    } catch (error) {
        console.error('❌ Error clearing chats:', error);
    } finally {
        process.exit(0);
    }
}

clearChats();
