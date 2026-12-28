"use client";
import { useMemo, useState } from "react";
import { useRequests, type RequestSource, type RequestStatus } from "../hooks/useRequests";
import { parseRequestsBlock } from "../lib/parseRequests";
import { RequestCard } from "./RequestCard";
import { Step } from "@/features/ui/Step";
import { EmptyState } from "@/features/ui/EmptyState";

type Filter = "ACTIVE" | "ALL" | "NEW" | "FOLLOWUP" | "RESOLVED";

function PasteBox({
    label,
    source,
    onAdd,
}: {
    label: string;
    source: RequestSource;
    onAdd: (source: RequestSource, text: string) => Promise<void>;
}) {
    const [text, setText] = useState("");
    const [busy, setBusy] = useState(false);

    async function submit(value?: string) {
        const payload = (value ?? text).trim();
        if (!payload || busy) return;
        setBusy(true);
        await onAdd(source, payload);
        setText("");
        setBusy(false);
    }

    function onPaste(e: React.ClipboardEvent<HTMLTextAreaElement>) {
        const pasted = e.clipboardData.getData("text");
        if (!pasted.trim()) return;
        e.preventDefault();
        submit(pasted);
    }

    return (
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <div className="mb-2 text-sm font-semibold">{label}</div>
            <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                onPaste={onPaste}
                className="h-28 w-full resize-y rounded-lg border border-gray-300 bg-white px-3 py-2.5 font-mono text-xs text-gray-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100"
                placeholder="Click and Ctrl+V — cards are created automatically"
            />
            {text.trim() && (
                <button
                    onClick={() => submit()}
                    disabled={busy}
                    className="mt-2 w-full rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                    {busy ? "…" : "Add requests"}
                </button>
            )}
        </section>
    );
}

export function RequestsBoard() {
    const { requests, loading, create, update, remove } = useRequests();
    const [filter, setFilter] = useState<Filter>("ACTIVE");

    async function addFrom(source: RequestSource, text: string) {
        const parsed = parseRequestsBlock(text);
        if (parsed.length === 0) return;
        await create(parsed.map((p) => ({ vin: p.vin, text: p.text, source, tags: p.tags })));
    }

    function toggleTag(id: string, tag: string) {
        const req = requests.find((r) => r.id === id);
        if (!req) return;
        const tags = req.tags.includes(tag) ? req.tags.filter((t) => t !== tag) : [...req.tags, tag];
        update(id, { tags });
    }

    const counts = useMemo(
        () => ({
            ACTIVE: requests.filter((r) => r.status !== "RESOLVED").length,
            NEW: requests.filter((r) => r.status === "NEW").length,
            FOLLOWUP: requests.filter((r) => r.status === "CALLED_NO_ANSWER").length,
            RESOLVED: requests.filter((r) => r.status === "RESOLVED").length,
            ALL: requests.length,
        }),
        [requests],
    );

    const filtered = useMemo(() => {
        if (filter === "ACTIVE") return requests.filter((r) => r.status !== "RESOLVED");
        if (filter === "ALL") return requests;
        if (filter === "NEW") return requests.filter((r) => r.status === "NEW");
        if (filter === "FOLLOWUP") return requests.filter((r) => r.status === "CALLED_NO_ANSWER");
        return requests.filter((r) => r.status === "RESOLVED");
    }, [requests, filter]);

    const TABS: { key: Filter; label: string }[] = [
        { key: "ACTIVE", label: "Active" },
        { key: "NEW", label: "New" },
        { key: "FOLLOWUP", label: "Follow-up" },
        { key: "RESOLVED", label: "Archive" },
        { key: "ALL", label: "All" },
    ];

    return (
        <main className="mx-auto max-w-[96rem] px-4 py-5">
            <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
                <div className="lg:sticky lg:top-5">
                    <Step n={1} title="Add requests">
                        <PasteBox label="International Team" source="INTERNATIONAL" onAdd={addFrom} />
                        <PasteBox label="Customer Service" source="CUSTOMER_SERVICE" onAdd={addFrom} />
                    </Step>
                </div>

                <Step
                    n={2}
                    title="Work"
                    right={
                        <div className="flex flex-wrap gap-1 rounded-lg bg-gray-200/70 p-1 dark:bg-gray-800/70">
                            {TABS.map((t) => (
                                <button
                                    key={t.key}
                                    onClick={() => setFilter(t.key)}
                                    className={`rounded-md px-3 py-2 text-sm font-semibold ${
                                        filter === t.key
                                            ? "bg-teal-600 text-white"
                                            : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700"
                                    }`}
                                >
                                    {t.label}
                                    <span className="ml-1.5 opacity-70">{counts[t.key]}</span>
                                </button>
                            ))}
                        </div>
                    }
                >
                    {loading && <p className="text-sm text-gray-400">Loading…</p>}
                    {!loading && filtered.length === 0 && (
                        <div className="rounded-xl border-2 border-dashed border-gray-300 dark:border-gray-700">
                            <EmptyState
                                title="Nothing in this view"
                                hint="Paste requests from Teams into the International Team or Customer Service box above — cards are created as you paste."
                            />
                        </div>
                    )}
                    <div className="grid gap-3 xl:grid-cols-2">
                        {filtered.map((r) => (
                            <RequestCard
                                key={r.id}
                                req={r}
                                onStatus={(id, status: RequestStatus) => update(id, { status })}
                                onToggleTag={toggleTag}
                                onDelete={remove}
                            />
                        ))}
                    </div>
                </Step>
            </div>
        </main>
    );
}
