'use server';

import { db } from '@/db/drizzle';
import { threads, messages, users } from '@/db/schema';
import { eq, desc, asc } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { summarizeThread, model } from '@/lib/ai';
import { generateText, tool } from 'ai';
import { z } from 'zod';
import { recallMemory, saveMemory, getSupermemoryProfile } from '@/lib/supermemory';
import { auth } from '@/lib/auth';
import Exa from 'exa-js';
import { analyzeMessageForFacts } from '@/lib/profile-agent';
import { userFacts } from '@/db/schema';

import { enrichUserProfile } from '@/lib/onboarding-agent';

import { signOut } from '@/lib/auth';

export async function handleSignOut() {
    await signOut({ redirectTo: '/auth/signin' });
}

export async function submitOnboarding(data: { name: string, age: string, profession: string, socials: any }) {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");

    const userId = session.user.id;

    // Verify user exists in DB (Handle "Ghost Session" after db:purge)
    const existingUser = await db.query.users.findFirst({
        where: eq(users.id, userId),
    });

    if (!existingUser) {
        throw new Error("User record not found. Please sign out and sign in again to re-create your account.");
    }

    // 1. Run Onboarding Agent to Enrichment
    const enrichedFacts = await enrichUserProfile(data.socials, userId);

    // Format enriched facts for context
    const factsString = enrichedFacts.map(f => `- ${f.attribute}: ${f.value} (${f.category})`).join('\n');

    // 2. Update user in DB
    await db.update(users).set({
        name: data.name,
        profession: data.profession,
        socials: JSON.stringify(data.socials),
        onboardingCompleted: 'true',
    }).where(eq(users.id, userId));

    // 3. Send initial context to Supermemory (Combined)
    const context = `User Profile:
Name: ${data.name}
Age: ${data.age}
Profession: ${data.profession}
Socials: ${JSON.stringify(data.socials)}

Enriched Facts from Social Media:
${factsString}
`;
    await saveMemory(context, userId);

    return { success: true };
}

export async function createThread(title: string = 'New Thread', parentId?: string, id?: string) {
    const session = await auth();
    const userId = session?.user?.id;

    console.log('[createThread] Creating thread:', { title, parentId, userId, id });

    // Idempotent creation: check if id already exists
    if (id) {
        const existing = await db.query.threads.findFirst({
            where: eq(threads.id, id as any)
        });
        if (existing) {
            console.log('[createThread] Thread already exists, returning existing:', id);
            return existing;
        }
    }

    const [thread] = await db.insert(threads).values({
        id: id || undefined,
        title,
        parentThreadId: parentId === 'root' ? undefined : parentId,
        userId: userId,
    }).returning();

    console.log('[createThread] Thread created successfully:', thread);

    // Don't revalidate here - we manage state client-side to avoid page reload
    // revalidatePath('/');
    return thread;
}

export async function getGraphData() {
    const session = await auth();
    const userId = session?.user?.id;

    if (!userId) return { nodes: [], links: [] };

    // Fetch Threads (Stars/Planets)
    const allThreads = await db.query.threads.findMany({
        where: eq(threads.userId, userId),
        with: {
            messages: {
                limit: 1,
                orderBy: [desc(messages.createdAt)],
            }
        }
    });

    // Fetch User Facts (Galaxies/Constellations)
    const facts = await db.query.userFacts.findMany({
        where: eq(userFacts.userId, userId),
    });

    // --- Nodes ---
    const nodes: any[] = [];
    const links: any[] = [];

    // 1. Central "You" Node
    const userNodeId = 'user-center';
    nodes.push({
        id: userNodeId,
        name: session.user?.name || 'You',
        group: 'user',
        val: 20,
        status: 'active'
    });

    // 2. Fact Categories (as Nodes) & Facts
    // Group facts by category
    const categories = new Set(facts.map(f => f.category));

    categories.forEach(cat => {
        const catNodeId = `cat-${cat}`;
        nodes.push({
            id: catNodeId,
            name: cat,
            group: 'category',
            val: 12, // Bigger than threads
            status: 'active'
        });
        // Link User -> Category
        links.push({ source: userNodeId, target: catNodeId });

        // Add Facts for this category
        const catFacts = facts.filter(f => f.category === cat);
        catFacts.forEach(fact => {
            nodes.push({
                id: fact.id,
                name: `${fact.attribute}: ${fact.value}`,
                group: 'fact',
                val: 8,
                status: 'active'
            });
            // Link Category -> Fact
            links.push({ source: catNodeId, target: fact.id });
        });
    });

    // 3. Threads (Existing Logic, but linked to extraction source or just floating/linked to user?)
    // Let's link top-level threads to User for now.
    allThreads.forEach(t => {
        nodes.push({
            id: t.id,
            name: t.title,
            group: t.parentThreadId ? 'planet' : 'sun', // Sun = Thread
            val: t.parentThreadId ? 5 : 8,
            status: t.status,
        });

        if (t.parentThreadId) {
            links.push({ source: t.parentThreadId, target: t.id });
        } else {
            // Link Root Threads to User
            links.push({ source: userNodeId, target: t.id });
        }
    });

    return { nodes, links };
}

