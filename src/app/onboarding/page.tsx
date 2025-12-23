"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { submitOnboarding } from "@/app/actions";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, CheckCircle2, Terminal, Linkedin, Github, Twitter } from "lucide-react";

const LOADING_STEPS = [
    { text: "Initializing identity verification...", icon: Terminal },
    { text: "Connecting to LinkedIn graph...", icon: Linkedin },
    { text: "Analyzing professional work history...", icon: Linkedin },
    { text: "Fetching GitHub repositories...", icon: Github },
    { text: "Processing code contributions...", icon: Github },
    { text: "Syncing X (Twitter) social data...", icon: Twitter },
    { text: "Building Fractal profile context...", icon: Terminal },
    { text: "Finalizing secure environment...", icon: CheckCircle2 },
];

export default function OnboardingPage() {
    const router = useRouter();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [formData, setFormData] = useState({
        name: "",
        age: "",
        profession: "",
        linkedin: "",
        github: "",
        twitter: "",
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            // Start the actual submission in the background
            const submissionPromise = submitOnboarding({
                name: formData.name,
                age: formData.age,
                profession: formData.profession,
                socials: {
                    linkedin: formData.linkedin,
                    github: formData.github,
                    twitter: formData.twitter
                }
            });

            // Simulate the steps visually
            for (let i = 0; i < LOADING_STEPS.length; i++) {
                setCurrentStep(i);
                // Random duration between 800ms and 1400ms for realism
                await new Promise(resolve => setTimeout(resolve, 800 + Math.random() * 600));
            }

            // Ensure submission is actually done
            await submissionPromise;

            router.push("/");
        } catch (error) {
            console.error("Onboarding failed", error);
            setIsSubmitting(false);
            // Optionally show error state
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-950 text-white p-4 overflow-hidden relative">

            {/* Background ambient glow */}
            <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
                <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[120px]" />
                <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 rounded-full blur-[120px]" />
            </div>

            <div className="max-w-md w-full relative z-10">
                <AnimatePresence mode="wait">
                    {!isSubmitting ? (
                        <motion.div
                            key="form"
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
                            transition={{ duration: 0.5 }}
                            className="bg-gray-900/80 backdrop-blur-xl p-8 rounded-2xl shadow-2xl border border-gray-800"
                        >
                            <h1 className="text-3xl font-bold mb-6 text-center bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
                                Welcome to Fractal
                            </h1>
                            <p className="text-gray-400 mb-8 text-center text-sm">
                                Let's verify your identity and build your profile context.
                            </p>

                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-400 mb-1">Full Name</label>
                                    <input
                                        type="text"
                                        required
                                        className="w-full bg-gray-800/50 border border-gray-700/50 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 hover:border-blue-500/50 outline-none transition duration-200"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        placeholder="Enter your name"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-medium text-gray-400 mb-1">Age</label>
                                        <input
                                            type="number"
                                            required
                                            className="w-full bg-gray-800/50 border border-gray-700/50 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 hover:border-blue-500/50 outline-none transition duration-200"
                                            value={formData.age}
                                            onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                                            placeholder="25"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-400 mb-1">Profession</label>
                                        <input
                                            type="text"
                                            required
                                            className="w-full bg-gray-800/50 border border-gray-700/50 rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 hover:border-blue-500/50 outline-none transition duration-200"
                                            value={formData.profession}
                                            onChange={(e) => setFormData({ ...formData, profession: e.target.value })}
                                            placeholder="Developer"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-3 pt-4">
                                    <h3 className="text-xs font-semibold uppercase text-gray-500 tracking-wider flex items-center gap-2">
                                        Social Identities <span className="text-[10px] bg-gray-800 px-2 py-0.5 rounded text-gray-400 font-normal">Optional</span>
                                    </h3>

                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500"><Linkedin size={16} /></div>
                                        <input
                                            type="url"
                                            placeholder="LinkedIn URL"
                                            className="w-full bg-gray-800/50 border border-gray-700/50 rounded-lg pl-10 pr-4 py-2.5 focus:ring-2 focus:ring-blue-500 hover:border-blue-500/50 outline-none transition duration-200 text-sm"
                                            value={formData.linkedin}
                                            onChange={(e) => setFormData({ ...formData, linkedin: e.target.value })}
                                        />
                                    </div>

                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500"><Github size={16} /></div>
                                        <input
                                            type="url"
                                            placeholder="GitHub URL"
                                            className="w-full bg-gray-800/50 border border-gray-700/50 rounded-lg pl-10 pr-4 py-2.5 focus:ring-2 focus:ring-blue-500 hover:border-blue-500/50 outline-none transition duration-200 text-sm"
                                            value={formData.github}
                                            onChange={(e) => setFormData({ ...formData, github: e.target.value })}
                                        />
                                    </div>

                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-gray-500"><Twitter size={16} /></div>
                                        <input
                                            type="url"
                                            placeholder="X (Twitter) URL"
                                            className="w-full bg-gray-800/50 border border-gray-700/50 rounded-lg pl-10 pr-4 py-2.5 focus:ring-2 focus:ring-blue-500 hover:border-blue-500/50 outline-none transition duration-200 text-sm"
                                            value={formData.twitter}
                                            onChange={(e) => setFormData({ ...formData, twitter: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold py-3.5 rounded-lg shadow-lg hover:shadow-blue-500/25 transition-all mt-6 relative overflow-hidden group"
                                >
                                    <span className="relative z-10">Complete Profile</span>
                                    <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out" />
                                </button>
                            </form>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="loader"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0 }}
                            className="flex flex-col items-center justify-center p-8 w-full"
                        >
                            <div className="relative w-24 h-24 mb-12">
                                {/* Core pulsing orb */}
                                <motion.div
                                    className="absolute inset-0 bg-blue-500 rounded-full opacity-20"
                                    animate={{ scale: [1, 1.5, 1], opacity: [0.2, 0, 0.2] }}
                                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                                />
                                <motion.div
                                    className="absolute inset-0 bg-purple-500 rounded-full opacity-20"
                                    animate={{ scale: [1, 1.5, 1], opacity: [0.2, 0, 0.2] }}
                                    transition={{ duration: 2, repeat: Infinity, ease: "easeInOut", delay: 1 }}
                                />

                                {/* Spinning rings */}
                                <motion.div
                                    className="absolute inset-0 border-4 border-transparent border-t-blue-500 border-r-purple-500 rounded-full"
                                    animate={{ rotate: 360 }}
                                    transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                                />
                                <motion.div
                                    className="absolute inset-2 border-4 border-transparent border-t-purple-500 border-l-pink-500 rounded-full"
                                    animate={{ rotate: -360 }}
                                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                                />

                                {/* Center Icon */}
                                <div className="absolute inset-0 flex items-center justify-center text-white">
                                    <Loader2 className="animate-spin text-blue-300" size={32} />
                                </div>
                            </div>

                            <div className="h-16 flex flex-col items-center justify-center w-full">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={currentStep}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -10 }}
                                        transition={{ duration: 0.3 }}
                                        className="flex items-center gap-3 text-lg font-medium text-blue-200"
                                    >
                                        {/* Dynamic Icon */}
                                        {(() => {
                                            const StepIcon = LOADING_STEPS[currentStep].icon;
                                            return <StepIcon size={20} className="text-blue-400" />;
                                        })()}
                                        <span>{LOADING_STEPS[currentStep].text}</span>
                                    </motion.div>
                                </AnimatePresence>
                                <motion.div
                                    className="w-64 h-1 bg-gray-800 rounded-full mt-6 overflow-hidden relative"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: 0.5 }}
                                >
                                    <motion.div
                                        className="absolute inset-y-0 left-0 bg-gradient-to-r from-blue-500 to-purple-500"
                                        initial={{ width: "0%" }}
                                        animate={{ width: `${((currentStep + 1) / LOADING_STEPS.length) * 100}%` }}
                                        transition={{ duration: 0.5, ease: "easeInOut" }}
                                    />
                                </motion.div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
