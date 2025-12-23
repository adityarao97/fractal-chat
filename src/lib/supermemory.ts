import Supermemory from "supermemory";

const SUPERMEMORY_API_KEY = process.env.SUPERMEMORY_API_KEY!;
const BASE_URL_V3 = 'https://api.supermemory.ai/v3';
const BASE_URL_V4 = 'https://api.supermemory.ai/v4';

const getAuthHeader = () => {
    return SUPERMEMORY_API_KEY.startsWith('Bearer ')
        ? SUPERMEMORY_API_KEY
        : `Bearer ${SUPERMEMORY_API_KEY}`;
};


// Initialize the client for legacy profile access
const client = new Supermemory({
    apiKey: process.env.SUPERMEMORY_API_KEY
});

export async function getSupermemoryProfile(userId: string, query: string = "") {
    return await client.profile({
        containerTag: userId,
        q: query
    });
}

/**
 * Adds a new memory (document) to Supermemory.
 * Endpoint: POST /v3/documents
 */
export async function saveMemory(content: string, userId: string = "") {
    const response = await fetch(`${BASE_URL_V3}/documents`, {
        method: 'POST',
        headers: {
            'Authorization': getAuthHeader(),
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            content,
            // Follows strict curl example provided (no containerTag in body)
        })
    });

    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Failed to save memory: ${error}`);
    }

    return await response.json();
}

/**
 * Searches in memory using the v4 search endpoint.
 * Endpoint: POST /v4/search
 */
export async function recallMemory(query: string, userId: string = "") {
    console.log('[recallMemory] Called with query:', query, 'userId:', userId);

    const requestBody = {
        q: query,
        containerTag: "",
        threshold: 0.6,
        include: {
            documents: false,
            summaries: false,
            relatedMemories: false,
            forgottenMemories: false,
            chunks: false
        },
        limit: 1,
        rerank: false,
        rewriteQuery: false,
        searchMode: "memories"
    };

    console.log('[recallMemory] Request body:', JSON.stringify(requestBody, null, 2));

    const response = await fetch(`${BASE_URL_V4}/search`, {
        method: 'POST',
        headers: {
            'Authorization': getAuthHeader(),
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
        const error = await response.text();
        console.error('[recallMemory] API error:', error);
        throw new Error(`Failed to search memory: ${error}`);
    }

    const data = await response.json();
    console.log('[recallMemory] API response:', JSON.stringify(data, null, 2));
    return data;
}