export async function getChatState() {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) return { nodes: [], edges: [] };

    // Fetch all threads with FULL message history
    const allThreads = await db.query.threads.findMany({
        where: eq(threads.userId, userId),
        with: {
            messages: {
                orderBy: [asc(messages.createdAt)],
            }
        },
        orderBy: [asc(threads.createdAt)] // Ensure parents exist before children ideally, or just map
    });

    const nodes: any[] = [];
    const edges: any[] = [];

    // Map threads to nodes
    // We need to calculate positions. For a simple tree layout, we might need a library like dagre
    // OR we can just place them linearly for now or let the user organize?
    // Let's implement a basic auto-layout heuristic: 
    // Root at 0,0. Children offset by Y. Branches offset by X.

    // A simple map to track positions
    const positions: Record<string, { x: number, y: number }> = {};
    const levelCounts: Record<string, number> = {}; // Track siblings at a 'level' (depth)? No, simpler: 

    // Let's just stack them for now or use a basic layout.
    // If we just dump them at 0,0 they will overlap.
    // Let's at least try to offset children from parents.

    allThreads.forEach((thread) => {
        let x = 0;
        let y = 0;

        if (thread.parentThreadId && positions[thread.parentThreadId]) {
            const parentPos = positions[thread.parentThreadId];
            x = parentPos.x + 600; // Shift right for branch
            y = parentPos.y; // Same level initially? Or shift down?
            // To avoid overlap, we might need global counting.
            // For now, let's just do simple recursive offset based on index?
            // Or just random scatter if we don't have stored positions?
            // Real solution: Store 'position' in DB.
            // Temp solution: Stack vertically with indent.
        }

        // Ideally we should save position in DB. Since we don't have it yet, 
        // let's put them in a diagonal line so they are visible separate.
        if (!thread.parentThreadId) {
            // Root(s)
            x = 0;
            y = nodes.length * 400;
        } else if (positions[thread.parentThreadId]) {
            x = positions[thread.parentThreadId].x + 600;
            y = positions[thread.parentThreadId].y + 100; // Down a bit
        }

        // Save computed position
        positions[thread.id] = { x, y };

        nodes.push({
            id: thread.id,
            type: 'chat',
            position: { x, y },
            data: {
                messages: thread.messages.map(m => ({
                    id: m.id,
                    role: m.role,
                    content: m.content,
                    metadata: m.metadata ? JSON.parse(m.metadata) : undefined
                }))
            }
        });

        if (thread.parentThreadId) {
            edges.push({
                id: `e${thread.parentThreadId}-${thread.id}`,
                source: thread.parentThreadId,
                target: thread.id,
                type: 'smoothstep',
                animated: true,
                style: { stroke: '#60a5fa', strokeWidth: 2, strokeDasharray: '5,5' }
            });
        }
    });

    return { nodes, edges };
}

export async function sendMessage(threadId: string, content: string, role: 'user' | 'assistant' | 'system') {
    // Validate thread exists to prevent foreign key error
    const thread = await db.query.threads.findFirst({
        where: eq(threads.id, threadId),
    });

    if (!thread) {
        console.error(`[sendMessage] ERROR: Thread ${threadId} does not exist!`);
        throw new Error(`Thread ${threadId} not found. It may have been deleted.`);
    }

    const [message] = await db.insert(messages).values({
        threadId,
        content,
        role,
    }).returning();

    await db.update(threads)
        .set({ updatedAt: new Date() })
        .where(eq(threads.id, threadId));

    // revalidatePath(`/thread/${threadId}`);
    return message;
}

