"use client";
import { useEffect, useState } from "react";
import { extractZip, zipCity, zipState } from "../lib/zipSuggest";
import type { StatePair } from "../lib/stateSuggest";

type Pairs = { close: StatePair[]; far: StatePair[]; other?: StatePair[]; road: boolean };

type HistoryOffer = {
    vin: string;
    make: string | null;
    model: string | null;
    year: string | null;
    price: string;
    pickupPlace: string | null;
    deliveryPlace: string | null;
    createdAt: string;
    recipients: { companyName: string; phone: string }[];
};

type History = { route: HistoryOffer[]; pickup: HistoryOffer[] };
type Tab = "pairs" | "history";

const hint = "text-[11px] leading-snug text-gray-400 dark:text-gray-500";
const muted = "text-gray-500 dark:text-gray-400";

function pill(active: boolean) {
    return `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ${
        active
            ? "bg-teal-600 text-white"
            : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
    }`;
}

function ZipInput({ title, auto, manual, setManual }: { title: string; auto: string | null; manual: string; setManual: (v: string) => void }) {
    return (
        <div className="min-w-0 flex-1 rounded-lg bg-gray-50 px-2.5 py-1.5 dark:bg-gray-800/60">
            <div className="text-[10px] font-medium uppercase tracking-wide text-gray-400 dark:text-gray-500">{title}</div>
            {auto ? (
                <div className="truncate text-xs">
                    <span className="font-mono font-semibold">{auto}</span> <span className={muted}>{zipCity(auto)}</span>
                </div>
            ) : (
                <input
                    value={manual}
                    onChange={(e) => setManual(e.target.value.replace(/\D/g, "").slice(0, 5))}
                    placeholder="enter ZIP"
                    className="w-full bg-transparent font-mono text-xs outline-none placeholder:text-gray-400"
                />
            )}
        </div>
    );
}

function copyText(text: string) {
    const fallback = () => {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
    };
    try {
        if (navigator.clipboard && document.hasFocus()) navigator.clipboard.writeText(text).catch(fallback);
        else fallback();
    } catch {
        fallback();
    }
}

function ZipChip({ zip, done, onCopy }: { zip: string; done: boolean; onCopy: () => void }) {
    const [flash, setFlash] = useState(false);
    return (
        <button
            type="button"
            onClick={() => {
                onCopy();
                setFlash(true);
                setTimeout(() => setFlash(false), 900);
            }}
            title={zipCity(zip) ?? zip}
            className={`rounded-md border px-2.5 py-1.5 font-mono text-sm ${
                done
                    ? "border-teal-500 text-teal-600 dark:text-teal-400"
                    : "border-gray-200 text-gray-700 hover:border-teal-500 dark:border-gray-700 dark:text-gray-200"
            }`}
        >
            {flash ? "Copied" : zip}
        </button>
    );
}

function PairRow({ p, done, onCopy }: { p: StatePair; done: Set<string>; onCopy: (zip: string, mark: string) => void }) {
    const key = `${p.from}-${p.to}`;
    const fromDone = done.has(`${key}:from`);
    const toDone = done.has(`${key}:to`);
    return (
        <div className="rounded-lg px-2 py-2 hover:bg-gray-50 dark:hover:bg-gray-800/40">
            <div className="flex items-center gap-2">
                <span className="min-w-24 max-w-[11rem] shrink-0 truncate whitespace-nowrap text-sm font-semibold" title={`${p.from} → ${p.to}`}>
                    {p.from} → {p.to}
                </span>
                <ZipChip zip={p.fromZip} done={fromDone} onCopy={() => onCopy(p.fromZip, `${key}:from`)} />
                <ZipChip zip={p.toZip} done={toDone} onCopy={() => onCopy(p.toZip, `${key}:to`)} />
                <span className="ml-auto w-4 text-sm text-teal-600 dark:text-teal-400">{fromDone && toDone ? "✓" : ""}</span>
            </div>
            <div className={hint}>
                {p.note} · +{p.extra} mi
            </div>
        </div>
    );
}

function Section({ title, sub, list, done, onCopy }: { title: string; sub: string; list: StatePair[]; done: Set<string>; onCopy: (zip: string, mark: string) => void }) {
    if (!list.length) return null;
    return (
        <div>
            <div className="text-xs font-medium text-gray-700 dark:text-gray-300">{title}</div>
            <div className={`mb-1 ${hint}`}>{sub}</div>
            {list.map((p) => (
                <PairRow key={`${p.from}-${p.to}`} p={p} done={done} onCopy={onCopy} />
            ))}
        </div>
    );
}

