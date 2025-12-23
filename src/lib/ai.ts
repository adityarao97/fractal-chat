import { google } from "@ai-sdk/google";
import { generateText } from "ai";

export const model = google("gemini-2.5-flash");

export async function summarizeThread(content: string) {
    const prompt = `Summarize the following conversation branch to be merged back into the main thread. Capture key decisions and context. Keep it concise.\n\n${content}`;
    const { text } = await generateText({
        model,
        prompt,
    });
    return text;
}
