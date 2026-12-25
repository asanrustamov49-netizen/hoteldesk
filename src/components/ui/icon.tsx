const paths = {
  today: "M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z",
  board: "M4 5h16v14H4zM4 10h16M9 10v9M12 14.500h5",
  requests: "M4 13h4.500l1.500 3h4l1.500-3H20M4 13v6h16v-6L17 5H7z",
  bookings: "M7 4h10a1 1 0 0 1 1 1v15l-3-2-3 2-3-2-3 2V5a1 1 0 0 1 1-1zM9.500 9h5M9.500 13h5",
  guests: "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20c0-3.500 3-6 6.500-6s6.500 2.500 6.500 6M16 4.500a3.500 3.500 0 0 1 0 6M18 14.500c2 .8 3.500 2.800 3.500 5.500",
  rooms: "M3 19V6M3 16h18v3M21 16v-3a3 3 0 0 0-3-3h-7v6M7 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  services: "M4 17h16M6 17a6 6 0 0 1 12 0M12 11V8M10 8h4M3 20h18",
  reports: "M5 20v-7M12 20V5M19 20v-11",
  staff: "M5 4h14v16H5zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8.500 16.500c.5-1.500 1.800-2.500 3.500-2.500s3 1 3.500 2.500",
  journal: "M12 8v4.500l3 2M4 12a8 8 0 1 0 2.500-5.800M4 4v4h4",
  settings: "M4 8h9M17 8h3M15 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM4 16h3M11 16h9M9 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l4.500 4.500",
  exit: "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
  check: "m5 12.500 4.500 4.500L19 7.500",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  close: "M6 6l12 12M18 6 6 18",
  back: "m14.500 6-6 6 6 6",
  next: "m9.500 6 6 6-6 6",
  calendar: "M4 6h16v14H4zM4 10.500h16M8 3.500V8M16 3.500V8",
};

export type IconName = keyof typeof paths;

/** Украшение рядом с подписью: для читалки экрана его нет. */
export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "more" ? 3 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <path d={paths[name]} />
    </svg>
  );
}