function PairsView({ data, local, onCopy }: { data: Pairs | null; local: boolean; onCopy: (t: string) => void }) {
    const [done, setDone] = useState<Set<string>>(new Set());

    function copyMark(zip: string, mark: string) {
        onCopy(zip);
        setDone((s) => new Set(s).add(mark));
    }

    if (!data) return <p className={hint}>Checking roads…</p>;
    const { close, far, road } = data;
    const other = data.other ?? [];
    return (
        <div className="space-y-4">
            {!road && <p className="text-[11px] text-amber-600 dark:text-amber-400">Road check unavailable, showing straight-line estimate.</p>}
            <p className={hint}>
                {local
                    ? "Local order: ACP searches about 50 mi around each ZIP. These ZIPs move the circle to new areas."
                    : "ACP matches by state. Click both ZIPs to copy them into Check History; a check shows when done."}
            </p>
            {!close.length && !far.length && !other.length && (
                <p className="text-xs text-gray-500 dark:text-gray-400">No good options for this route</p>
            )}
            <Section title="Close" sub={local ? "Nearby areas, small detour by road. Best chance." : "Neighbor states, small detour by road. Best chance."} list={close} done={done} onCopy={copyMark} />
            <Section title="Far" sub={local ? "Areas further out. Bigger detour by road, last resort." : "Highway lanes and states further out. Bigger detour by road, last resort."} list={far} done={done} onCopy={copyMark} />
            {local && !close.length && !far.length && other.length > 0 && (
                <p className="text-xs text-gray-500 dark:text-gray-400">No good local options. Try neighbor states below.</p>
            )}
            <Section title="Neighbor states" sub="Not local anymore: ACP searches the whole state. Drivers who pass by on the way." list={other} done={done} onCopy={copyMark} />
        </div>
    );
}

function OfferCard({ o, copied, onCopy }: { o: HistoryOffer; copied: string | null; onCopy: (t: string) => void }) {
    const vehicle = [o.year, o.make, o.model].filter(Boolean).join(" ");
    return (
        <div className="rounded-lg border border-gray-200 px-2.5 py-2 text-xs dark:border-gray-800">
            <div className="flex justify-between gap-2">
                <span className="truncate font-medium">{vehicle || o.vin}</span>
                <span className="shrink-0 text-gray-400 dark:text-gray-500">{new Date(o.createdAt).toLocaleDateString()}</span>
            </div>
            <div className={`truncate ${muted}`}>{o.pickupPlace}</div>
            <div className={`truncate ${muted}`}>→ {o.deliveryPlace}</div>
            {o.price && <div className={muted}>${o.price}</div>}
            {o.recipients.length > 0 ? (
                <div className="mt-1.5 space-y-0.5 border-t border-gray-100 pt-1.5 dark:border-gray-800">
                    {o.recipients.map((r, i) => (
                        <button
                            key={i}
                            onClick={() => onCopy(r.phone)}
                            className="flex w-full justify-between gap-2 rounded px-1 text-left hover:bg-gray-100 dark:hover:bg-gray-800"
                        >
                            <span className="truncate">{r.companyName}</span>
                            <span className={`shrink-0 font-mono ${copied === r.phone ? "text-teal-600 dark:text-teal-400" : muted}`}>
                                {copied === r.phone ? "Copied ✓" : r.phone}
                            </span>
                        </button>
                    ))}
                </div>
            ) : (
                <div className={`mt-1 ${hint}`}>No carriers saved</div>
            )}
        </div>
    );
}

function HistoryView({ fromZip, history, copied, onCopy }: { fromZip: string | null; history: History | null; copied: string | null; onCopy: (t: string) => void }) {
    if (!fromZip) return <p className={hint}>Need From ZIP</p>;
    if (!history) return <p className={hint}>Checking…</p>;
    return (
        <div className="space-y-3">
            <p className={hint}>Only our past offers. Carriers are saved from now on.</p>
            {history.route.length === 0 && history.pickup.length === 0 && (
                <p className="text-xs text-gray-500 dark:text-gray-400">Nothing in your history</p>
            )}
            {history.route.length > 0 && (
                <div className="space-y-1.5">
                    <div className="text-[11px] font-medium text-teal-600 dark:text-teal-400">Same states</div>
                    {history.route.map((o, i) => <OfferCard key={`r${i}`} o={o} copied={copied} onCopy={onCopy} />)}
                </div>
            )}
            {history.pickup.length > 0 && (
                <div className="space-y-1.5">
                    <div className={`text-[11px] font-medium ${muted}`}>Same pickup state</div>
                    {history.pickup.map((o, i) => <OfferCard key={`p${i}`} o={o} copied={copied} onCopy={onCopy} />)}
                </div>
            )}
        </div>
    );
}

