"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const HIDDEN = ["/login", "/change-password"];

export function AppFooter({ build }: { build: string }) {
    const pathname = usePathname();
    if (HIDDEN.includes(pathname)) return null;

    return (
        <footer className="mt-auto border-t border-gray-200 dark:border-gray-800">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-6 py-4 text-xs text-gray-500 dark:text-gray-500">
                <span className="font-medium text-gray-600 dark:text-gray-400">EH Tool</span>
                <span className="hidden sm:inline">Dispatch workspace</span>
                <Link
                    href="/how-to"
                    className="ml-auto text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                >
                    How to use
                </Link>
                <span className="font-mono text-gray-400 dark:text-gray-600" title="Deployed build">
                    {build}
                </span>
            </div>
        </footer>
    );
}
