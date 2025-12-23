'use client';

import { useState } from 'react';
import { Mail, Calendar, Check, X, Send } from 'lucide-react';

interface ActionCardProps {
    data: any; // The structured payload from emailTool/calendarTool
    onConfirm: () => void;
    onReject: () => void;
}

export default function ActionCard({ data, onConfirm, onReject }: ActionCardProps) {
    const isEmail = data.actionType === 'email';
    // const isCalendar = ...

    if (!isEmail) return <div className="p-4 bg-red-900/20 text-red-200">Unknown Action Type {JSON.stringify(data)}</div>;

    const { recipient, subject, body } = data.data;

    return (
        <div className="my-4 mx-auto max-w-sm rounded-xl overflow-hidden bg-slate-800 border border-slate-600 shadow-xl">
            <div className={`p-4 ${isEmail ? 'bg-blue-900/30' : 'bg-green-900/30'} flex items-center gap-2 border-b border-slate-700`}>
                {isEmail ? <Mail className="text-blue-400" size={18} /> : <Calendar className="text-green-400" size={18} />}
                <span className="font-semibold text-slate-200">{isEmail ? 'Draft Email' : 'Calendar Event'}</span>
            </div>

            <div className="p-4 space-y-3">
                <div>
                    <div className="text-xs text-slate-500 uppercase tracking-wider font-bold">To</div>
                    <div className="text-sm text-slate-300 bg-slate-900/50 p-2 rounded">{recipient}</div>
                </div>
                <div>
                    <div className="text-xs text-slate-500 uppercase tracking-wider font-bold">Subject</div>
                    <div className="text-sm text-slate-300 font-medium">{subject}</div>
                </div>
                <div>
                    <div className="text-xs text-slate-500 uppercase tracking-wider font-bold">Body</div>
                    <div className="text-sm text-slate-400 bg-slate-900/50 p-2 rounded min-h-[80px] whitespace-pre-wrap">{body}</div>
                </div>
            </div>

            <div className="p-3 bg-slate-900/50 border-t border-slate-700 flex gap-2 justify-end">
                <button
                    onClick={onReject}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs text-red-400 hover:bg-red-900/20 rounded transition-colors"
                >
                    <X size={14} /> Reject
                </button>
                <button
                    onClick={onConfirm}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs bg-blue-600 hover:bg-blue-500 text-white rounded font-medium transition-colors"
                >
                    <Send size={14} /> Confirm & Send
                </button>
            </div>
        </div>
    );
}
