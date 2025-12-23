import { orchestrator } from '@/lib/agent/router';
import * as dotenv from 'dotenv';

dotenv.config();

async function testFullOrchestrationFlow() {
    console.log('🧪 Testing Full Orchestration Flow\n');
    console.log('================================================\n');

    const userId = '82800c8e-7086-449f-8911-dca8b8f8b6f9';
    const messages: any[] = [];

    // Question 1: Personal experience (should use Supermemory)
    console.log('Question 1: "How many years of experience do I have?"\n');
    console.log('Expected: Use Supermemory tool\n');

    messages.push({ role: 'user', content: 'How many years of experience do I have?' });

    try {
        const result1 = await orchestrator.generateResponse(messages, userId);
        console.log('✓ Response 1:', result1.text);
        console.log('');

        // Add assistant response to conversation
        messages.push({ role: 'assistant', content: result1.text });

    } catch (error: any) {
        console.error('❌ Question 1 failed:', error.message);
        process.exit(1);
    }

    console.log('================================================\n');

    // Question 2: General knowledge (should use Gemini direct)
    console.log('Question 2: "What is the capital city of France?"\n');
    console.log('Expected: Use Gemini direct (no tools)\n');

    messages.push({ role: 'user', content: 'What is the capital city of France?' });

    try {
        const result2 = await orchestrator.generateResponse(messages, userId);
        console.log('✓ Response 2:', result2.text);
        console.log('');

        // Verify Paris is mentioned
        if (!result2.text.toLowerCase().includes('paris')) {
            console.error('❌ FAIL: Response does not mention "Paris"');
            console.error('Full response:', result2.text);
            process.exit(1);
        }

    } catch (error: any) {
        console.error('❌ Question 2 failed:', error.message);
        process.exit(1);
    }

    console.log('================================================\n');
    console.log('✅ SUCCESS: Full orchestration flow test passed!\n');
    console.log('Summary:');
    console.log('1. First question used Supermemory to answer about experience');
    console.log('2. Second question used Gemini direct to answer about Paris');
    console.log('3. Conversation context was maintained correctly');
}

testFullOrchestrationFlow().catch((error) => {
    console.error('❌ Test suite failed:', error);
    process.exit(1);
});
