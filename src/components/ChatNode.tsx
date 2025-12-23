import { Handle, Position, NodeProps, NodeToolbar } from '@xyflow/react';
import { Bot, User, Plus, Copy, Send, Loader2, GitMerge } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export type Message = {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    isLoading?: boolean;
    metadata?: { source?: 'gemini' | 'exa' | 'supermemory' };
};

export type ChatNodeData = {
    messages: Message[];
    onSend: (message: string) => void;
    onBranch?: (id: string, text: string) => void;
    onDelete?: (id: string) => void;
    isGenerating?: boolean;
    isRootNode?: boolean;
    userName?: string;
    theme?: string;
};

export default function ChatNode({ id, data, selected }: NodeProps<any>) {
    const [selection, setSelection] = useState('');
    const [inputValue, setInputValue] = useState('');
    const [isHovered, setIsHovered] = useState(false);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    // Auto-resize textarea
    useEffect(() => {
        if (textareaRef.current) {
            textareaRef.current.style.height = 'auto';
            textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
        }
    }, [inputValue]);

    // Scroll to bottom on new messages
    useEffect(() => {
        if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [data.messages]);

    const handleMouseUp = () => {
        const text = window.getSelection()?.toString();
        if (text && text.length > 2) {
            setSelection(text);
        }
    };

    const handleSend = () => {
        console.log('[ChatNode] handleSend called, inputValue:', inputValue, 'onSend exists:', !!data.onSend);
        if (!inputValue.trim()) {
            console.log('[ChatNode] Input empty, returning');
            return;
        }
        console.log('[ChatNode] Sending message to parent...');
        data.onSend?.(inputValue);
        setInputValue('');
        if (textareaRef.current) textareaRef.current.style.height = 'auto';
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    // Theme-based quirky messages
    const getThemeMessage = (theme?: string) => {
        const messages: Record<string, string> = {
            'system': 'Your thoughts, infinitely branched.',
            'clair-obscure': 'Shadows and light dance where knowledge blooms.',
            'batman': 'The night is darkest before the answers dawn.',
            'harry-potter': 'Mischief managed. Now, what spells shall we brew?',
            'rdr2': 'Saddle up, partner. This frontier runs on questions.',
            'coding': 'The matrix awaits your commands.',
            'one-piece': 'Set sail on the Grand Line of knowledge!',
            'bleach': 'Soul reapers seek truth. What mysteries shall we cut through?',
            'naruto': 'The Will of Fire burns brightest in curious minds.',
            'solo-leveling': 'Arise! Your quest for answers begins now.',
        };
        return messages[theme || 'system'] || messages['system'];
    };

    return (
        <div
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            className="relative group min-w-[500px] max-w-[800px]"
        >
            <NodeToolbar isVisible={!!selection} position={Position.Top} offset={10} className="flex gap-1 bg-popover border border-border p-1 rounded-lg shadow-xl text-popover-foreground">
                <button
                    className="p-1.5 hover:bg-primary/20 text-primary rounded-md transition-colors"
                    onClick={() => {
                        data.onBranch?.(id, selection);
                        setSelection('');
                    }}
                    title="Branch from selection"
                >
                    <Plus size={16} />
                </button>
                <button
                    className="p-1.5 hover:bg-muted text-muted-foreground hover:text-foreground rounded-md transition-colors"
                    onClick={() => {
                        navigator.clipboard.writeText(selection);
                        setSelection('');
                    }}
                    title="Copy"
                >
                    <Copy size={16} />
                </button>
            </NodeToolbar>

            <Handle type="target" position={Position.Top} className="!bg-muted-foreground !w-3 !h-3 !-top-2 opacity-0 pointer-events-none" />

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`
                    w-full rounded-sm shadow-2xl backdrop-blur-md border border-border/50 bg-card/95
                    transition-all duration-300 overflow-hidden flex flex-col
                    ${selected ? 'ring-2 ring-ring/50 shadow-primary/20' : ''}
                `}
                onMouseUp={handleMouseUp}
            >
                {/* Delete button (X) */}
                {!data.isRootNode && (
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            e.preventDefault();
                            console.log("[ChatNode] Delete clicked for:", id, "Handler exists:", !!data.onDelete);
                            data.onDelete?.(id);
                        }}
                        className="absolute top-2 right-2 p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all opacity-0 group-hover:opacity-100 z-50"
                        title="Delete and merge branch"
                    >
                        <Plus size={18} className="rotate-45" />
                    </button>
                )}

                {/* Drag Handle Header - invisible but allows dragging */}
                <div className="w-full h-3 cursor-move bg-transparent hover:bg-primary/5 transition-colors" title="Drag to move node" />

                {/* Welcome Message - only shown when empty */}
                {data.messages.length === 0 && (
                    <div className="p-6 text-center space-y-3">
                        <div className="text-2xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">
                            Hi{data.userName ? ` ${data.userName}` : ''}! 👋
                        </div>
                        <div className="text-muted-foreground text-sm">
                            How can I help you today?
                        </div>
                        <div className="text-xs text-muted-foreground/70 italic">
                            {getThemeMessage(data.theme)}
                        </div>
                    </div>
                )}

                {/* Messages Container */}
                <div className="flex flex-col max-h-[600px] overflow-y-auto custom-scrollbar" style={{ userSelect: 'text' }}>
                    {data.messages
                        .filter((msg: any) => {
                            // Filter out system messages (tool calls/results)
                            if (msg.role === 'system') return false;

                            // Also filter out assistant messages that are actually tool JSON
                            if (msg.role === 'assistant') {
                                try {
                                    const trimmed = msg.content.trim();
                                    if (trimmed.startsWith('{') && trimmed.includes('"type"') &&
                                        (trimmed.includes('"tool_call"') || trimmed.includes('"tool_result"'))) {
                                        return false;
                                    }
                                } catch (e) {
                                    // Not JSON, keep it
                                }
                            }

                            return true;
                        })
                        .map((msg: Message, index: number) => (
                            <div
                                key={msg.id || index}
                                className={`
                                p-6 border-b border-border/50 last:border-0
                                ${msg.role === 'assistant' ? 'bg-muted/40' : 'bg-transparent'}
                            `}
                            >
                                <div className="flex items-center gap-3 mb-3 opacity-70">
                                    <div className={`p-1 rounded-md ${msg.role === 'user' ? 'bg-primary/10 text-primary' : 'bg-secondary text-secondary-foreground'}`}>
                                        {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                                    </div>
                                    <span className="font-medium text-muted-foreground text-xs uppercase tracking-wider">
                                        {msg.role === 'user' ? 'You' : (msg.metadata?.source === 'exa' ? 'Exa' : msg.metadata?.source === 'gemini' ? 'Gemini' : 'Supermemory')}
                                    </span>
                                    {msg.role === 'assistant' && !msg.isLoading && (
                                        <button
                                            className="ml-auto text-muted-foreground hover:text-foreground opacity-0 group-hover:opacity-100 transition-opacity"
                                            onClick={() => navigator.clipboard.writeText(msg.content)}
                                        >
                                            <Copy size={12} />
                                        </button>
                                    )}
                                </div>

                                <div className="text-card-foreground text-[15px] font-sans whitespace-pre-wrap pl-8 leading-7 nodrag" style={{ userSelect: 'text', cursor: 'text' }}>
                                    {msg.isLoading ? (
                                        <div className="flex items-center gap-2 text-muted-foreground">
                                            <Loader2 size={16} className="animate-spin" />
                                            <span className="text-sm">Thinking...</span>
                                        </div>
                                    ) : (
                                        msg.content
                                    )}
                                </div>
                            </div>
                        ))}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input Area (Sticky Bottom) */}
                <div className="p-4 bg-card/50 border-t border-border/50">
                    <div className="relative flex items-end gap-2 bg-muted/50 border border-border/50 rounded-sm p-2 focus-within:ring-2 focus-within:ring-ring/30 focus-within:border-ring/40 transition-all">
                        <textarea
                            ref={textareaRef}
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Reply to this thread..."
                            className="flex-1 bg-transparent border-none outline-none text-foreground placeholder:text-muted-foreground resize-none min-h-[24px] max-h-[200px] py-1 px-2 text-sm"
                            rows={1}
                        />
                        <button
                            type="button"
                            onClick={handleSend}
                            disabled={!inputValue.trim() || data.isGenerating}
                            className={`
                                p-2 rounded-lg transition-all duration-200
                                ${inputValue.trim() && !data.isGenerating
                                    ? 'bg-primary text-primary-foreground hover:bg-primary/90 shadow-lg shadow-primary/20'
                                    : 'bg-muted text-muted-foreground cursor-not-allowed'}
                            `}
                        >
                            {data.isGenerating ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                        </button>
                    </div>
                </div>

            </motion.div>

            <Handle type="source" position={Position.Bottom} className="!bg-muted-foreground !w-3 !h-3 !-bottom-2 opacity-0 pointer-events-none" />
        </div>
    );
}
