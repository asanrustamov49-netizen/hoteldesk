/** Две башни и мост между ними — буква H. Внизу дверь, над ней солнце. */
export function Logo({
  light = false,
  compact = false,
}: {
  /** На тёмном фоне. */
  light?: boolean;
  /** На телефоне остаётся только знак. */
  compact?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2.5 text-xl font-extrabold tracking-tight">
      <svg viewBox="0 0 40 40" className="size-10 shrink-0" aria-hidden="true">
        <rect width="40" height="40" rx="11" fill={light ? "#f5b83d" : "#96193f"} />
        <path
          d="M9 9h7v8h8V9h7v22h-7v-4a4 4 0 0 0-8 0v4H9Z"
          fill={light ? "#640e29" : "#fff"}
        />
        <circle cx="20" cy="11.500" r="2.700" fill={light ? "#fff" : "#f5b83d"} />
      </svg>
      <span className={compact ? "max-lg:sr-only" : ""}>
        Hotel<span className={light ? "text-brass" : "text-[#96193f]"}>Desk</span>
      </span>
    </span>
  );
}
