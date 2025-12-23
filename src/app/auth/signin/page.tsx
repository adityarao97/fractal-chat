
"use client";

import { signIn } from "next-auth/react";
import { Github, Chrome, CircuitBoard, AlertCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

// Separate component to use useSearchParams
function SignInContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const error = searchParams.get("error");
    const [isLoading, setIsLoading] = useState(false);

    // Simplistic client-side session check (for a real app, use useSession or server-side redirect)
    // But since we want to avoid flicker, let's rely on the user status. 
    // Actually, middleware usually handles the "if logged in" redirect, but middleware is tricky with static pages.
    // Let's check session via an API call or just proceed. 
    // The user asked to show a "Welcome" message if logged in.

    // We can fetch the session
    const [user, setUser] = useState<{ name?: string | null, email?: string | null, image?: string | null } | null>(null);

    useEffect(() => {
        fetch('/api/auth/session').then(res => res.json()).then(data => {
            if (data?.user) {
                setUser(data.user);
            }
        });
    }, []);

    const handleLogin = (provider: string) => {
        setIsLoading(true);
        signIn(provider, { callbackUrl: "/" });
    };

    if (user) {
        return (
            <div className="flex flex-col items-center justify-center p-8 md:p-14 text-center animate-fade-in-up">
                <div className="w-20 h-20 rounded-full bg-blue-500/20 flex items-center justify-center mb-6">
                    <img src={user.image || "https://api.dicebear.com/7.x/avataaars/svg?seed=" + user.name} alt="Profile" className="w-16 h-16 rounded-full" />
                </div>
                <h2 className="text-3xl font-bold mb-2">Welcome back, {user.name}</h2>
                <p className="text-slate-400 mb-8">You are already signed in.</p>

                <button
                    onClick={() => router.push('/')}
                    className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-blue-500/20 transition-all"
                >
                    Go to Fractal
                </button>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center p-8 md:p-14">
            <div className="w-full max-w-sm space-y-8">
                <div className="text-center md:text-left">
                    <h2 className="text-2xl font-bold tracking-tight">Sign in to your account</h2>
                    <p className="mt-2 text-sm text-slate-400">
                        Connect your credentials to access your fractal graph.
                    </p>
                </div>

                {error && (
                    <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4 flex items-start gap-3 text-red-200 text-sm">
                        <AlertCircle size={18} className="mt-0.5 shrink-0" />
                        <div>
                            <span className="font-semibold block mb-1">Authentication Error</span>
                            {error === "OAuthAccountNotLinked"
                                ? "Another account already exists with this email. Please sign in with the original provider."
                                : "An error occurred during sign in. Please try again."}
                        </div>
                    </div>
                )}

                <div className="space-y-4">
                    <button
                        onClick={() => handleLogin("google")}
                        disabled={isLoading}
                        className="w-full h-12 flex items-center justify-center gap-3 bg-white hover:bg-gray-100 text-slate-900 rounded-lg font-semibold transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        <Chrome size={20} />
                        <span>Continue with Google</span>
                    </button>

                    <button
                        onClick={() => handleLogin("github")}
                        disabled={isLoading}
                        className="w-full h-12 flex items-center justify-center gap-3 bg-[#24292F] hover:bg-[#2c323b] text-white rounded-lg font-semibold transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 border border-slate-700 disabled:opacity-70 disabled:cursor-not-allowed"
                    >
                        <Github size={20} />
                        <span>Continue with GitHub</span>
                    </button>
                </div>

                <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-slate-800" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-slate-950 px-2 text-slate-500">Secure Authentication</span>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function SignInPage() {
    return (
        <div className="min-h-screen grid grid-cols-1 md:grid-cols-2 bg-slate-950 text-white overflow-hidden">
            {/* Left Panel - Visuals */}
            <div className="relative hidden md:flex flex-col items-center justify-center p-10 bg-slate-900 overflow-hidden">
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-900/40 via-slate-900 to-slate-950 pointer-events-none" />

                <div className="relative z-10 flex flex-col items-center text-center space-y-6 max-w-lg">
                    <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center shadow-2xl shadow-blue-500/20 mb-4 animate-float">
                        <CircuitBoard className="text-white w-12 h-12" />
                    </div>
                    <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
                        Fractal <span className="bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">Memory</span>
                    </h1>
                    <p className="text-slate-400 text-lg leading-relaxed">
                        Your personal agentic chat assistant that grows with you. Powered by Supermemory and Infinite Context.
                    </p>
                </div>
            </div>

            {/* Right Panel - Login Form */}
            <Suspense fallback={<div className="flex items-center justify-center p-14">Loading...</div>}>
                <SignInContent />
            </Suspense>
        </div>
    );
}
