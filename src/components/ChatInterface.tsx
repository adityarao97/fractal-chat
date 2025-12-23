'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, GitBranch, GitMerge, ArrowLeft } from 'lucide-react';
import { sendMessage, createBranch, mergeBranch, getThreadMessages, generateResponse } from '@/app/actions';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import ThinkingAccordion from './ThinkingAccordion';
import ActionCard from './ActionCard';

// Helper for classes
function cn(...inputs: (string | undefined | null | false)[]) {
    return twMerge(clsx(inputs));
}

interface Message {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
}

interface ChatInterfaceProps {
    threadId: string;
    initialMessages: Message[];
    isBranch?: boolean;
    onClose?: () => void;
    onBranch?: (messageId: string) => void;
}

// Helper to parse system content
function parseSystemMessage(content: string) {
    try {
        return JSON.parse(content);
    } catch (e) {
        return null;
    }
}

export default function ChatInterface({ threadId, initialMessages, isBranch = false, onClose, onBranch }: ChatInterfaceProps) {
    const [messages, setMessages] = useState<Message[]>(initialMessages);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        console.log('[ChatInterface] Messages updated:', messages);
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Process messages to handle Thinking and Action Cards
    const renderList = useMemo(() => {
        return messages.reduce((acc: any[], m) => {
            const last = acc[acc.length - 1];

            // Helper to process structured data (either from system or special assistant msg)
            const processThinking = (data: any, msgId: string) => {
                const isActionCard = data.type === 'tool_result' && data.result?.actionType;

                if (isActionCard) {
                    if (last && last.type === 'thinking') {
                        last.items.push({
                            id: msgId,
                            toolName: data.toolName,
                            status: 'done',
                            result: data.result,
                            isAction: true,
                            toolCallId: data.toolCallId
                        });
                    }
                    acc.push({
                        type: 'action',
                        id: `card-${msgId}`,
                        data: data.result
                    });
                    return true;
                }

                if (last && last.type === 'thinking') {
                    if (data.type === 'tool_call') {
                        last.items.push({
                            id: msgId,
                            toolName: data.toolName,
                            status: 'pending',
                            args: data.args,
                            toolCallId: data.toolCallId
                        });
                    } else if (data.type === 'tool_result') {
                        const match = last.items.find((i: any) => i.toolCallId === data.toolCallId);
                        if (match) {
                            match.status = 'done';
                            match.result = data.result;
                        } else {
                            last.items.push({
                                id: msgId,
                                toolName: data.toolName,
                                status: 'done',
                                result: data.result,
                                toolCallId: data.toolCallId
                            });
                        }
                    }
                } else {
                    if (data.type === 'tool_call') {
                        acc.push({
                            type: 'thinking',
                            id: `think-${msgId}`,
                            items: [{
                                id: msgId,
                                toolName: data.toolName,
                                status: 'pending',
                                args: data.args,
                                toolCallId: data.toolCallId
                            }]
                        });
                    } else if (data.type === 'tool_result') {
                        acc.push({
                            type: 'thinking',
                            id: `think-${msgId}`,
                            items: [{
                                id: msgId,
                                toolName: data.toolName,
                                status: 'done',
                                result: data.result,
                                toolCallId: data.toolCallId
                            }]
                        });
                    }
                }
                return true;
            };

            // Helper to attempt parsing content as a thinking block
            const tryParseThinking = (content: string, msgId: string) => {
                const cleaned = content.replace(/^```json\s*/, '').replace(/^```\s*/, '').replace(/```$/, '').trim();
                // Optimization: Quick check if it looks like an object
                if (!cleaned.startsWith('{')) return false;

                const data = parseSystemMessage(cleaned);
                if (data && (data.type === 'tool_call' || data.type === 'tool_result')) {
                    // Normalize result if it's an object/string mix
                    if (data.type === 'tool_result' && typeof data.result === 'object') {
                        // Keep as object for ActionCard logic
                    }
                    if (processThinking(data, msgId)) return true;
                }
                return false;
            };

            if (m.role === 'system') {
                if (tryParseThinking(m.content, m.id)) return acc;
                // Debug: Show unparsed system messages
                acc.push({ type: 'message', role: 'system', content: `[System/Unparsed]: ${m.content}`, id: m.id });
                return acc;
            }

            // Fallback for Assistant messages that are actually tool JSON (DB role mismatch issue or LLM hallucination)
            if (m.role === 'assistant') {
                if (tryParseThinking(m.content, m.id)) return acc;
            }

            acc.push({ type: 'message', ...m });
            return acc;
        }, []);
    }, [messages]);

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!input.trim()) return;

        const userMsg = input;
        setInput('');

        // Optimistic update
        const tempId = Math.random().toString();
        setMessages(prev => [...prev, { id: tempId, role: 'user', content: userMsg }]);
        setLoading(true);

        try {
            await sendMessage(threadId, userMsg, 'user');
            await generateResponse(threadId, userMsg);
            const freshMessages = await getThreadMessages(threadId);
            setMessages(freshMessages as any);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }

    async function handleBranch() {
        if (onBranch) onBranch(threadId);
    }

    async function handleMerge() {
        if (!isBranch) return;
        if (confirm('Merge this branch back to trunk?')) {
            await mergeBranch(threadId);
            if (onClose) onClose();
        }
    }

    return (
        <div className={cn(
            "flex flex-col h-full bg-slate-950/50 backdrop-blur-md border-r border-slate-800",
            isBranch ? "border-l border-l-slate-700 bg-slate-900/80" : ""
        )}>
            {/* Header */}
            <div className="p-4 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {isBranch && onClose && (
                        <button onClick={onClose} className="p-1 hover:bg-white/10 rounded">
                            <ArrowLeft size={16} />
                        </button>
                    )}
                    <h2 className="text-sm font-semibold text-slate-200">
                        {isBranch ? "Branch (Deep Dive)" : "Trunk (Main Thread)"}
                    </h2>
                </div>
                <div className="flex gap-2">
                    {!isBranch && (
                        <button onClick={handleBranch} className="text-xs flex items-center gap-1 bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded text-cyan-400">
                            <GitBranch size={14} /> Branch
                        </button>
                    )}
                    {isBranch && (
                        <button onClick={handleMerge} className="text-xs flex items-center gap-1 bg-purple-900/50 hover:bg-purple-900 px-2 py-1 rounded text-purple-300">
                            <GitMerge size={14} /> Merge
                        </button>
                    )}
                </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {renderList.map((item: any) => {
                    if (item.type === 'thinking') {
                        return <ThinkingAccordion key={item.id} items={item.items} />;
                    }
                    if (item.type === 'action') {
                        return (
                            <ActionCard
                                key={item.id}
                                data={item.data}
                                onConfirm={() => sendMessage(threadId, "Confirmed", 'user')}
                                onReject={() => sendMessage(threadId, "Rejected", 'user')}
                            />
                        );
                    }

                    const m = item;
                    return (
                        <motion.div
                            key={m.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={cn(
                                "max-w-[85%] p-3 rounded-lg text-sm leading-relaxed",
                                m.role === 'user' ? "ml-auto bg-blue-600/20 text-blue-100 border border-blue-500/20" :
                                    m.role === 'system' ? "mx-auto bg-slate-800/50 text-slate-400 text-xs text-center border border-slate-700" :
                                        "bg-slate-800/50 text-slate-200 border border-slate-700"
                            )}
                        >
                            {m.content}
                        </motion.div>
                    );
                })}
                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form onSubmit={handleSubmit} className="p-4 border-t border-white/5 flex gap-2">
                <input
                    className="flex-1 bg-slate-900/50 border border-slate-700 rounded-full px-4 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
                    placeholder="Type a message..."
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    disabled={loading}
                />
                <button disabled={loading} className="p-2 bg-blue-600 rounded-full text-white hover:bg-blue-500 disabled:opacity-50">
                    <Send size={18} />
                </button>
            </form>
        </div>
    );
}
