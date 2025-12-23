import { tool } from 'ai';
import { z } from 'zod';
import { getSupermemoryProfile, recallMemory } from '@/lib/supermemory';

export const userProfileTool = tool({
    description: "Get the user's profile, facts, and relevant memories. Use this IMMEDIATELY at the start of a session to understand the user.",
    parameters: z.object({
        userId: z.string().describe("The user's ID"),
        query: z.string().optional().describe("A specific topic to focus the profile search on (optional)")
    }),
    execute: async ({ userId, query }: { userId: string, query?: string }) => {
        try {
            const profileData = await getSupermemoryProfile(userId, query || "");
            const staticProfile = profileData.profile?.static?.join("\n") || "";
            const dynamicProfile = profileData.profile?.dynamic?.join("\n") || "";
            const relevantMemories = (profileData as any).searchResults?.results?.map((r: any) => r.content).join("\n") || "";

            return {
                staticProfile,
                dynamicProfile,
                relevantMemories
            };
        } catch (e: any) {
            return { error: `Failed to fetch profile: ${e.message}` };
        }
    },
});

export function createMemoryQueryTool(userId: string, userMessage: string) {
    return tool({
        description: `Search the user's long-term memory for personal information about work experience, background, profession, or preferences.`,
        parameters: z.object({
            query: z.string().optional().describe("Optional search terms. If not provided, uses the user's question.")
        }),
        execute: async ({ query }: { query?: string }) => {
            // CRITICAL: Use user's full message as fallback since Gemini doesn't pass query parameter
            const searchQuery = (query && query.trim() !== '') ? query : userMessage;

            console.log('[memoryQueryTool] ========================================');
            console.log('[memoryQueryTool] Params received - query:', query, 'userId:', userId);
            console.log('[memoryQueryTool] User message fallback:', userMessage);
            console.log('[memoryQueryTool] USING search query:', searchQuery);

            try {
                if (!searchQuery || searchQuery.trim() === '') {
                    console.error('[memoryQueryTool] ❌ No query available!');
                    return {
                        success: false,
                        error: 'No search query available',
                        memories: []
                    };
                }

                console.log('[memoryQueryTool] ✓ Calling recallMemory...');
                const results = await recallMemory(searchQuery, userId);
                console.log('[memoryQueryTool] ✓ API successful, results:', results.total);

                if (results.results && results.results.length > 0) {
                    const memories = results.results.map((r: any) => r.memory).filter(Boolean);
                    console.log('[memoryQueryTool] ✓ Found', memories.length, 'memories:', memories);

                    const response = {
                        success: true,
                        memories: memories,
                        memoryText: memories.join('\n'),
                        total: results.total
                    };
                    console.log('[memoryQueryTool] ✓ SUCCESS - Returning:', JSON.stringify(response, null, 2));
                    console.log('[memoryQueryTool] ========================================');
                    return response;
                }

                console.log('[memoryQueryTool] ⚠ No results found');
                console.log('[memoryQueryTool] ========================================');
                return {
                    success: false,
                    error: 'No memories found',
                    memories: []
                };
            } catch (e: any) {
                console.error('[memoryQueryTool] ❌ ERROR:', e.message);
                console.log('[memoryQueryTool] ========================================');
                return { success: false, error: `Failed to query memory: ${e.message}` };
            }
        },
    });
}
