import { model } from '@/lib/ai';
import { generateText } from 'ai';
import * as dotenv from 'dotenv';

dotenv.config();

async function testDirectGemini() {
    console.log('🧪 Testing Direct Gemini Classification\n');
    console.log('===================================\n\n');

    // Test the classification itself
    const query = "What is the capital city of France?";

    const classificationPrompt = `Classify this user query into exactly ONE category:
        
Query: "${query}"

Categories:
- "exa": Use for current events, news, "latest", "recent", real-time information, trends, what's happening now
- "supermemory": Use ONLY for personal user information (their work experience, background, preferences, personal facts)
- "gemini": Use for general knowledge, definitions, explanations, how-to questions, historical facts

Respond with ONLY one word: exa, supermemory, or gemini`;

    console.log('Step 1: Classifying query...');
    const classification = await generateText({
        model,
        prompt: classificationPrompt,
    });

    const category = classification.text.trim().toLowerCase();
    console.log(`✓ Classified as: "${category}"\n`);

    if (category !== 'gemini') {
        console.error(`❌ FAIL: Expected "gemini" but got "${category}"`);
        process.exit(1);
    }

    // Test direct Gemini response
    console.log('Step 2: Getting direct Gemini response...');
    const directResult = await generateText({
        model,
        messages: [
            { role: 'user', content: query }
        ],
    });

    console.log(`✓ Response: ${directResult.text}\n`);

    if (!directResult.text.toLowerCase().includes('paris')) {
        console.error('❌ FAIL: Response does not mention "Paris"');
        process.exit(1);
    }

    console.log('✅ SUCCESS: All tests passed!');
    console.log('- Query correctly classified as "gemini"');
    console.log('- Direct Gemini response mentions "Paris"');
}

testDirectGemini().catch((error) => {
    console.error('❌ Test failed with error:', error);
    process.exit(1);
});
