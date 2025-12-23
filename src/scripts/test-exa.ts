import Exa from 'exa-js';
import * as dotenv from 'dotenv';

// Load env vars
dotenv.config();

async function testExaSearch() {
    const apiKey = process.env.EXA_API_KEY;

    if (!apiKey) {
        console.error('❌ EXA_API_KEY not found in environment');
        process.exit(1);
    }

    console.log('✓ API Key found');
    console.log('=====================================');

    const query = "What is the latest in the world of AI?";
    console.log(`🔍 Testing Exa search with query: "${query}"`);
    console.log('=====================================\n');

    try {
        const exa = new Exa(apiKey);
        const result = await exa.searchAndContents(query, {
            type: "auto",
            numResults: 3,
            text: true,
        });

        console.log(`✅ Success! Found ${result.results.length} results:\n`);

        result.results.forEach((r: any, idx: number) => {
            console.log(`Result ${idx + 1}:`);
            console.log(`  Title: ${r.title}`);
            console.log(`  URL: ${r.url}`);
            console.log(`  Published: ${r.publishedDate}`);
            console.log(`  Text preview: ${r.text.substring(0, 200)}...`);
            console.log('');
        });

        console.log('=====================================');
        console.log('✓ Exa integration is working correctly!');

    } catch (error: any) {
        console.error('❌ Error calling Exa API:');
        console.error(error);
        process.exit(1);
    }
}

testExaSearch();
