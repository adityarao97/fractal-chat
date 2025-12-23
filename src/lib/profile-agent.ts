import { model } from './ai';
import { generateText, tool } from 'ai';
import { z } from 'zod';
import { db } from '@/db/drizzle';
import { userFacts } from '@/db/schema';
import Exa from 'exa-js';

export async function analyzeMessageForFacts(content: string, userId: string) {
    console.log(`[Profile Agent] Analyzing message for user ${userId}: "${content.slice(0, 50)}..."`);

    try {
        const { text, toolCalls } = await generateText({
            model,
            system: `You are a "Profile Extraction Agent". Your goal is to build a structured profile of the user based on their chat messages.
            
            EXTRACT these categories if explicitly stated or strongly implied:
            - Work (Company, Role, Industry)
            - Location (City, Country, Specific places)
            - Skills (technologies, languages, abilities)
            - Contact (Social handles, Emails, Websites)
            - Interests (Hobbies, Topics, Goals)

            VERIFICATION:
            - If the user provides a URL (LinkedIn, Twitter, Personal Site), use 'webSearch' to verify and extract more details.
            - Do NOT Hallucinate. Only save facts you are confident about.
            `,
            prompt: `User Message: "${content}"`,
            tools: {
                saveFact: tool({
                    description: 'Save a extracted user fact to the database.',
                    parameters: z.object({
                        category: z.string().describe('The category of the fact (Work, Location, Skills, etc.)'),
                        attribute: z.string().describe('The specific attribute (e.g. "Company", "City", "Language")'),
                        value: z.string().describe('The extracted value (e.g. "Google", "Paris", "TypeScript")'),
                        confidence: z.number().min(0).max(100).describe('Confidence score 0-100'),
                        source: z.string().describe('Where this fact came from (e.g. "chat", "linkedin_profile")'),
                    }),
                    execute: async ({ category, attribute, value, confidence, source }: { category: string, attribute: string, value: string, confidence: number, source: string }) => {
                        console.log(`[Profile Agent] Saving Fact: ${category} - ${attribute}: ${value}`);
                        try {
                            await db.insert(userFacts).values({
                                userId,
                                category,
                                attribute,
                                value,
                                confidence,
                                source
                            });
                            return "Fact saved successfully.";
                        } catch (err) {
                            console.error("[Profile Agent] DB Error:", err);
                            return "Failed to save fact.";
                        }
                    },
                } as any),
                webSearch: tool({
                    description: 'Search the web to verify user claims or extract details from profile URLs.',
                    parameters: z.object({ query: z.string() }),
                    execute: async ({ query }: { query: string }) => {
                        const apiKey = process.env.EXA_API_KEY;
                        if (!apiKey) return "No Search API Key configured.";

                        try {
                            const exa = new Exa(apiKey);
                            const result = await exa.searchAndContents(query, {
                                type: "neural",
                                useAutoprompt: true,
                                numResults: 1, // Keep it light for background tasks
                                text: true,
                            });
                            return `Search Result: ${result.results[0]?.text?.slice(0, 300) || "No result found."}`;
                        } catch (e) {
                            console.error("Exa search error:", e);
                            return `Failed to search: ${e}`;
                        }
                    },
                } as any),
            },
        });

        // We don't strictly need the text response, mostly side effects (tool calls)
        return toolCalls.length > 0;

    } catch (error) {
        console.error("[Profile Agent] Failed to run:", error);
        return false;
    }
}
