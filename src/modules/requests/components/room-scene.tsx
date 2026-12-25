const walls = ["#fbe6d8", "#d8f1f0", "#e6e0f6", "#ffedc2"];
const blankets = {
  archa: ["#96193f", "#c9572f", "#5b4a86", "#640e29"],
  tolkun: ["#0b6470", "#1f7a5c", "#2f5f9e", "#07404a"],
};

const views = {
  yard: (
    <>
      <path d="M0 0h120v80H0z" fill="#ffd590" />
      <path d="M0 34h120v46H0z" fill="#d9a07a" />
      <path d="M0 30h120v6H0z" fill="#96193f" />
      <path d="M28 74c-14 0-20-8-17-20 3-14 11-22 17-38 6 16 14 24 17 38 3 12-3 20-17 20Zm62 2c-11 0-16-7-14-16 2-11 9-18 14-30 5 12 12 19 14 30 2 9-3 16-14 16Z" fill="#1d3a34" />
      <path d="M0 72h120v8H0z" fill="#5d7a4c" />
    </>
  ),
  tolkun: (
    <>
      <path d="M0 0h120v80H0z" fill="#ffd590" />
      <circle cx="82" cy="36" r="11" fill="#fff3d1" />
      <path d="m0 46 26-16 20 10 28-18 46 24v34H0Z" fill="#a23f58" />
      <path d="M0 46h120v34H0z" fill="#0f7f88" />
      <path d="M70 52h24M64 60h36M74 68h18" stroke="#ffd77a" strokeWidth="3" />
    </>
  ),
  archa: (
    <>
      <path d="M0 0h120v80H0z" fill="#ffd590" />
      <path d="m0 52 28-26 18 14 26-32 48 44v28H0Z" fill="#b04a5f" />
      <path d="M0 60h22V44h18v16h16V36h22v24h14V48h20v12h8v20H0Z" fill="#640e29" />
      <path d="M8 66h5m14-14h5m32-6h5m0 12h5m24-2h5" stroke="#ffd77a" strokeWidth="5" />
    </>
  ),
};

/** Подушек столько, сколько мест; чем дороже категория, тем шире окно и больше мебели. */
export function RoomScene({
  slug,
  capacity,
  level,
  className,
}: {
  slug: string;
  capacity: number;
  level: number;
  className?: string;
}) {
  const kind = level % walls.length;
  // Самая простая категория смотрит во двор.
  const view = level === 0 ? views.yard : slug === "tolkun" ? views.tolkun : views.archa;
  const wide = 96 + Math.min(level, 3) * 24;
  // Двое на большой кровати, остальные на отдельных.
  const beds = capacity === 1 ? [1] : [2, ...Array<number>(Math.min(capacity - 2, 2)).fill(1)];
  const widths = beds.map((places) => (places === 2 ? 112 : 58));
  const lefts = widths.map((_, index) =>
    28 + widths.slice(0, index).reduce((sum, width) => sum + width + 12, 0),
  );

  return (
    <svg
      viewBox="0 0 320 220"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={className}
    >
      <path d="M0 0h320v176H0z" fill={walls[kind]} />
      <path d="M0 176h320v44H0z" fill="#b98a63" />
      <path d="M0 172h320v6H0z" fill="#fff" opacity=".7" />
      <g transform={`translate(${300 - wide} 22)`}>
        <svg width={wide} height="82" viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice">
          {view}
        </svg>
        <path
          d={`M0 0h${wide}v82H0ZM${wide / 2} 0v82`}
          fill="none"
          stroke="#fff"
          strokeWidth="6"
        />
        <path d={`M-8 86h${wide + 16}`} stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      </g>
      {level > 0 && beds.length < 3 && (
        <g>
          <path d="M252 138h52M258 138v52M298 138v52" stroke="#6d4326" strokeWidth="6" />
          <path d="M276 136v-18" stroke="#4a1a2b" strokeWidth="4" />
          <path d="m262 120 6-18h16l6 18Z" fill="#f5b83d" />
        </g>
      )}
      <path d="M52 34v28" stroke="#4a1a2b" strokeWidth="3" />
      <path d="m36 78 8-18h16l8 18Z" fill="#f5b83d" />
      {beds.map((places, index) => {
        const [x, width] = [lefts[index], widths[index]];
        return (
          <g key={x}>
            <rect x={x - 4} y="104" width={width + 8} height="80" rx="8" fill="#6d4326" />
            <rect x={x} y="126" width={width} height="66" rx="8" fill="#fff" />
            {Array.from({ length: places }, (_, place) => (
              <rect
                key={place}
                x={x + 7 + place * 51}
                y="118"
                width={places === 2 ? 47 : 44}
                height="22"
                rx="8"
                fill="#fff"
                stroke="#d9cdd2"
                strokeWidth="2"
              />
            ))}
            <path d={`M${x} 150h${width}v36a8 8 0 0 1-8 8H${x + 8}a8 8 0 0 1-8-8Z`} fill={blankets[slug === "tolkun" ? "tolkun" : "archa"][kind]} />
            <path d={`M${x} 150h${width}v9H${x}z`} fill="#fbe8ee" />
          </g>
        );
      })}
    </svg>
  );
}
