/** The chart line on an accent tile, followed by the name. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-display text-h4 font-semibold">
      <svg viewBox="0 0 32 32" aria-hidden className="size-8">
        <rect width="32" height="32" rx="8" className="fill-chart-scenario" />
        <path
          d="M6 21.5 11.5 16l4 3.5L23 10"
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-fg-on-primary"
        />
        <circle cx="24" cy="9.5" r="3" className="fill-fg-on-primary" />
      </svg>
      Overpoint
    </span>
  );
}
