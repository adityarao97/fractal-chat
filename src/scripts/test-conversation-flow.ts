import { model } from '@/lib/ai';
import { generateText } from 'ai';
import * as dotenv from 'dotenv';

dotenv.config();

async function testConversationFlow() {
    console.log('🧪 Testing Conversation Flow with Classification\n');
    console.log('================================================\n\n');

    // Simulate a conversation like the user had
    const messages = [
        { role: 'user', content: 'How many years of experience do I have?' },
        { role: 'assistant', content: 'You have 5 years and 5 months of professional experience.' }
    ];

    // Now ask the Paris question
    console.log('Previous conversation:');
    console.log('User: How many years of experience do I have?');
    console.log('Assistant: You have 5 years and 5 months of professional experience.\n');

    const newQuery = "What is the capital city of France?";
    console.log(`User: ${newQuery}\n`);

    // Add the new message
    messages.push({ role: 'user', content: newQuery });

    // Step 1: Classify (using ONLY the last user message, not full history)
    const lastUserMessage = messages.filter(m => m.role === 'user').pop()?.content || '';

    const classificationPrompt = `Classify this user query into exactly ONE category:
        
Query: "${lastUserMessage}"

Categories:
- "exa": Use for current events, news, "latest", "recent", real-time information, trends, what's happening now
- "supermemory": Use ONLY for personal user information (their work experience, background, preferences, personal facts)
- "gemini": Use for general knowledge, definitions, explanations, how-to questions, historical facts

Respond with ONLY one word: exa, supermemory, or gemini`;

    console.log('Step 1: Classifying the new query...');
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

    // Step 2: Get response (with conversation history)
    console.log('Step 2: Getting Gemini response with conversation context...');
    const directResult = await generateText({
        model,
        messages, // Full conversation
    });

    console.log(`✓ Response: ${directResult.text}\n`);

    if (!directResult.text.toLowerCase().includes('paris')) {
        console.error('❌ FAIL: Response does not mention "Paris"');
        console.error('Full response:', directResult.text);
        process.exit(1);
    }

    console.log('✅ SUCCESS: Conversation flow test passed!');
    console.log('- Second query correctly classified as "gemini"');
    console.log('- Response correctly mentions "Paris"');
    console.log('- Conversation context was handled properly');
}

testConversationFlow().catch((error) => {
    console.error('❌ Test failed with error:', error);
    process.exit(1);
});
