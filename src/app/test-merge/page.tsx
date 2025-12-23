'use client';

import { useState } from 'react';
import { mergeBranch } from '@/app/actions';

export default function TestMergePage() {
    const [branchId, setBranchId] = useState('');
    const [result, setResult] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    const handleMerge = async () => {
        setLoading(true);
        setResult(null);
        try {
            const res = await mergeBranch(branchId);
            setResult(res);
        } catch (e: any) {
            setResult({ error: e.toString() });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-8 font-sans max-w-2xl mx-auto">
            <h1 className="text-2xl font-bold mb-6 text-gray-800">Test Merge Branch</h1>

            <div className="mb-6 space-y-2">
                <label className="block text-sm font-medium text-gray-700">Branch UUID</label>
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={branchId}
                        onChange={(e) => setBranchId(e.target.value)}
                        placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
                        className="flex-1 border border-gray-300 p-2 rounded focus:ring-2 focus:ring-blue-500 focus:outline-none text-black"
                    />
                    <button
                        onClick={handleMerge}
                        disabled={loading || !branchId}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded font-medium disabled:opacity-50 transition-colors"
                    >
                        {loading ? 'Merging...' : 'Merge'}
                    </button>
                </div>
                <p className="text-xs text-gray-500">
                    Make sure the UUID exists in the `threads` table and has messages.
                </p>
            </div>

            {result && (
                <div className={`p-4 rounded border ${result.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                    <h2 className={`font-bold mb-2 ${result.success ? 'text-green-800' : 'text-red-800'}`}>
                        {result.success ? 'Success' : 'Error'}
                    </h2>
                    <pre className="whitespace-pre-wrap text-sm text-gray-800 overflow-auto max-h-96">
                        {JSON.stringify(result, null, 2)}
                    </pre>
                </div>
            )}
        </div>
    );
}
