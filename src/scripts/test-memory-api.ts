import dotenv from 'dotenv';
dotenv.config();

async function testMemoryQuery() {
    const { recallMemory } = await import('../lib/supermemory');

    console.log('===== Testing Direct API Call =====');
    const query = "total years of experience";
    const result = await recallMemory(query, "");

    console.log('\n===== Formatted Result =====');
    if (result.results && result.results.length > 0) {
        console.log('SUCCESS! Found memories:');
        result.results.forEach((r: any, i: number) => {
            console.log(`  [${i}] ${r.memory}`);
        });
        console.log('\nExtracted answer:', result.results[0].memory);
    } else {
        console.log('No results found');
    }
}

testMemoryQuery().catch(console.error);
