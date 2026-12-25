const houses = (x: number, y: number, columns: number, rows: number, dark: number[]) =>
  Array.from({ length: columns * rows }, (_, index) => (
    <rect
      key={index}
      x={x + (index % columns) * 28}
      y={y + Math.floor(index / columns) * 32}
      width="15"
      height="19"
      rx="2.500"
      fill={dark.includes(index) ? "#5a1d3c" : "#ffd77a"}
    />
  ));

const juniper = (x: number, y: number, size: number, tone = "#174c40") => (
  <path
    key={x}
    transform={`translate(${x} ${y}) scale(${size})`}
    d="M0 0c-16 0-24-7-22-20 2-22 12-34 22-62 10 28 20 40 22 62C24-7 16 0 0 0Z"
    fill={tone}
  />
);

/** Обе гостиницы в одном пейзаже: горы Бишкека и Иссык-Куль на закате. */
export function HeroScene() {
  return (
    <svg
      viewBox="0 0 1440 620"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      className="absolute inset-0 size-full"
    >
      <linearGradient id="hero-sky" x2="0" y2="1">
        <stop stopColor="#2b1040" />
        <stop offset=".34" stopColor="#7d1648" />
        <stop offset=".56" stopColor="#e0533f" />
        <stop offset=".74" stopColor="#ffc65c" />
      </linearGradient>
      <linearGradient id="hero-lake" x2="0" y2="1">
        <stop stopColor="#23a3a5" />
        <stop offset="1" stopColor="#07505c" />
      </linearGradient>
      <path d="M0 0h1440v620H0z" fill="url(#hero-sky)" />
      <g fill="#fff" opacity=".8">
        {[[760, 60], [905, 110], [1040, 48], [1190, 92], [1330, 54], [640, 30], [1270, 150]].map(
          ([x, y]) => (
            <circle key={x} cx={x} cy={y} r="2.200" />
          ),
        )}
      </g>
      <circle cx="806" cy="394" r="58" fill="#fff0c2" />
      <path
        d="M0 420 120 352l96 50 150-84 128 96 92-46 96 74 70-26 90 34 210-196 118 92 118-76 152 128v110H0Z"
        fill="#8b2f5f"
      />
      <path
        d="m1052 254-64 60 40-12 22 24 30-26 34 18-10-20Zm236 16-46 30 28 2 16 16 20-16 26 6-14-14ZM366 318l-50 28 26 2 22 18 24-18 20 2Z"
        fill="#ffeef0"
      />
      <path
        d="M0 452c120-40 210-44 330-18s200-4 300 14 260-8 390-34 280-20 420 10v80H0Z"
        fill="#5b1f55"
      />
      <path d="M0 462h1440v158H0z" fill="url(#hero-lake)" />
      <path
        d="M756 470h100v7H756zm-26 20h152v7H730zm40 20h76v7h-76zm-54 21h180v7H716zm34 22h112v7H750z"
        fill="#ffe08f"
      />
      <path
        d="M40 512q30-12 60 0t60 0 60 0 60 0 60 0M300 556q30-12 60 0t60 0 60 0 60 0M960 500q24-10 48 0t48 0 48 0"
        fill="none"
        stroke="#9be0dc"
        strokeWidth="4"
        strokeLinecap="round"
        opacity=".7"
      />
      <path d="M596 516h92l-18 24h-56Zm42-100v92h-44Zm9 20v72h36Z" fill="#fff4ee" />
      <path d="M900 620c70-70 170-122 300-134s180-8 240-2v136Z" fill="#e3b77f" />
      <path d="M960 620c70-62 160-100 270-108s160-4 210 0v108Z" fill="#2f7a5c" />
      <path d="M1106 330h176v196h-176z" fill="#fff1e6" />
      <path d="M1096 316h196v16h-196z" fill="#96193f" />
      {houses(1130, 350, 5, 4, [3, 6, 14])}
      <path d="M1178 478h32v48h-32z" fill="#96193f" />
      <path d="M1166 470h56v8h-56z" fill="#f5b83d" />
      {juniper(1070, 534, 1.5)}
      {juniper(1036, 548, 1, "#1f6351")}
      {juniper(1318, 530, 1.8)}
      {juniper(1368, 540, 1.2, "#1f6351")}
      <path d="M0 620V520c70-8 150 2 210 30s90 50 110 70Z" fill="#e3b77f" />
      <path d="M36 452h132v92H36z" fill="#fff1e6" />
      <path d="m22 454 80-46 80 46Z" fill="#0b6470" />
      {houses(54, 468, 4, 2, [2])}
      {juniper(204, 562, 1)}
    </svg>
  );
}
