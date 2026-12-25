/** Брелок от номера: овал с отверстием, внутри буква H. */
export function Logo({
  light = false,
  compact = false,
}: {
  light?: boolean;
  /** На телефоне остаётся только знак. */
  compact?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2 text-xl font-bold tracking-tight">
      <svg viewBox="0 0 24 36" className="h-9 w-6" aria-hidden="true">
        <path
          fillRule="evenodd"
          d="M12 0c5 0 7 4 8.500 9C22.500 13 24 17 24 23.500 24 31 19 36 12 36S0 31 0 23.500C0 17 1.500 13 3.500 9 5 4 7 0 12 0Zm0 4a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5Z"
          className={light ? "fill-brass" : "fill-cherry"}
        />
        <path
          d="M8 16v13M16 16v13M8 22.500h8"
          fill="none"
          strokeWidth="3"
          className={light ? "stroke-cherry-deep" : "stroke-brass"}
        />
      </svg>
      <span className={compact ? "max-lg:hidden" : ""}>HotelDesk</span>
    </span>
  );
}
