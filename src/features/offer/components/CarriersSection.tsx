"use client";
import { input, label, card } from "./styles";
import type { Carrier } from "../lib/parseCarriers";

type Props = {
    raw: string;
    setRaw: (v: string) => void;
    carriers: Carrier[];
    phones: string;
    onCopyPhones: () => void;
    copiedPhones: boolean;
    called: Set<string>;
    results: Record<string, string>;
    onCall: (phone: string) => void;
    onResult: (phone: string, text: string) => void;
    message: string;
    onActivity: () => void;
};

export const TEXTED = "N/A. Texted";

function e164(phone: string): string {
    return `%2B1${phone.replace(/\D/g, "")}`;
}

function rcCall(phone: string): string {
    return `rcapp://r/call?number=${e164(phone)}`;
}

function rcText(phones: string[], text: string): string {
    const numbers = phones.map((n) => `&number=${e164(n)}`).join("");
    return `rcapp://r/sms?type=new${numbers}&content=${encodeURIComponent(text)}`;
}

export function CarriersSection({ raw, setRaw, carriers, phones, onCopyPhones, copiedPhones, called, results, onCall, onResult, message, onActivity }: Props) {
    const toText = carriers.filter((c) => (results[c.phone] ?? "").startsWith(TEXTED));

    function textOne(phone: string) {
        onActivity();
        navigator.clipboard.writeText(message).catch(() => {});
        window.location.href = rcText([phone], message);
    }

    async function textAll() {
        onActivity();
        try {
            await navigator.clipboard.writeText(message);
            await new Promise((r) => setTimeout(r, 400));
            await navigator.clipboard.writeText(toText.map((c) => c.phone).join("\n"));
        } catch {}
        window.location.href = rcText([], message);
    }

    return (
        <section className={card}>
            <div className="mb-1 flex items-center justify-between">
                <label className={label + " mb-0"}>Carriers - paste from ACP</label>
                <div className="flex items-center gap-2">
                    {toText.length > 0 && (
                        <button
                            type="button"
                            onClick={textAll}
                            title="Opens a RingCentral text with the message. Clipboard: numbers, and the message before them in Win+V history"
                            className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                        >
                            Text all ({toText.length})
                        </button>
                    )}
                    {carriers.length > 0 && (
                        <span className="text-xs font-medium text-teal-600 dark:text-teal-400">
              Detected: {carriers.length}
            </span>
                    )}
                    {phones && (
                        <button
                            type="button"
                            onClick={onCopyPhones}
                            className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                        >
                            {copiedPhones ? "Copied ✓" : "Copy ph#s"}
                        </button>
                    )}
                </div>
            </div>
            <textarea
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                className={input + " h-32 resize-y font-mono"}
                placeholder="TVM Inc Regular   $500.00   (516) 324-8989"
            />
            {carriers.length > 0 && (
                <div className="mt-3 space-y-1">
                    {carriers.map((c) => {
                        const isCalled = called.has(c.phone);
                        return (
                            <div
                                key={c.phone}
                                className={`rounded-lg px-3 py-2.5 ${
                                    isCalled ? "bg-teal-50 ring-1 ring-teal-200 dark:bg-teal-950/40 dark:ring-teal-900" : "hover:bg-gray-50 dark:hover:bg-gray-800/40"
                                }`}
                            >
                                <div className="flex items-center gap-2 text-sm">
                                    <span className="min-w-0 flex-1 truncate">{c.companyName}</span>
                                    <span className="shrink-0 font-mono text-xs text-gray-500 dark:text-gray-400">{c.phone}</span>
                                    <a
                                        href={rcCall(c.phone)}
                                        onClick={() => {
                                            onCall(c.phone);
                                            onActivity();
                                        }}
                                        className="shrink-0 rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
                                    >
                                        Call
                                    </a>
                                    <button
                                        type="button"
                                        onClick={() => textOne(c.phone)}
                                        title="Copies the driver message and opens a RingCentral text"
                                        className="shrink-0 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                                    >
                                        Text
                                    </button>
                                </div>
                                {isCalled && (
                                    <div className="mt-1.5 flex gap-1.5">
                                        <input
                                            value={results[c.phone] ?? ""}
                                            onChange={(e) => onResult(c.phone, e.target.value)}
                                            placeholder="Call result"
                                            className={input + " py-2"}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => onResult(c.phone, (results[c.phone] ?? "").startsWith(TEXTED) ? "" : TEXTED)}
                                            className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ${
                                                (results[c.phone] ?? "").startsWith(TEXTED)
                                                    ? "bg-red-600 text-white"
                                                    : "border border-red-300 text-red-600 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                            }`}
                                        >
                                            {TEXTED}
                                        </button>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
