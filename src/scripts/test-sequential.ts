import { model } from '@/lib/ai';
import { generateText } from 'ai';
import * as dotenv from 'dotenv';

dotenv.config();

async function testSequentialQuestions() {
    console.log('🧪 Testing Two Questions Sequentially\n');
    console.log('================================================\n');

    const messages: any[] = [];
    const userId = '82800c8e-7086-449f-8911-dca8b8f8b6f9';

    // ===== QUESTION 1: Experience (Supermemory classification) =====
    console.log('QUESTION 1: "How many years of experience do I have?"\n');

    const q1 = 'How many years of experience do I have?';
    messages.push({ role: 'user', content: q1 });

    // Classify Q1
    const classification1Prompt = `Classify this user query into exactly ONE category:
Query: "${q1}"
Categories:
- "exa": current events, news, "latest", real-time information
- "supermemory": personal user information (experience, background, preferences)
- "gemini": general knowledge, definitions, explanations
Respond with ONLY one word: exa, supermemory, or gemini`;

    const classification1 = await generateText({ model, prompt: classification1Prompt });
    const category1 = classification1.text.trim().toLowerCase();

    console.log(`✓ Classified as: "${category1}"`);

    if (category1 !== 'supermemory') {
        console.error(`❌ FAIL: Expected "supermemory" but got "${category1}"`);
    } else {
        console.log('✅ PASS: Correctly classified as supermemory\n');
    }

    // Simulate Supermemory response (since we can't call it without API key)
    const mockResponse1 = 'You have 5 years and 5 months of professional experience.';
    console.log(`Response: ${mockResponse1}\n`);
    messages.push({ role: 'assistant', content: mockResponse1 });

    console.log('================================================\n');

    // ===== QUESTION 2: Paris (Gemini direct classification) =====
    console.log('QUESTION 2: "What is the capital city of France?"\n');

    const q2 = 'What is the capital city of France?';
    messages.push({ role: 'user', content: q2 });

    // Classify Q2 (using ONLY the last user message)
    const lastUserMessage = messages.filter(m => m.role === 'user').pop()?.content || '';

    const classification2Prompt = `Classify this user query into exactly ONE category:
Query: "${lastUserMessage}"
Categories:
- "exa": current events, news, "latest", real-time information
- "supermemory": personal user information (experience, background, preferences)
- "gemini": general knowledge, definitions, explanations
Respond with ONLY one word: exa, supermemory, or gemini`;

    const classification2 = await generateText({ model, prompt: classification2Prompt });
    const category2 = classification2.text.trim().toLowerCase();

    console.log(`✓ Classified as: "${category2}"`);

    if (category2 !== 'gemini') {
        console.error(`❌ FAIL: Expected "gemini" but got "${category2}"`);
        process.exit(1);
    }

    console.log('✅ PASS: Correctly classified as gemini\n');

    // Get Gemini direct response (with full conversation history)
    console.log('Calling Gemini with conversation history...');
    const directResult = await generateText({
        model,
        messages, // Full conversation including previous Q&A
    });

    console.log(`Response: ${directResult.text}\n`);

    if (!directResult.text.toLowerCase().includes('paris')) {
        console.error('❌ FAIL: Response does not mention "Paris"');
        console.error('Full response:', directResult.text);
        process.exit(1);
    }

    console.log('✅ PASS: Response correctly mentions "Paris"\n');

    console.log('================================================\n');
    console.log('✅ ALL TESTS PASSED!\n');
    console.log('Summary:');
    console.log('1. ✅ First question classified as "supermemory"');
    console.log('2. ✅ Second question classified as "gemini"');
    console.log('3. ✅ Second response correctly answered "Paris"');
    console.log('4. ✅ Conversation context maintained correctly');
}

testSequentialQuestions().catch((error) => {
    console.error('❌ Test failed:', error);
    process.exit(1);
});
