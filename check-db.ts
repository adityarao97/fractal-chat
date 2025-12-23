
import postgres from 'postgres';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config();

const url = process.env.DATABASE_URL;
if (!url) {
    console.error('DATABASE_URL is not set!');
    process.exit(1);
}

const sql = postgres(url);

async function check() {
    try {
        const result = await sql`SELECT 1 as result`;
        console.log('Connection successful. Result:', result);
    } catch (e: any) {
        console.error('Connection failed:', e);
    }
    process.exit(0);
}

check();
