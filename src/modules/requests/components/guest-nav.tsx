"use client";

import { useEffect, useState } from "react";

const links = [
  ["hotels", "Гостиницы"],
  ["rooms", "Номера и цены"],
  ["steps", "Как забронировать"],
];

/** Последний раздел, который уже поднялся до середины экрана. */
function findCurrent() {
  if (scrollY < 40) return "";
  if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) return "steps";
  const passed = links.filter(([id]) => {
    const top = document.getElementById(id)?.getBoundingClientRect().top;
    return top !== undefined && top < innerHeight * 0.45;
  });
  return passed.at(-1)?.[0] ?? "";
}

/** Метка скользит по меню вслед за прокруткой. */
export function GuestNav() {
  const [current, setCurrent] = useState("");

  useEffect(() => {
    const update = () => setCurrent(findCurrent());
    update();
    addEventListener("scroll", update, { passive: true });
    return () => removeEventListener("scroll", update);
  }, []);

  return (
    <nav
      aria-label="На этой странице"
      className="sliding hidden [--pill:var(--tint)] md:flex"
    >
      {links.map(([id, name]) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={id === current ? "location" : undefined}
          className="inline-flex min-h-11 items-center rounded-xl px-4 font-medium hover:text-cherry aria-[current]:bg-tint aria-[current]:text-cherry-deep"
        >
          {name}
        </a>
      ))}
    </nav>
  );
}
