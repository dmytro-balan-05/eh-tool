import { RouteMark } from "./RouteMark";

export function EmptyState({
    title,
    hint,
}: {
    title: string;
    hint?: string;
}) {
    return (
        <div className="flex flex-col items-center px-6 py-12 text-center">
            <RouteMark className="mb-4 h-8 w-40 opacity-60" />
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{title}</p>
            {hint && (
                <p className="mt-1 max-w-xs text-xs leading-relaxed text-gray-500 dark:text-gray-500">
                    {hint}
                </p>
            )}
        </div>
    );
}
