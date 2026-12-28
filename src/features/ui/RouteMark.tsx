export function RouteMark({
    className = "",
    animate = false,
}: {
    className?: string;
    animate?: boolean;
}) {
    return (
        <svg
            viewBox="0 0 240 48"
            fill="none"
            aria-hidden="true"
            className={className}
        >
            <circle cx="24" cy="24" r="13" className="stroke-teal-500/30" strokeWidth="2" />
            <circle cx="24" cy="24" r="6" className="fill-teal-500" />
            <path
                d="M43 24 H197"
                className={`stroke-teal-500/50 ${animate ? "route-dash" : ""}`}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="2 12"
            />
            <rect
                x="205"
                y="15"
                width="18"
                height="18"
                rx="4"
                className="fill-none stroke-teal-500"
                strokeWidth="2.5"
            />
        </svg>
    );
}
