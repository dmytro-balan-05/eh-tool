"use client";
import { card } from "./styles";

type Props = {
    vehicle: string;
    vin: string;
    lot: string;
    pickup: string;
    destination: string;
    price: string;
    nonDrivable: boolean;
    setNonDrivable: (v: boolean) => void;
    sublot: string;
    setSublot: (v: string) => void;
    editing: boolean;
    onToggleEdit: () => void;
};

function Row({ label, value }: { label: string; value: string }) {
    return (
        <div className="grid grid-cols-[4rem_1fr] gap-2 text-sm">
            <span className="text-gray-500 dark:text-gray-400">{label}</span>
            <span className={value ? "" : "text-gray-400 dark:text-gray-600"}>{value || "—"}</span>
        </div>
    );
}

export function OrderSummary(p: Props) {
    const empty = !p.vehicle && !p.vin && !p.pickup;
    return (
        <section className={card}>
            <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                    <div className={`truncate text-lg font-semibold ${empty ? "text-gray-400 dark:text-gray-600" : ""}`}>
                        {p.vehicle || "No vehicle yet"}
                    </div>
                    <div className="font-mono text-xs text-gray-500 dark:text-gray-400">
                        {p.vin || "VIN"}
                        {p.lot ? ` · Lot ${p.lot}` : ""}
                    </div>
                </div>
                <button
                    type="button"
                    onClick={p.onToggleEdit}
                    className="shrink-0 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                >
                    {p.editing ? "Done" : "Edit details"}
                </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
                <button
                    type="button"
                    onClick={() => p.setNonDrivable(!p.nonDrivable)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        p.nonDrivable
                            ? "bg-red-600 text-white"
                            : "border border-gray-300 text-gray-500 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800"
                    }`}
                >
                    {p.nonDrivable ? "Non-Drivable" : "Drivable"}
                </button>
                <label
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                        p.sublot
                            ? "bg-amber-500 text-white"
                            : "border border-gray-300 text-gray-500 dark:border-gray-700 dark:text-gray-400"
                    }`}
                >
                    Sublot
                    <input
                        value={p.sublot}
                        onChange={(e) => p.setSublot(e.target.value)}
                        placeholder="none"
                        className="w-32 bg-transparent font-normal outline-none placeholder:text-gray-400"
                    />
                </label>
            </div>

            <div className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 dark:border-gray-800">
                <Row label="From" value={p.pickup} />
                <Row label="To" value={p.destination} />
                <Row label="Price" value={p.price ? `$${p.price}` : ""} />
            </div>
        </section>
    );
}
