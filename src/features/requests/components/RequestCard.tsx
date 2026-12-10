"use client";
import { REQUEST_TAGS } from "../lib/parseRequests";
import type { RequestRecord, RequestStatus } from "../hooks/useRequests";

const ACP_URL = "https://www.easyhaul.com/eh-acp/order/vin-search";

const STATUS_LABEL: Record<RequestStatus, string> = {
    NEW: "New",
    CALLED_NO_ANSWER: "No answer",
    RESOLVED: "Resolved",
};

const STATUS_STYLE: Record<RequestStatus, string> = {
    NEW: "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300",
    CALLED_NO_ANSWER: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400",
    RESOLVED: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400",
};

export function RequestCard({
    req,
    onStatus,
    onToggleTag,
    onDelete,
}: {
    req: RequestRecord;
    onStatus: (id: string, status: RequestStatus) => void;
    onToggleTag: (id: string, tag: string) => void;
    onDelete: (id: string) => void;
}) {
    const resolved = req.status === "RESOLVED";

    return (
        <div
            className={`flex flex-col rounded-xl border bg-white p-4 shadow-sm dark:bg-gray-900 ${
                req.status === "CALLED_NO_ANSWER"
                    ? "border-amber-300 dark:border-amber-800"
                    : "border-gray-200 dark:border-gray-800"
            } ${resolved ? "opacity-60" : ""}`}
        >
            <div className="mb-3 flex flex-wrap items-center gap-2">
                {req.vin ? (
                    <a
                        href={`${ACP_URL}/${req.vin}?type=vin`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-teal-50 px-2.5 py-1.5 font-mono text-sm font-semibold text-teal-700 hover:bg-teal-100 dark:bg-teal-950 dark:text-teal-300 dark:hover:bg-teal-900"
                    >
                        {req.vin} ↗
                    </a>
                ) : (
                    <span className="text-sm text-gray-400">no VIN</span>
                )}
                <span className="rounded-md bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                    {req.source === "INTERNATIONAL" ? "Intl" : "CS"}
                </span>
                <span className={`ml-auto rounded-md px-2 py-1 text-xs font-semibold ${STATUS_STYLE[req.status]}`}>
                    {STATUS_LABEL[req.status]}
                </span>
            </div>

            <p className={`mb-3 flex-1 whitespace-pre-wrap text-sm ${resolved ? "text-gray-500 line-through" : ""}`}>{req.text}</p>

            <div className="mb-3 flex flex-wrap gap-1.5">
                {REQUEST_TAGS.map((tag) => {
                    const on = req.tags.includes(tag);
                    return (
                        <button
                            key={tag}
                            onClick={() => onToggleTag(req.id, tag)}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                                on
                                    ? "bg-teal-600 text-white"
                                    : "border border-gray-200 text-gray-500 hover:border-gray-400 dark:border-gray-700 dark:text-gray-400"
                            }`}
                        >
                            {tag}
                        </button>
                    );
                })}
            </div>

            <div className="flex items-center gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                {!resolved && req.status !== "CALLED_NO_ANSWER" && (
                    <button
                        onClick={() => onStatus(req.id, "CALLED_NO_ANSWER")}
                        className="rounded-lg border border-amber-400 px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50 dark:border-amber-700 dark:text-amber-400 dark:hover:bg-amber-950"
                    >
                        No answer
                    </button>
                )}
                {!resolved ? (
                    <button
                        onClick={() => onStatus(req.id, "RESOLVED")}
                        className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                    >
                        Resolve
                    </button>
                ) : (
                    <button
                        onClick={() => onStatus(req.id, "NEW")}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                    >
                        Reopen
                    </button>
                )}
                <button
                    onClick={() => onDelete(req.id)}
                    aria-label="Delete"
                    className="ml-auto rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950"
                >
                    Delete
                </button>
            </div>
        </div>
    );
}
