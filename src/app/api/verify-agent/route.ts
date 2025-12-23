import { NextResponse } from 'next/server';
import { AgentOrchestrator } from '@/lib/agent/router';
import { CoreMessage } from 'ai';

export const dynamic = 'force-dynamic';

export async function GET() {
    const orchestrator = new AgentOrchestrator();
    const userId = "test-user-verify"; // Generic ID for testing

    const testCases = [
        {
            name: "Direct LLM Reply",
            input: "What is the capital of France?",
            expectedTool: null
        },
        {
            name: "Memory Query",
            input: "Where do i stay?",
            expectedTool: "userProfile"
        },
        {
            name: "Web Search",
            input: "What is the latest change happening in the world of AI?",
            expectedTool: "webSearch"
        },
        {
            name: "Deep Memory Search",
            input: "Find my notes on quantum physics from last year",
            expectedTool: "memoryQuery"
        }
    ];

    const results = [];

    for (const test of testCases) {
        let status = 'pending';
        let toolCallsFound: string[] = [];
        let outputText = '';
        let errorMsg = null;

        try {
            const messages: CoreMessage[] = [{ role: 'user', content: test.input }];

            // Generate response
            const { text, response } = await orchestrator.generateResponse(messages, userId);
            outputText = text;

            // Extract tools
            toolCallsFound = response.messages
                .filter(m => m.role === 'assistant' && Array.isArray(m.content))
                .flatMap(m => (m.content as any[]).filter(c => c.type === 'tool-call'))
                .map((tc: any) => tc.toolName);

            // Verify
            if (test.expectedTool) {
                if (toolCallsFound.includes(test.expectedTool)) {
                    status = 'PASS';
                } else {
                    status = 'FAIL';
                }
            } else {
                // Expect NO tool calls or at least NOT search/memory
                const usedHeavyTool = toolCallsFound.some(t => ['webSearchTool', 'memoryQueryTool'].includes(t));
                if (!usedHeavyTool) {
                    status = 'PASS';
                } else {
                    status = 'WARN: Used Tool for Simple Query';
                }
            }

        } catch (e: any) {
            status = 'ERROR';
            errorMsg = e.message;
        }

        results.push({
            testName: test.name,
            input: test.input,
            status,
            expectedTool: test.expectedTool || 'None',
            actualTools: toolCallsFound,
            responsePreview: outputText.slice(0, 100),
            error: errorMsg
        });
    }

    return NextResponse.json({
        summary: "Backend Agent Verification Report",
        timestamp: new Date().toISOString(),
        results
    }, { status: 200 });
}
