import { useId, type ReactNode } from "react";

const windows = (x: number, y: number, columns: number, rows: number, dark: number[]) =>
  Array.from({ length: columns * rows }, (_, index) => (
    <rect
      key={index}
      x={x + (index % columns) * 26}
      y={y + Math.floor(index / columns) * 30}
      width="14"
      height="18"
      rx="2"
      fill={dark.includes(index) ? "#4a1a2b" : "#ffd77a"}
    />
  ));

const juniper = (x: number, y: number, size: number) => (
  <path
    key={x}
    transform={`translate(${x} ${y}) scale(${size})`}
    d="M0 0c-16 0-24-7-22-20 2-22 12-34 22-62 10 28 20 40 22 62C24-7 16 0 0 0Z"
    fill="#1d3a34"
  />
);

/** «Арча»: город под горами, у входа растёт арча. */
const city = (
  <>
    <path d="M0 250 90 150l50 48 92-118 78 96 58-60 92 104 60-44 80 74v150H0Z" fill="#b04a5f" />
    <path d="m232 80-34 44 22 8 14-12 16 16 18-10Zm136 36-26 27 20 5 10-9 14 9 14-3Z" fill="#fbe8ee" />
    <path d="M0 300c80-40 150-30 230-46s170-30 250-10 90 26 120 24v132H0Z" fill="#7a1a3b" />
    <path d="M214 172h176v166H214z" fill="#f3e3dc" />
    <path d="M204 160h196v14H204z" fill="#640e29" />
    {windows(238, 192, 5, 3, [3, 6, 14])}
    <path d="M288 292h28v46h-28z" fill="#640e29" />
    <path d="M276 282h52v8h-52z" fill="#f5b83d" />
    <path d="M0 336h600v64H0z" fill="#3b0a1a" />
    {juniper(150, 344, 1.5)}
    {juniper(188, 348, 1)}
    {juniper(436, 346, 1.7)}
    {juniper(486, 350, 1.1)}
  </>
);

/** «Толкун»: берег Иссык-Куля, солнце садится в воду. */
const lake = (
  <>
    <circle cx="390" cy="196" r="46" fill="#ffe3a1" />
    <path d="M0 214 80 168l60 26 84-54 82 60 70-28 88 36 66-30 70 40v40H0Z" fill="#a23f58" />
    <path d="M0 222h600v178H0z" fill="#46385f" />
    <path d="M352 226h76v7h-76zm-16 20h108v6H336zm26 20h56v6h-56zm-30 20h96v6h-96z" fill="#ffd77a" />
    <path
      d="M0 262q30-12 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0M0 304q30-12 60 0t60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0 60 0"
      fill="none"
      stroke="#8d7ba6"
      strokeWidth="4"
      strokeLinecap="round"
    />
    <path d="M488 268h66l-12 16h-42Zm30-66v60h-28Zm6 14v46h24Z" fill="#fbe8ee" />
    <path d="M0 330c90-24 170-10 260 4s150 26 210 66H0Z" fill="#e0b98c" />
    <path d="M62 218h154v116H62z" fill="#f3e3dc" />
    <path d="m50 220 89-48 89 48Z" fill="#640e29" />
    {windows(84, 238, 5, 2, [1, 8])}
    <path d="M62 300h154v8H62z" fill="#96193f" />
    {juniper(34, 344, 1.2)}
    {juniper(246, 346, 0.9)}
  </>
);

const any: ReactNode = (
  <>
    <path d="M0 290c120-60 230-50 330-40s190-20 270 10v140H0Z" fill="#7a1a3b" />
    <path d="M214 172h176v176H214z" fill="#f3e3dc" />
    {windows(238, 192, 5, 4, [2, 9])}
    <path d="M0 346h600v54H0z" fill="#3b0a1a" />
  </>
);

/** Рисунок гостиницы вместо фотографии: гостиницы вымышлены. */
export function HotelScene({ slug, className }: { slug: string; className?: string }) {
  const sky = useId();
  return (
    <svg
      viewBox="0 0 600 400"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={className}
    >
      <linearGradient id={sky} x2="0" y2="1">
        <stop stopColor="#640e29" />
        <stop offset=".35" stopColor="#c04a5a" />
        <stop offset=".62" stopColor="#f5b83d" />
      </linearGradient>
      <path d="M0 0h600v400H0z" fill={`url(#${sky})`} />
      {slug === "archa" ? city : slug === "tolkun" ? lake : any}
    </svg>
  );
}
