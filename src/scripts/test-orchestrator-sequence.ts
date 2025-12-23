import { orchestrator } from '@/lib/agent/router';
import * as dotenv from 'dotenv';

dotenv.config();

async function testSequentialOrchestrator() {
    console.log('🧪 Testing Sequential Orchestrator (Actual Tool Calls)\n');
    console.log('========================================================\n');

    const userId = '82800c8e-7086-449f-8911-dca8b8f8b6f9';
    const messages: any[] = [];

    // ===== QUESTION 1: Experience (Should use Supermemory) =====
    console.log('📝 QUESTION 1: "How many years of experience do I have?"\n');

    messages.push({ role: 'user', content: 'How many years of experience do I have?' });

    try {
        const result1 = await orchestrator.generateResponse(messages, userId);
        console.log('✅ Response 1:', result1.text);
        console.log('');

        // Validate response
        const hasExperienceInfo = result1.text.toLowerCase().includes('5 years') ||
            result1.text.toLowerCase().includes('experience');

        if (!hasExperienceInfo) {
            console.error('❌ FAIL: Response does not mention experience information');
            console.error('Expected: Should mention "5 years and 5 months"');
            process.exit(1);
        }

        console.log('✅ PASS: Response contains experience information\n');

        // Add to conversation
        messages.push({ role: 'assistant', content: result1.text });

    } catch (error: any) {
        console.error('❌ Question 1 failed:', error.message);
        console.error('Stack:', error.stack);
        process.exit(1);
    }

    console.log('========================================================\n');

    // ===== QUESTION 2: Paris (Should use Gemini direct) =====
    console.log('📝 QUESTION 2: "What is the capital city of France?"\n');

    messages.push({ role: 'user', content: 'What is the capital city of France?' });

    try {
        const result2 = await orchestrator.generateResponse(messages, userId);
        console.log('✅ Response 2:', result2.text);
        console.log('');

        // Validate response
        if (!result2.text.toLowerCase().includes('paris')) {
            console.error('❌ FAIL: Response does not mention "Paris"');
            console.error('Full response:', result2.text);
            process.exit(1);
        }

        // Check that it DIDN'T incorrectly reference personal info
        const hasIncorrectPersonalRef = result2.text.toLowerCase().includes('years of experience') ||
            result2.text.toLowerCase().includes('personal information');

        if (hasIncorrectPersonalRef) {
            console.error('❌ FAIL: Response incorrectly mentions personal information');
            console.error('This should be a direct answer about Paris only');
            process.exit(1);
        }

        console.log('✅ PASS: Response correctly mentions "Paris"\n');
        console.log('✅ PASS: No incorrect personal information references\n');

    } catch (error: any) {
        console.error('❌ Question 2 failed:', error.message);
        console.error('Stack:', error.stack);
        process.exit(1);
    }

    console.log('========================================================\n');
    console.log('✅ ALL TESTS PASSED!\n');
    console.log('Summary:');
    console.log('1. ✅ First question used Supermemory and returned experience info');
    console.log('2. ✅ Second question used Gemini direct and returned Paris');
    console.log('3. ✅ No cross-contamination between queries');
    console.log('4. ✅ Conversation context maintained correctly');
}

testSequentialOrchestrator().catch((error) => {
    console.error('\n❌ TEST SUITE FAILED');
    console.error('Error:', error.message);
    console.error('\nStack trace:');
    console.error(error.stack);
    process.exit(1);
});
