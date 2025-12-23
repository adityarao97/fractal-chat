'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Loader2, CheckCircle, Terminal } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface ThinkingItem {
    id: string; // Message ID
    toolName: string;
    status: 'pending' | 'done';
    args?: any;
    result?: any;
}

interface ThinkingAccordionProps {
    items: ThinkingItem[];
}

export default function ThinkingAccordion({ items }: ThinkingAccordionProps) {
    const [isOpen, setIsOpen] = useState(true);

    if (items.length === 0) return null;

    return (
        <div className="my-2 border border-slate-700/50 rounded-lg bg-slate-900/30 overflow-hidden">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex items-center justify-between p-2 text-xs text-slate-400 hover:text-slate-300 hover:bg-slate-800/50 transition-colors"
            >
                <div className="flex items-center gap-2">
                    <Terminal size={14} />
                    <span>Thinking Process ({items.length} steps)</span>
                </div>
                {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ height: 0 }}
                        animate={{ height: 'auto' }}
                        exit={{ height: 0 }}
                        className="overflow-hidden"
                    >
                        <div className="p-2 space-y-2 border-t border-slate-700/30">
                            {items.map((item) => (
                                <div key={item.id} className="flex items-start gap-2 text-xs font-mono">
                                    <div className="mt-0.5">
                                        {item.status === 'pending' ? (
                                            <Loader2 size={12} className="animate-spin text-blue-400" />
                                        ) : (
                                            <CheckCircle size={12} className="text-green-500" />
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <div className="font-semibold text-slate-300">
                                            {item.toolName}
                                        </div>
                                        {item.args && (
                                            <div className="text-slate-500 break-all">
                                                Args: {JSON.stringify(item.args).slice(0, 50)}...
                                            </div>
                                        )}
                                        {item.result && (
                                            <div className="text-slate-600 mt-1 pl-2 border-l-2 border-slate-800">
                                                Result: {JSON.stringify(item.result).slice(0, 50)}...
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
