import { generateObject } from 'ai';
import { model } from './ai'; // Assumes you have a central model export
import { z } from 'zod';
import Exa from 'exa-js';
import { db } from '@/db/drizzle';
import { userFacts } from '@/db/schema';

// Schema for extracted facts
const UserFactsSchema = z.object({
    facts: z.array(z.object({
        category: z.string().describe("Category of the fact, e.g., 'Work', 'Education', 'Location', 'Skills', 'Interests'"),
        attribute: z.string().describe("Specific attribute name, e.g., 'Company', 'University', 'City', 'Programming Language'"),
        value: z.string().describe("The value of the attribute, e.g., 'Google', 'MIT', 'San Francisco', 'TypeScript'"),
        confidence: z.number().min(0).max(100).describe("Confidence score (0-100) based on source clarity"),
    }))
});

// Helper to process a single source
async function processSingleSource(url: string, userId: string, apiKey: string) {
    try {
        const exa = new Exa(apiKey);

        // 1. Fetch single source
        const result = await exa.getContents([url], {
            text: true,
            highlights: {
                numSentences: 5,
                highlightsPerUrl: 3
            }
        });

        if (!result.results || result.results.length === 0) return [];

        const r = result.results[0];
        const sourceText = `Source: ${r.url}\nTitle: ${r.title}\nContent:\n${r.text.slice(0, 2000)}...`;

        // 2. Extract Facts for this source
        const { object } = await generateObject({
            model: model,
            schema: UserFactsSchema,
            prompt: `
            Analyze the following social media profile and extract key structured facts about the user.
            Focus on their current employment, location, skills, education, and notable achievements.
            Maximize recall but ensure accuracy.
            
            USER ID: ${userId}
            
            SOURCE:
            ${sourceText}
            `
        });

        // 3. Map to DB Schema format
        return object.facts.map(f => ({
            userId,
            category: f.category,
            attribute: f.attribute,
            value: f.value,
            confidence: f.confidence,
            source: url
        }));

    } catch (error) {
        console.error(`[Onboarding Agent] Failed to process ${url}:`, error);
        return [];
    }
}

export async function enrichUserProfile(socials: Record<string, string>, userId: string) {
    const apiKey = process.env.EXA_API_KEY;
    if (!apiKey) {
        console.warn("Skipping enrichment: No EXA_API_KEY");
        return [];
    }

    const urls = Object.values(socials).filter(u => u && u.length > 5);

    if (urls.length === 0) return [];

    console.log(`[Onboarding Agent] Enriching profile for ${userId} from ${urls.length} URLs in PARALLEL...`);

    try {
        // Run all sources in parallel
        const results = await Promise.all(
            urls.map(url => processSingleSource(url, userId, apiKey))
        );

        // Flatten results
        const factsToInsert = results.flat();

        if (factsToInsert.length > 0) {
            await db.insert(userFacts).values(factsToInsert);
            console.log(`[Onboarding Agent] Saved ${factsToInsert.length} facts (aggregated).`);
            return factsToInsert; // Return for context usage
        }

    } catch (error) {
        console.error("[Onboarding Agent] Failed to enrichment user profile:", error);
    }

    return [];
}
