
import 'dotenv/config';
import { db } from '../db/drizzle';
import { users } from '../db/schema';

async function main() {
    try {
        const allUsers = await db.select().from(users);
        console.log("Users found:", JSON.stringify(allUsers, null, 2));
    } catch (error) {
        console.error("Error fetching users:", error);
    }
}

main();
