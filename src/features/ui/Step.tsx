import type { ReactNode } from "react";

export function Step({ n, title, children, right }: { n: number; title: string; children: ReactNode; right?: ReactNode }) {
    return (
        <div className="min-w-0 space-y-4">
            <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-600 text-sm font-semibold text-white">{n}</span>
                    <h2 className="text-base font-semibold">{title}</h2>
                </div>
                {right}
            </div>
            {children}
        </div>
    );
}