function useFetched<T>(key: string, url: string, fallback: T): T | null {
    const [result, setResult] = useState<{ key: string; data: T } | null>(null);
    useEffect(() => {
        if (!key) return;
        let alive = true;
        fetch(url)
            .then((r) => (r.ok ? r.json() : fallback))
            .catch(() => fallback)
            .then((data) => {
                if (alive) setResult({ key, data });
            });
        return () => {
            alive = false;
        };
    }, [key, url, fallback]);
    return result && result.key === key ? result.data : null;
}

const EMPTY_PAIRS: Pairs = { close: [], far: [], road: false };
const EMPTY_HISTORY: History = { route: [], pickup: [] };

export function ZipFinder({ pickup, delivery }: { pickup: string; delivery: string }) {
    const autoFrom = extractZip(pickup);
    const autoTo = extractZip(delivery);
    const [manualFrom, setManualFrom] = useState("");
    const [manualTo, setManualTo] = useState("");
    const [tab, setTab] = useState<Tab>("pairs");
    const [copied, setCopied] = useState<string | null>(null);
    const [localOverride, setLocalOverride] = useState<{ key: string; on: boolean } | null>(null);

    const fromZip = autoFrom ?? (manualFrom.length === 5 ? manualFrom : null);
    const toZip = autoTo ?? (manualTo.length === 5 ? manualTo : null);

    const routeKey = `${fromZip}-${toZip}`;
    const fromState = zipState(fromZip);
    const sameState = !!fromState && fromState === zipState(toZip);
    const local = localOverride && localOverride.key === routeKey ? localOverride.on : sameState;
    const pairKey = fromZip && toZip ? new URLSearchParams({ from: fromZip, to: toZip, ...(local ? { local: "1" } : {}) }).toString() : "";
    const pairs = useFetched(pairKey, `/api/lanes?${pairKey}`, EMPTY_PAIRS);
    const historyKey = fromZip ? new URLSearchParams({ from: fromZip, to: toZip ?? "" }).toString() : "";
    const history = useFetched(historyKey, `/api/offers/by-zip?${historyKey}`, EMPTY_HISTORY);

    const historyCount = history ? history.route.length + history.pickup.length : 0;

    function copy(text: string) {
        copyText(text);
        setCopied(text);
        setTimeout(() => setCopied((k) => (k === text ? null : k)), 1500);
    }

    return (
        <div className={`space-y-3 ${local ? "local-mode" : ""}`}>
            <button
                type="button"
                onClick={() => setLocalOverride({ key: routeKey, on: !local })}
                className={`flex w-full items-center gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition ${
                    local
                        ? "border-teal-500 bg-teal-50 dark:bg-teal-950/40"
                        : "border-gray-200 hover:border-gray-300 dark:border-gray-700 dark:hover:border-gray-600"
                }`}
            >
                <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 text-sm font-bold transition ${
                        local ? "border-teal-600 bg-teal-600 text-white" : "border-gray-300 dark:border-gray-600"
                    }`}
                >
                    {local ? "✓" : ""}
                </span>
                <span className="min-w-0">
                    <span className={`block text-sm font-semibold ${local ? "text-teal-700 dark:text-teal-300" : ""}`}>Local order</span>
                    <span className={hint}>{sameState ? "Same state detected" : "Pickup and delivery in one state"}</span>
                </span>
            </button>
            <div className="flex gap-2">
                <ZipInput title="From" auto={autoFrom} manual={manualFrom} setManual={setManualFrom} />
                <ZipInput title="To" auto={autoTo} manual={manualTo} setManual={setManualTo} />
            </div>

            <div className="flex gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-800/60">
                <button onClick={() => setTab("pairs")} className={`flex-1 ${pill(tab === "pairs")}`}>
                    Try in ACP{pairs && pairs.close.length + pairs.far.length ? <span className="ml-1 opacity-70">{pairs.close.length + pairs.far.length}</span> : null}
                </button>
                <button onClick={() => setTab("history")} className={`flex-1 ${pill(tab === "history")}`}>
                    History{historyCount ? <span className="ml-1 opacity-70">{historyCount}</span> : null}
                </button>
            </div>

            {tab === "pairs" &&
                (fromZip && toZip ? (
                    <PairsView key={pairKey} data={pairs} local={local} onCopy={copy} />
                ) : (
                    <p className={hint}>Need both From and To ZIP</p>
                ))}

            {tab === "history" && <HistoryView fromZip={fromZip} history={history} copied={copied} onCopy={copy} />}
        </div>
    );
}
