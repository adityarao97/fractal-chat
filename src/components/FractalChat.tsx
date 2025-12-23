'use client';

import { useState, useEffect } from 'react';
// import { useSearchParams } from 'next/navigation';
import { getGraphData, getChatState, handleSignOut } from '@/app/actions';
import { ChatCanvasWrapper } from '@/components/ChatCanvas';
import GraphView from '@/components/GraphView';
import { MessageSquare, Network, Box, Loader2 } from 'lucide-react';
import { Node, Edge } from '@xyflow/react';
import { ThemeToggle } from './ThemeToggle';

export default function FractalChat({ userName, threadId }: { userName?: string, threadId?: string | null }) {
    // View State: 'chat' (Infinite Canvas) or 'mindmap' (GraphView)
    const [view, setView] = useState<'chat' | 'mindmap'>('chat');

    // Data State
    const [graphData, setGraphData] = useState<any>({ nodes: [], links: [] });
    const [initialNodes, setInitialNodes] = useState<Node[]>([]);
    const [initialEdges, setInitialEdges] = useState<Edge[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // const searchParams = useSearchParams();
    // const threadId = searchParams.get('threadId');
    const [placeholderId] = useState(() => crypto.randomUUID());
    const activeThreadId = threadId || placeholderId;

    const loadData = async (silent = false) => {
        if (!silent) setIsLoading(true);
        try {
            const [gData, chatData] = await Promise.all([
                getGraphData(),
                getChatState()
            ]);

            setGraphData(gData);
            setInitialNodes(chatData.nodes);
            setInitialEdges(chatData.edges);

        } catch (e) {
            console.error("Failed to load data", e);
        } finally {
            if (!silent) setIsLoading(false);
        }
    };

    // Fetch Data - only on mount
    useEffect(() => {
        loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const onRefreshRequired = () => {
        loadData(true); // Silent refresh
    };

    return (
        <div className="flex h-screen w-screen bg-transparent text-foreground overflow-hidden font-sans selection:bg-primary/30">
            {/* View Switcher / Navbar */}
            <div className="absolute top-6 left-1/2 transform -translate-x-1/2 z-50 flex items-center gap-1 bg-card/80 backdrop-blur-md p-1.5 rounded-full border border-border shadow-2xl">
                <button
                    onClick={() => setView('chat')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${view === 'chat'
                        ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                        }`}
                >
                    <MessageSquare size={16} />
                    <span>Chat Canvas</span>
                </button>
                <button
                    onClick={() => setView('mindmap')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${view === 'mindmap'
                        ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                        }`}
                >
                    <Network size={16} />
                    <span>Mind Map</span>
                </button>
            </div>

            {/* Main Content Area */}
            <div className="w-full h-full relative">
                {isLoading && initialNodes.length === 0 ? (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Loader2 className="animate-spin text-primary" size={32} />
                    </div>
                ) : (
                    <>
                        {/* Chat Canvas View */}
                        <div
                            className={`absolute inset-0 transition-opacity duration-500 ${view === 'chat' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
                                }`}
                        >
                            <ChatCanvasWrapper
                                initialNodes={initialNodes}
                                initialEdges={initialEdges}
                                rootThreadId={activeThreadId}
                                userName={userName}
                                onRefresh={onRefreshRequired}
                            />
                        </div>

                        {/* Mind Map View */}
                        <div
                            className={`absolute inset-0 transition-opacity duration-500 ${view === 'mindmap' ? 'opacity-100 z-10 pointer-events-auto' : 'opacity-0 z-0 pointer-events-none'
                                }`}
                        >
                            <GraphView data={graphData} />
                        </div>
                    </>
                )}
            </div>

            {/* Branding / Info */}
            <div className="absolute bottom-6 left-6 z-40 text-xs text-muted-foreground font-mono flex items-center gap-2 opacity-50 hover:opacity-100 transition-opacity">
                <Box size={14} />
                FRACTAL // SUPERMEMORY
            </div>


            {/* Top Right Controls: Theme Toggle & Sign Out */}
            <div className="absolute top-6 right-6 z-50 flex items-center gap-4">
                <ThemeToggle userName={userName} />
                <form action={handleSignOut}>
                    <button type="submit" className="text-xs text-muted-foreground hover:text-destructive font-mono transition-colors">
                        [SIGN OUT]
                    </button>
                </form>
            </div>
        </div>
    );
}
