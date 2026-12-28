"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { RouteMark } from "@/features/ui/RouteMark";

export function LoginForm() {
    const router = useRouter();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function submit(e: React.FormEvent) {
        e.preventDefault();
        setError("");
        setLoading(true);
        const res = await signIn("credentials", { email, password, redirect: false });
        setLoading(false);
        if (res?.error) setError("Invalid credentials");
        else router.push("/");
    }

    const input =
        "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100";

    return (
        <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
            <section className="relative hidden flex-col justify-between overflow-hidden border-gray-800 bg-gray-950 px-12 py-12 lg:flex lg:border-r dark:bg-gray-900">
                <div
                    className="pointer-events-none absolute inset-0 opacity-[0.07]"
                    style={{
                        backgroundImage:
                            "linear-gradient(rgba(255,255,255,.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.6) 1px, transparent 1px)",
                        backgroundSize: "64px 64px",
                    }}
                />

                <p className="relative text-sm font-semibold tracking-tight text-white">
                    EH <span className="text-teal-400">Tool</span>
                </p>

                <div className="relative">
                    <RouteMark className="h-auto w-full max-w-md" animate />
                    <div className="mt-1 flex max-w-md justify-between font-mono text-[11px] text-gray-500">
                        <span>Auction pickup</span>
                        <span>Warehouse</span>
                    </div>

                    <h1 className="mt-10 max-w-md text-4xl leading-[1.15] font-semibold tracking-tight text-white">
                        Every offer, request and report in one place.
                    </h1>
                    <p className="mt-4 max-w-sm text-sm leading-relaxed text-gray-400">
                        Paste from ACP, send carriers a message, and let the daily report write
                        most of itself.
                    </p>
                </div>

                <p className="relative font-mono text-[11px] text-gray-600">
                    Internal dispatch workspace
                </p>
            </section>

            <section className="flex items-center justify-center px-4 py-12">
                <div className="w-full max-w-sm">
                    <div className="mb-8 lg:hidden">
                        <p className="text-sm font-semibold tracking-tight">
                            EH <span className="text-teal-600 dark:text-teal-400">Tool</span>
                        </p>
                        <RouteMark className="mt-4 h-8 w-48" animate />
                    </div>

                    <h2 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-gray-100">
                        Sign in
                    </h2>
                    <p className="mt-1 mb-6 text-sm text-gray-500 dark:text-gray-400">
                        Use the account your admin created for you.
                    </p>

                    <form onSubmit={submit} className="space-y-4">
                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Email</label>
                            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} required />
                        </div>
                        <div>
                            <label className="mb-1 block text-xs font-medium text-gray-600 dark:text-gray-400">Password</label>
                            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} required />
                        </div>
                        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50"
                        >
                            {loading ? "…" : "Sign in"}
                        </button>
                    </form>

                    <div className="mt-6 border-t border-gray-200 pt-6 dark:border-gray-800">
                        <button
                            disabled
                            className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm text-gray-400 dark:border-gray-700 dark:text-gray-500"
                            title="Coming soon"
                        >
                            Sign in with Microsoft
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:bg-amber-900/40 dark:text-amber-400">
                                Pending
                            </span>
                        </button>
                    </div>
                </div>
            </section>
        </div>
    );
}