export async function getThreadMessages(threadId: string) {
    const msgs = await db.query.messages.findMany({
        where: eq(messages.threadId, threadId),
        orderBy: [asc(messages.createdAt)],
    });
    console.log(`[getThreadMessages] Fetched ${msgs.length} messages for thread ${threadId}`);
    return msgs.map(m => ({
        ...m,
        metadata: m.metadata ? JSON.parse(m.metadata) : undefined
    }));
}

export async function createBranch(parentThreadId: string, title: string, id?: string) {
    return createThread(title, parentThreadId, id);
}

export async function getTreeData() {
    return getGraphData();
}

export async function mergeBranch(branchId: string) {
    const branch = await db.query.threads.findFirst({
        where: eq(threads.id, branchId),
    });

    if (!branch || !branch.parentThreadId) throw new Error('Invalid branch');

    const userId = branch.userId;

    const branchMessages = await getThreadMessages(branchId);
    const conversationText = branchMessages.map(m => `${m.role}: ${m.content}`).join('\n');

    const summary = await summarizeThread(conversationText);

    if (userId) {
        await saveMemory(summary, userId);
    }

    await sendMessage(branch.parentThreadId, `[Branch Merged: ${branch.title}]\nSummary: ${summary}`, 'system');

    await db.update(threads)
        .set({ status: 'merged' })
        .where(eq(threads.id, branchId));

    // revalidatePath('/');
    return { success: true, summary };
}

