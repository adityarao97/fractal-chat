import { tool } from 'ai';
import { z } from 'zod';
import Exa from 'exa-js';

export function createWebSearchTool(userMessage: string) {
    return tool({
        description: "Search the web for live information, news, or current events.",
        parameters: z.object({
            query: z.string().optional().describe("Optional search terms. If not provided, uses the user's question.")
        }),
        execute: async ({ query }: { query?: string }) => {
            // CRITICAL: Use user's full message as fallback since Gemini doesn't always pass query parameter
            const searchQuery = (query && query.trim() !== '') ? query : userMessage;

            console.log('[webSearchTool] ========================================');
            console.log('[webSearchTool] Params received - query:', query);
            console.log('[webSearchTool] User message fallback:', userMessage);
            console.log('[webSearchTool] USING search query:', searchQuery);

            const apiKey = process.env.EXA_API_KEY;
            if (!apiKey) {
                console.error('[webSearchTool] No API key found');
                console.log('[webSearchTool] ========================================');
                return { success: false, error: "No Search API Key configured." };
            }

            try {
                const exa = new Exa(apiKey);
                console.log('[webSearchTool] ✓ Calling Exa API...');
                const result = await exa.searchAndContents(searchQuery, {
                    type: "auto",
                    numResults: 3,
                    text: true,
                });

                console.log(`[webSearchTool] ✓ Found ${result.results.length} results`);
                console.log('[webSearchTool] ========================================');

                return {
                    success: true,
                    results: result.results.map((r: any) => ({
                        title: r.title,
                        url: r.url,
                        text: r.text,
                        publishedDate: r.publishedDate
                    }))
                };
            } catch (e: any) {
                console.error("[webSearchTool] ❌ ERROR:", e);
                console.log('[webSearchTool] ========================================');
                return { success: false, error: `Failed to search: ${e.message}` };
            }
        },
    });
}
