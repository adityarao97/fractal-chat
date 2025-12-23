import { generateText, tool } from 'ai';
import { model } from '@/lib/ai';
import { userProfileTool, createMemoryQueryTool } from '@/lib/tools/supermemory';
import { createWebSearchTool } from '@/lib/tools/exa';
import { calendarTool, emailTool } from '@/lib/tools/google';
import { getSupermemoryProfile } from '@/lib/supermemory';

class AgentOrchestrator {
    private model = model;

    async generateResponse(
        messages: any[],
        userId: string
    ) {
        // Get the last user message for tools that need it
        const lastUserMessage = messages.filter(m => m.role === 'user').pop()?.content || '';
        console.log('[AgentOrchestrator] Last user message for tools:', lastUserMessage);

        // STEP 1: Classify the query explicitly
        console.log('[AgentOrchestrator] Classifying query...');
        const classificationPrompt = `Classify this user query into exactly ONE category:
        
Query: "${lastUserMessage}"

Categories:
- "exa": Use for current events, news, "latest", "recent", real-time information, trends, what's happening now
- "supermemory": Use ONLY for personal user information (their work experience, background, preferences, personal facts)
- "gemini": Use for general knowledge, definitions, explanations, how-to questions, historical facts

Respond with ONLY one word: exa, supermemory, or gemini`;

        const classification = await generateText({
            model: this.model,
            prompt: classificationPrompt,
        });

        const category = classification.text.trim().toLowerCase();
        console.log('[AgentOrchestrator] Query classified as:', category);

        // STEP 2: Route based on classification
        if (category === 'gemini') {
            // Direct response without tools
            console.log('[AgentOrchestrator] Using Gemini direct (no tools)');
            const directResult = await generateText({
                model: this.model,
                system: `You are a helpful assistant. The user has asked: "${lastUserMessage}". Answer ONLY this current question directly and concisely. Do not reference or re-answer previous questions from the conversation history.`,
                messages,
            });
            return directResult;
        }

        // STEP 3: Build tool set and system context based on classification
        const tools: any = {};
        let systemContext = '';

        if (category === 'exa') {
            console.log('[AgentOrchestrator] Using Exa webSearch tool');
            tools.webSearch = createWebSearchTool(lastUserMessage);
            systemContext = `You are a helpful assistant. You MUST use the 'webSearch' tool to search for current information about: "${lastUserMessage}". After getting the results, provide a helpful summary with URLs.`;
        } else if (category === 'supermemory') {
            console.log('[AgentOrchestrator] Using Supermemory tool');
            tools.memoryQuery = createMemoryQueryTool(userId, lastUserMessage);
            systemContext = `You are a helpful assistant. You MUST use the 'memoryQuery' tool to retrieve the user's personal information about: "${lastUserMessage}". After getting the results, provide a conversational response.`;
        }

        // Pre-load user profile if available
        if (userId !== 'guest') {
            try {
                const profile = await getSupermemoryProfile(userId, "");
                const basics = profile.profile?.static?.slice(0, 5).join("; ") || "No static profile.";
                systemContext += `\n\nUser Profile: ${basics}`;
            } catch (e) {
                console.warn("Failed to pre-load profile", e);
            }
        }

        // 2. Routing & Generation with selected tools
        const result = await generateText({
            model: this.model,
            system: systemContext,
            messages: messages,
            tools, // Use dynamically selected tools
            maxSteps: 10,
        } as any);

        // CRITICAL FIX: If AI used a tool but didn't generate text, create response from tool result
        if (!result.text || result.text.trim() === '') {
            console.log('[AgentOrchestrator] WARNING: No text generated, checking for tool results...');

            if (result.steps && result.steps.length > 0) {
                const lastStep = result.steps[result.steps.length - 1];
                if (lastStep.toolResults && lastStep.toolResults.length > 0) {
                    const toolResult = lastStep.toolResults[0];
                    console.log('[AgentOrchestrator] Found tool result:', toolResult);

                    // Extract memory text if it's a memoryQuery result
                    if ((toolResult as any).toolName === 'memoryQuery') {
                        const resultData = (toolResult as any).output; // FIX: Use 'output' not 'result'
                        console.log('[AgentOrchestrator] Result data:', resultData);
                        if (resultData && resultData.success && resultData.memoryText) {
                            console.log('[AgentOrchestrator] ✓ Generating fallback response from memoryText');

                            // Make it more conversational by replacing third-person with second-person
                            let conversationalText = resultData.memoryText;
                            conversationalText = conversationalText.replace(/Aditya Rao has/gi, 'You have');
                            conversationalText = conversationalText.replace(/Aditya Rao is/gi, 'You are');
                            conversationalText = conversationalText.replace(/Aditya Rao's/gi, 'Your');
                            conversationalText = conversationalText.replace(/Aditya Rao/gi, 'You');

                            console.log('[AgentOrchestrator] ✓ Conversational text:', conversationalText);

                            // Return a new result object with the conversational text
                            return {
                                ...result,
                                text: conversationalText
                            };
                        }
                    }

                    // Extract and handle webSearch results
                    if ((toolResult as any).toolName === 'webSearch') {
                        const resultData = (toolResult as any).output;
                        console.log('[AgentOrchestrator] Web search result data:', resultData);
                        if (resultData && resultData.success && resultData.results) {
                            console.log('[AgentOrchestrator] ✓ Generating summary from web search results');

                            const searchContext = resultData.results.map((r: any, idx: number) =>
                                `Result ${idx + 1}:\nTitle: ${r.title}\nURL: ${r.url}\nPublished: ${r.publishedDate || 'Unknown'}\nContent: ${r.text.substring(0, 500)}...\n`
                            ).join('\n');

                            const summaryPrompt = `Based on these web search results, provide a helpful summary and include the URLs:\n\n${searchContext}\n\nProvide a concise summary of what's happening based on these results. Include clickable URLs in your response.`;

                            const summaryResult = await generateText({
                                model: this.model,
                                prompt: summaryPrompt,
                            });

                            console.log('[AgentOrchestrator] ✓ Summary generated:', summaryResult.text.substring(0, 100));
                            return {
                                ...result,
                                text: summaryResult.text
                            };
                        }
                    }
                }
            }

            // If we still don't have text, generate a proper response using the LLM
            console.log('[AgentOrchestrator] No text found, generating fallback response with LLM...');
            const fallbackResult = await generateText({
                model: this.model,
                messages,
                system: systemContext,
            });

            console.log('[AgentOrchestrator] Fallback response generated:', fallbackResult.text.substring(0, 100));
            return {
                ...result,
                text: fallbackResult.text
            };
        }

        return result;
    }
}

export const orchestrator = new AgentOrchestrator();