export async function generateResponse(threadId: string, latestUserMessage?: string) {
    const session = await auth();
    const userId = session?.user?.id || 'guest';

    const history = await getThreadMessages(threadId);

    //Convert DB messages to AI SDK CoreMessage format
    // IMPORTANT: We skip 'system' role messages (tool calls/results) entirely
    // The AI SDK doesn't need the full history of tool interactions for continuing the conversation
    // It only needs the final assistant responses and user messages
    const coreMessages = history
        .filter(m => m.role !== 'system') // Skip all system messages (tool calls/results)
        .map(m => {
            // Standard User/Assistant Text
            if (m.role === 'user' || m.role === 'assistant') {
                return {
                    role: m.role as 'user' | 'assistant',
                    content: m.content
                };
            }
            return null;
        })
        .filter(Boolean) as any[];

    // Optimistic persistence fallback: Ensure the latest user message is present
    if (latestUserMessage) {
        const lastMsg = coreMessages[coreMessages.length - 1];
        if (!lastMsg || lastMsg.content !== latestUserMessage) {
            coreMessages.push({ role: 'user', content: latestUserMessage });
        }
    }

    if (coreMessages.length === 0) {
        return { success: false, error: "No messages to process" };
    }

    // Fire-and-forget Profile Extraction (Don't await)
    // We keep this side-effect as it feeds the "learning" independent of the "acting"
    if (userId !== "guest") {
        const userLastMessage = coreMessages.filter((m) => m.role === "user").pop()?.content;
        if (userLastMessage) {
            analyzeMessageForFacts(userLastMessage, userId).catch((err) => console.error("Background Agent Error:", err));
        }
    }

    // --- DELEGATE TO ORCHESTRATOR ---
    // The orchestrator handles context injection, tool calling, and reasoning.
    console.log('[generateResponse] Calling orchestrator with', coreMessages.length, 'messages');

    let result;
    let text;
    let steps;

    try {
        const { orchestrator } = await import('@/lib/agent/router');
        result = await orchestrator.generateResponse(coreMessages, userId);
        text = result.text;
        steps = result.steps;

        console.log('[generateResponse] Orchestrator completed');
        console.log('[generateResponse] Text response:', text);
        console.log('[generateResponse] Steps count:', steps?.length || 0);

        if (steps && steps.length > 0) {
            console.log('[generateResponse] Step details:', JSON.stringify(steps.map((s: any) => ({
                text: s.text?.substring(0, 100),
                toolCalls: s.toolCalls?.map((tc: any) => tc.toolName),
                toolResults: s.toolResults?.length
            })), null, 2));
        }
    } catch (error: any) {
        console.error('[generateResponse] ORCHESTRATOR ERROR:', error);
        console.error('[generateResponse] Error stack:', error.stack);

        // Save error message to DB so user sees something
        await db.insert(messages).values({
            threadId,
            content: `Error: ${error.message || 'Failed to generate response'}`,
            role: 'assistant',
            createdAt: new Date()
        });

        await db.update(threads)
            .set({ updatedAt: new Date() })
            .where(eq(threads.id, threadId));

        // revalidatePath(`/thread/${threadId}`);
        return `Error: ${error.message}`;
    }

    console.log(`[generateResponse] Processing ${steps?.length || 0} steps.`);

    // Track which tools were used across ALL steps
    let usedTools: string[] = [];
    if (steps && steps.length > 0) {
        for (const step of steps) {
            if (step.toolCalls && step.toolCalls.length > 0) {
                usedTools.push(...step.toolCalls.map((tc: any) => tc.toolName));
            }
        }
    }
    console.log('[generateResponse] Tools used in this response:', usedTools);

    // Determine the primary source based on tools used - for display purposes only
    let responseSource: 'gemini' | 'exa' | 'supermemory' = 'gemini';
    if (usedTools.includes('webSearch')) {  // Changed from 'webSearchTool' to 'webSearch'
        responseSource = 'exa';
    } else if (usedTools.includes('memoryQuery')) {  // Changed from 'memoryQueryTool' to 'memoryQuery'
        responseSource = 'supermemory';
    }
    console.log('[generateResponse] Response source:', responseSource);

    if (steps && steps.length > 0) {
        for (const step of steps) {
            // 1. Persist Assistant Turn (Text + ToolCalls)
            const hasText = !!step.text;
            const hasToolCalls = step.toolCalls && step.toolCalls.length > 0;

            if (hasText || hasToolCalls) {
                if (hasText) {
                    console.log('[generateResponse] Saving assistant text:', step.text.substring(0, 100));

                    // Determine source based on tool calls in this step
                    let source: 'gemini' | 'exa' | 'supermemory' = 'gemini';
                    if (hasToolCalls) {
                        const toolNames = step.toolCalls.map((tc: any) => tc.toolName);
                        if (toolNames.includes('webSearchTool')) {
                            source = 'exa';
                        } else if (toolNames.includes('memoryQueryTool')) {
                            source = 'supermemory';
                        }
                    }

                    await db.insert(messages).values({
                        threadId,
                        content: step.text,
                        role: 'assistant',
                        metadata: JSON.stringify({ source: responseSource }),
                        createdAt: new Date()
                    });
                }

                if (hasToolCalls) {
                    for (const tc of step.toolCalls) {
                        const content = JSON.stringify({
                            type: 'tool_call',
                            toolName: tc.toolName,
                            args: (tc as any).args,
                            toolCallId: tc.toolCallId
                        });
                        console.log('[generateResponse] Inserting system tool_call:', content);
                        await db.insert(messages).values({
                            threadId,
                            content,
                            role: 'system',
                            createdAt: new Date()
                        });
                    }
                }
            }

            // 2. Persist Tool Results
            if (step.toolResults && step.toolResults.length > 0) {
                for (const tr of step.toolResults) {
                    console.log('[generateResponse] Saving tool result from:', (tr as any).toolName);
                    await db.insert(messages).values({
                        threadId,
                        content: JSON.stringify({
                            type: 'tool_result',
                            toolName: (tr as any).toolName,
                            result: (tr as any).result,
                            toolCallId: (tr as any).toolCallId
                        }),
                        role: 'system',
                        createdAt: new Date()
                    });
                }
            }
        }
    } else {
        if (text) {
            console.log('[generateResponse] No steps, saving direct text response');
            await db.insert(messages).values({
                threadId,
                content: text,
                role: 'assistant',
                metadata: JSON.stringify({ source: 'gemini' }), // Direct response = Gemini
                createdAt: new Date()
            });
        } else {
            console.warn('[generateResponse] WARNING: No text and no steps returned from orchestrator!');
        }
    }

    // Explicitly update thread timestamp
    await db.update(threads)
        .set({ updatedAt: new Date() })
        .where(eq(threads.id, threadId));

    // revalidatePath(`/thread/${threadId}`);
    console.log('[generateResponse] Returning text:', text?.substring(0, 100));
    return { text, metadata: { source: responseSource } };
}
