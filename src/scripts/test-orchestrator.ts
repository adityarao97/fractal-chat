import dotenv from 'dotenv';
dotenv.config();

async function testOrchestrator() {
    const { orchestrator } = await import('../lib/agent/router');

    const messages = [
        { role: 'user' as const, content: 'how many years of experience do i have?' }
    ];
    const userId = '73219e38-971b-493d-9ea4-28dfdfd26233'; // From logs

    console.log('===== Testing Orchestrator with memory query =====');
    console.log('Messages:', messages);
    console.log('User ID:', userId);

    try {
        const result = await orchestrator.generateResponse(messages, userId);
        console.log('\n===== Result =====');
        console.log('Text:', result.text);
        console.log('Steps:', result.steps?.length || 0);

        if (result.steps) {
            result.steps.forEach((step: any, i: number) => {
                console.log(`\nStep ${i}:`);
                console.log('  Text:', step.text?.substring(0, 100));
                console.log('  Tool calls:', step.toolCalls?.map((tc: any) => tc.toolName));
                console.log('  Tool results:', step.toolResults?.length);
            });
        }
    } catch (error: any) {
        console.error('\n===== ERROR =====');
        console.error('Message:', error.message);
        console.error('Stack:', error.stack);
    }
}

testOrchestrator().catch(console.error);
