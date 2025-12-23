'use client';

import { useCallback, useEffect, useState, useMemo, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
    ReactFlow,
    Controls,
    Background,
    useNodesState,
    useEdgesState,
    addEdge,
    Connection,
    Edge,
    Node,
    BackgroundVariant,
    MiniMap,
    ReactFlowProvider,
    useReactFlow,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import ChatNode, { Message } from './ChatNode';
import { sendMessage, createBranch, getTreeData, mergeBranch } from '@/app/actions';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useTheme } from 'next-themes';

// nodeTypes moved inside component to avoid ReferenceError during initialization

type ChatCanvasProps = {
    initialNodes?: Node[];
    initialEdges?: Edge[];
    rootThreadId?: string;
    userName?: string;
    onRefresh?: () => void;
};

export default function ChatCanvas({ initialNodes = [], initialEdges = [], rootThreadId, userName, onRefresh }: ChatCanvasProps) {
    // If no initial nodes, create a default start node
    const defaultNode: Node = {
        id: rootThreadId || 'root-thread',
        type: 'chat',
        position: { x: 100, y: 100 },
        data: {
            messages: [],
            isRootNode: !rootThreadId || rootThreadId === 'root-thread', // It's root if it's the default placeholder
            // we will inject onSend in render/effect
        },
    };

    const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes.length ? initialNodes : [defaultNode]);
    const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
    const [isGenerating, setIsGenerating] = useState(false);
    const [mergeNotification, setMergeNotification] = useState<{ title: string, summary: string } | null>(null);
    const { theme } = useTheme();
    const router = useRouter();
    const pendingThreads = useRef<Set<string>>(new Set());

    const nodeTypes = useMemo(() => ({
        chat: ChatNode,
    }), []);

    // If initial props change (e.g. valid DB load), update state

    // -------------------------------------------------------------------------
    // HANDLERS
    // -------------------------------------------------------------------------

    const onConnect = useCallback(
        (params: Connection) => setEdges((eds) => addEdge({ ...params, animated: true, style: { stroke: '#475569', strokeWidth: 2 } }, eds)),
        [setEdges]
    );

    const { getNodes, fitView, setViewport, getEdges } = useReactFlow();

    const handleAIResponse = async (threadId: string, nodeId: string, latestUserMessage?: string) => {
        try {
            // 1. Add placeholder Assistant message
            const assistantMsgId = crypto.randomUUID();
            setNodes((nds) => nds.map((node) => {
                if (node.id === nodeId) {
                    return {
                        ...node,
                        data: {
                            ...node.data,
                            isGenerating: true,
                            messages: [...(node.data.messages as Message[]), {
                                id: assistantMsgId,
                                role: 'assistant',
                                content: '',
                                isLoading: true,
                                metadata: { source: 'gemini' } // Default to gemini during loading
                            }]
                        }
                    };
                }
                return node;
            }));

            // 2. Fetch Response
            const aiResponse = await import('@/app/actions').then(mod => mod.generateResponse(threadId, latestUserMessage));

            // Extract text and metadata from response
            const responseText = typeof aiResponse === 'string'
                ? aiResponse
                : aiResponse?.text || (aiResponse as any)?.error || "Error generating response";

            const responseMetadata = (aiResponse as any)?.metadata;
            console.log('[ChatCanvas] AI response metadata:', responseMetadata);

            // 3. Update Node with real content AND metadata
            setNodes((nds) => nds.map((node) => {
                if (node.id === nodeId) {
                    return {
                        ...node,
                        data: {
                            ...node.data,
                            isGenerating: false,
                            messages: (node.data.messages as Message[]).map((msg: Message) => {
                                if (msg.id === assistantMsgId) {
                                    return {
                                        ...msg,
                                        content: responseText,
                                        isLoading: false,
                                        metadata: responseMetadata
                                    };
                                }
                                return msg;
                            })
                        }
                    };
                }
                return node;
            }));

        } catch (e) {
            console.error("AI Generation failed", e);
            setNodes((nds) => nds.map((node) => {
                if (node.id === nodeId) {
                    return {
                        ...node,
                        data: {
                            ...node.data,
                            isGenerating: false,
                            messages: (node.data.messages as Message[]).map((msg: Message) => {
                                if (msg.isLoading) return { ...msg, content: "Error generating response.", isLoading: false };
                                return msg;
                            })
                        }
                    };
                }
                return node;
            }));
        }
    };

    const handleSend = useCallback(async (nodeId: string, text: string) => {
        console.log('[handleSend] =================START=================');
        console.log('[handleSend] nodeId:', nodeId, 'text:', text.substring(0, 50) + '...');
        setIsGenerating(true);
        try {
            // 1. Check if we need to initialize a real thread from a placeholder
            let activeNodeId = nodeId;
            let isNewThread = false;

            console.log('[handleSend] Checking if nodeId is placeholder:', nodeId);
            const isSpecialPlaceholder = nodeId === 'root-thread' || nodeId === 'user-center' || nodeId.startsWith('cat-') || nodeId.startsWith('user-');
            const isInitialRoot = nodeId === rootThreadId && (!initialNodes || initialNodes.length === 0);

            if (isSpecialPlaceholder || isInitialRoot) {
                // RACE CONDITION GUARD: If we are already creating this thread, wait or skip
                if (pendingThreads.current.has(nodeId)) {
                    console.log('[handleSend] ⚠ THREAD CREATION ALREADY IN PROGRESS for:', nodeId);
                    // We could wait, but for now let's just return to avoid duplicate insert errors
                    // In a perfect world, we'd poll or wait for the ID to update
                    return;
                }
                pendingThreads.current.add(nodeId);

                console.log('[handleSend] ✓ IS PLACEHOLDER - Creating new thread');
                // Create a real thread in DB
                let title = text.slice(0, 50);
                let parentId = 'root';

                if (nodeId.startsWith('cat-')) {
                    title = `Chat: ${nodeId.replace('cat-', '')}`;
                } else if (nodeId === 'user-center') {
                    title = "Chat with User Profile";
                }

                const newThread = await createBranch(parentId, title, nodeId);
                activeNodeId = newThread.id;
                isNewThread = true;
                console.log('[handleSend] Created new thread with ID:', activeNodeId);
            } else {
                console.log('[handleSend] ✓ IS REAL THREAD - Continuing conversation in thread:', nodeId);
            }

            // 2. Optimistically add User Message
            const userMsgId = crypto.randomUUID();
            const newMessage: Message = { id: userMsgId, role: 'user', content: text };
            console.log('[handleSend] Adding user message to node:', activeNodeId);

            setNodes((nds) => nds.map((node) => {
                if (node.id === activeNodeId) {
                    return {
                        ...node,
                        data: {
                            ...node.data,
                            messages: [...(node.data.messages as Message[] || []), newMessage],
                        }
                    };
                }
                return node;
            }));

            // 3. Persist to DB
            console.log('[handleSend] Persisting to DB...');
            await sendMessage(activeNodeId, text, 'user');

            // 4. Trigger AI (Pass text to ensure prompt availability)
            console.log('[handleSend] Triggering AI response...');
            await handleAIResponse(activeNodeId, activeNodeId, text);
            console.log('[handleSend] =================COMPLETE=================');

            // Update URL AFTER successful response to avoid race conditions
            if (isNewThread && typeof window !== 'undefined') {
                console.log('[handleSend] Updating URL to:', activeNodeId);
                window.history.replaceState(null, '', `/?threadId=${activeNodeId}`);
            }
            // if (onRefresh) onRefresh();

        } catch (error) {
            console.error("[handleSend] CRITICAL ERROR:", error);
            if (error instanceof Error) {
                console.error("[handleSend] Error Name:", error.name);
                console.error("[handleSend] Error Message:", error.message);
                console.error("[handleSend] Error Stack:", error.stack);
            }

            // If thread doesn't exist, don't just dump the user back to home
            // if (error instanceof Error && error.message.includes('not found')) {
            //     console.error('[handleSend] Thread not found, but NOT redirecting yet to see logs...');
            //     // if (typeof window !== 'undefined') {
            //     //     window.location.href = '/';
            //     // }
            // }
        } finally {
            setIsGenerating(false);
            pendingThreads.current.delete(nodeId);
        }
    }, [setNodes]);

    // Auto-layout function to organize nodes
    const applyAutoLayout = useCallback(() => {
        const currentNodes = getNodes();
        const currentEdges = getEdges(); // Get fresh edges!
        console.log('[applyAutoLayout] CALLED with', currentNodes.length, 'nodes and', currentEdges.length, 'edges');
        if (currentNodes.length === 0) return;

        // Build parent-child map
        const childrenMap = new Map<string, string[]>();
        const rootNodes: string[] = [];

        currentNodes.forEach(node => {
            const incomingEdges = currentEdges.filter(e => e.target === node.id);
            if (incomingEdges.length === 0) {
                rootNodes.push(node.id);
            } else {
                incomingEdges.forEach(edge => {
                    const children = childrenMap.get(edge.source) || [];
                    children.push(node.id);
                    childrenMap.set(edge.source, children);
                });
            }
        });

        // Layout constants
        const HORIZONTAL_SPACING = 1000; // Space between parent and child (to the right) - large to prevent overlap
        const VERTICAL_SPACING = 800;   // Space between siblings (vertically) - large to prevent overlap
        const START_X = 100;
        const START_Y = 100;

        // Position nodes in tree layout
        const positionedNodes = new Map<string, { x: number, y: number }>();

        const layoutNode = (nodeId: string, x: number, y: number): number => {
            positionedNodes.set(nodeId, { x, y });
            console.log('[Layout]', nodeId, 'at', x, y);

            const children = childrenMap.get(nodeId) || [];
            if (children.length === 0) return y;

            // First child is at parent's Y, siblings go below
            let nextY = y;
            let maxY = y;

            children.forEach((childId) => {
                const childBottomY = layoutNode(childId, x + HORIZONTAL_SPACING, nextY);
                maxY = Math.max(maxY, childBottomY);
                nextY = childBottomY + VERTICAL_SPACING;
            });

            return maxY;
        };

        // Layout from each root
        let currentY = START_Y;
        rootNodes.forEach((rootId) => {
            currentY = layoutNode(rootId, START_X, currentY);
            currentY += VERTICAL_SPACING * 2; // Extra space between root trees
        });

        // Apply positions
        setNodes(nds => nds.map(node => ({
            ...node,
            position: positionedNodes.get(node.id) || node.position
        })));

        // Zoom to fit after layout
        setTimeout(() => {
            fitView({ padding: 0.2, duration: 800, maxZoom: 1 });
        }, 100);
    }, [getNodes, getEdges, setNodes, fitView]);

    const handleBranch = useCallback(async (parentId: string, contextText: string) => {
        setIsGenerating(true);
        try {
            const nodes = getNodes();
            const parentNode = nodes.find(n => n.id === parentId);
            const parentX = parentNode?.position.x || 0;
            const parentY = parentNode?.position.y || 0;

            // Create new branch thread in DB
            const newThread = await createBranch(parentId, `Branch: ${contextText.slice(0, 20)}...`);
            console.log("[DEBUG] createBranch response:", JSON.stringify(newThread));

            // Validate the response
            if (!newThread || !newThread.id) {
                console.error("Invalid thread response:", newThread);
                alert("Failed to create branch. Please try again.");
                return;
            }

            const newNodeId = newThread.id;
            const newNode: Node = {
                id: newNodeId,
                type: 'chat',
                position: { x: parentX + 700, y: parentY }, // Same Y as parent, to the RIGHT
                data: {
                    messages: [
                        { id: crypto.randomUUID(), role: 'user', content: `Context: "${contextText}"` }
                    ],
                    isRootNode: false,
                    // Inject callbacks same as initial nodes
                    onSend: (text: string) => {
                        console.log('[ChatCanvas] onSend(branch) triggered for node:', newNodeId);
                        handleSend(newNodeId, text);
                    },
                    onBranch: handleBranch,
                    onDelete: handleDelete,
                    userName,
                    theme,
                },
            };

            setNodes((nds) => nds.concat(newNode));

            const edge: Edge = {
                id: `e${parentId}-${newNodeId}`,
                source: parentId,
                target: newNodeId,
                type: 'smoothstep',
                animated: true,
                style: { stroke: '#60a5fa', strokeWidth: 2, strokeDasharray: '5,5' }
            };
            setEdges((eds) => eds.concat(edge));

            // Apply auto-layout to organize all nodes
            setTimeout(() => {
                applyAutoLayout();

                // Focus on the newly created branch node
                setTimeout(() => {
                    const newNode = getNodes().find(n => n.id === newNodeId);
                    if (newNode) {
                        setViewport(
                            { x: -newNode.position.x + 200, y: -newNode.position.y + 100, zoom: 1 },
                            { duration: 800 }
                        );
                    }
                }, 200);
            }, 100);

            // Don't auto-trigger AI - let user type their follow-up question

        } catch (error) {
            console.error("Branching failed", error);
            alert("Failed to create branch. Please try again.");
        } finally {
            setIsGenerating(false);
        }
    }, [getNodes, setNodes, setEdges, applyAutoLayout, setViewport, edges]);

    const handleDelete = useCallback(async (nodeId: string) => {
        console.log("[handleDelete] Called with nodeId:", nodeId);
        // Alert removed as per user request

        // 1. Capture data needed for notification/backend BEFORE removing from state
        const nodeToDelete = getNodes().find(n => n.id === nodeId);
        const messages = nodeToDelete?.data?.messages as Message[] | undefined;
        const branchTitle = messages?.[0]?.content?.substring(0, 30) || "Branch";

        // Capture parent node ID for focusing after deletion
        const parentEdge = edges.find(e => e.target === nodeId);
        const parentNodeId = parentEdge?.source || null;

        // 2. OPTIMISTIC UPDATE: Remove from UI immediately
        setNodes((nds) => nds.filter((n) => n.id !== nodeId));
        setEdges((eds) => eds.filter((e) => e.source !== nodeId && e.target !== nodeId));

        // 3. Apply layout and focus IMMEDIATELY (before backend)
        setTimeout(() => {
            applyAutoLayout();

            // Focus on the parent node immediately
            setTimeout(() => {
                if (parentNodeId) {
                    const parentNode = getNodes().find(n => n.id === parentNodeId);
                    if (parentNode) {
                        setViewport(
                            { x: -parentNode.position.x + 200, y: -parentNode.position.y + 100, zoom: 1 },
                            { duration: 800 }
                        );
                    }
                }
            }, 200);
        }, 50); // Very short delay for immediate feel

        setIsGenerating(true);
        try {
            console.log("[handleDelete] Calling mergeBranch for:", nodeId);

            // 4. Call backend to merge/delete (in background)
            const result = await mergeBranch(nodeId);
            console.log("[handleDelete] mergeBranch completed successfully:", result);

            // No onRefresh needed - optimistic update already removed the node

            setMergeNotification({
                title: 'Branch Merged',
                summary: `Merged "${branchTitle}" into parent context.`
            });
            setTimeout(() => setMergeNotification(null), 3000);

        } catch (error) {
            console.error("Delete failed", error);
            // Ideally revert UI here, but for now we won't blocking user
        } finally {
            setIsGenerating(false);
        }
    }, [getNodes, setNodes, setEdges, setMergeNotification, applyAutoLayout, setViewport, edges]);

    // Re-initialize if initialProps change (e.g. DB Load)
    useEffect(() => {
        if (initialNodes.length > 0) {
            console.log('[ChatCanvas] Initializing nodes from props:', initialNodes.length);
            const incomingEdges = new Set(initialEdges.map(e => e.target));

            setNodes(initialNodes.map(n => ({
                ...n,
                data: {
                    ...n.data,
                    isRootNode: !incomingEdges.has(n.id),
                    onSend: (text: string) => {
                        console.log('[ChatCanvas] onSend triggered for node:', n.id);
                        handleSend(n.id, text);
                    },
                    onBranch: handleBranch,
                    onDelete: handleDelete,
                    userName,
                    theme,
                }
            })));
            setEdges(initialEdges);
        } else {
            console.log('[ChatCanvas] Injecting callbacks into placeholder nodes');
            // No initialNodes - inject callbacks into existing state nodes (like the default one)
            setNodes((currentNodes) => currentNodes.map(n => ({
                ...n,
                data: {
                    ...n.data,
                    onSend: (text: string) => {
                        console.log('[ChatCanvas] onSend(placeholder) triggered for node:', n.id);
                        handleSend(n.id, text);
                    },
                    onBranch: handleBranch,
                    onDelete: handleDelete,
                    userName,
                    theme,
                }
            })));
        }
    }, [initialNodes, initialEdges, setNodes, setEdges, handleSend, handleBranch, handleDelete, userName, theme]);


    return (
        // bg-transparent to allow global body pattern to show through
        <div className="w-full h-full bg-transparent relative">
            <ReactFlow
                nodes={nodes}
                edges={edges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                nodeTypes={nodeTypes as any}
                defaultViewport={{ x: 50, y: 50, zoom: 0.95 }}
                className="bg-transparent"
                minZoom={0.1}
                maxZoom={1.5}
                nodesDraggable={true}
                elementsSelectable={true}
                selectNodesOnDrag={false}
                selectionOnDrag={false}
                panOnDrag={[1]}
            >
                {/* 
                   Background: Passing 'transparent' doesn't easily work with hex color prop expectation if library validates it.
                   But we can try passing a dummy color and relying on CSS to override or just use 'variant={BackgroundVariant.Dots}' 
                   and let the global theme handle the background.
                   Actually, if we remove 'color', it defaults to grey. 
                   We should set gap and size, but maybe hide the background pattern of ReactFlow if we want our custom one?
                   OR we can try to style the dots. 
                   The library adds inline styles.
                   Let's try just NOT rendering Background if we want our global pattern, 
                   OR render it with a semi-transparent color if possible. 
                   For now, let's keep it but make it subtle using a standard hex that works on dark/light roughly or maybe just remove it?
                   Remvoing it is cleaner if we have a cool global background.
                */}
                <Background
                    gap={24}
                    size={1}
                    className="opacity-20" // Use tailwind opacity
                // color="#888" // Neutral grey that tints with the background
                />

                <Controls className="!bg-card !border-border !text-foreground [&>button]:!fill-foreground [&>button]:!border-border hover:[&>button]:!bg-muted" />
                <MiniMap
                    className="!bg-card !border-border"
                    nodeColor="#888" // Static color for now, hard to make dynamic without hook
                    maskColor="rgba(0, 0, 0, 0.6)"
                />
            </ReactFlow>

            {/* Global Loading Indicator if needed */}
            {isGenerating && (
                <div className="absolute top-4 right-4 bg-popover p-2 rounded-full shadow-lg border border-primary/30 animate-pulse z-50 text-primary">
                    <Loader2 className="animate-spin" />
                </div>
            )}

            {/* Merge Success Notification */}
            <AnimatePresence>
                {mergeNotification && (
                    <motion.div
                        initial={{ opacity: 0, y: 50, scale: 0.9 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -20, scale: 0.95 }}
                        transition={{ type: "spring", duration: 0.5 }}
                        className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-50"
                    >
                        <div className="bg-gradient-to-r from-emerald-500/90 to-green-500/80 backdrop-blur-lg px-6 py-4 rounded-lg shadow-2xl border border-emerald-400/30 max-w-md">
                            <div className="flex items-start gap-3">
                                <div className="bg-white/20 p-2 rounded-full">
                                    <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                                    </svg>
                                </div>
                                <div className="flex-1">
                                    <h4 className="text-white font-semibold text-sm mb-1">Branch Merged Successfully</h4>
                                    <p className="text-white/90 text-xs line-clamp-2">
                                        <span className="font-medium">'{mergeNotification.title}...'</span> context merged to main chat
                                    </p>
                                </div>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

export function ChatCanvasWrapper(props: ChatCanvasProps) {
    return (
        <ReactFlowProvider>
            <ChatCanvas {...props} />
        </ReactFlowProvider>
    );
}
