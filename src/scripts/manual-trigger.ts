
import 'dotenv/config';
import { generateResponse } from '../app/actions';

const THREAD_ID = "2a887b28-0b9d-4066-9d82-de26d6b86e2b";

async function main() {
    console.log("Testing generateResponse for thread:", THREAD_ID);
    try {
        const result = await generateResponse(THREAD_ID);
        console.log("Success:", result);
    } catch (e) {
        console.error("Failed:", e);
    }
}
main();
