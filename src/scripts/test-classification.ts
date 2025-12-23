import { orchestrator } from '@/lib/agent/router';
import * as dotenv from 'dotenv';

dotenv.config();

async function testClassification() {
    console.log('🧪 Testing Query Classification\n');
    console.log('=====================================\n');

    const userId = '82800c8e-7086-449f-8911-dca8b8f8b6f9'; // Your user ID

    // Test 1: Supermemory question
    console.log('Test 1: Personal experience question (should use SUPERMEMORY)');
    console.log('Query: "How many years of experience do I have?"\n');

    const test1Messages = [
        { role: 'user', content: 'How many years of experience do I have?' }
    ];

    const result1 = await orchestrator.generateResponse(test1Messages, userId);
    console.log('Response:', result1.text);
    console.log('\n=====================================\n');

    // Test 2: General knowledge question
    console.log('Test 2: General knowledge question (should use GEMINI direct)');
    console.log('Query: "What is the capital city of France?"\n');

    const test2Messages = [
        { role: 'user', content: 'What is the capital city of France?' }
    ];

    const result2 = await orchestrator.generateResponse(test2Messages, userId);
    console.log('Response:', result2.text);
    console.log('Expected: Should mention "Paris"\n');
    console.log('\n=====================================\n');

    // Test 3: Web search question
    console.log('Test 3: Current events question (should use EXA)');
    console.log('Query: "What is the latest news in AI?"\n');

    const test3Messages = [
        { role: 'user', content: 'What is the latest news in AI?' }
    ];

    const result3 = await orchestrator.generateResponse(test3Messages, userId);
    console.log('Response:', result3.text.substring(0, 200) + '...');
    console.log('\n=====================================\n');

    console.log('✅ All tests completed!');
    console.log('\nVerify that:');
    console.log('1. Test 1 used Supermemory and returned your experience');
    console.log('2. Test 2 used Gemini direct and mentioned "Paris"');
    console.log('3. Test 3 used Exa and returned URLs');
}

testClassification().catch(console.error);
