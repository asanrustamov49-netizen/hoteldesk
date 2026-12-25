const days = ["Пн 6", "Вт 7", "Ср 8", "Чт 9", "Пт 10", "Сб 11", "Вс 12"];
const rooms = [
  { name: "11", bars: [{ from: 1, nights: 3, text: "Асель", tone: "live" }, { from: 4, nights: 3, text: "Тимур", tone: "booked" }] },
  { name: "12", bars: [{ from: 2, nights: 2, text: "Данияр", tone: "live" }] },
  { name: "14", bars: [{ from: 1, nights: 1, text: "", tone: "live" }, { from: 5, nights: 3, text: "Мария", tone: "booked" }] },
  { name: "21", bars: [{ from: 3, nights: 4, text: "Семья Ли", tone: "booked" }] },
];
const tones: Record<string, string> = {
  live: "bg-brass text-foreground",
  booked: "bg-white/90 text-cherry-deep",
};

/** Нарисованный пример шахматки, а не настоящие брони. */
export function BoardPreview() {
  return (
    <div
      role="img"
      aria-label="Пример шахматки: номера по строкам, дни по столбцам, брони полосами"
      className="grid grid-cols-[2.5rem_repeat(7,minmax(0,1fr))] gap-y-1.5 text-sm"
    >
      {["", ...days].map((day) => (
        <span key={day} className="pb-1 text-center text-xs text-on-cherry">
          {day}
        </span>
      ))}
      {rooms.map((room, row) => [
        <span
          key={room.name}
          className="self-center font-semibold"
          style={{ gridRow: row + 2, gridColumn: 1 }}
        >
          {room.name}
        </span>,
        <span
          key={`${room.name}-line`}
          className="rounded-control bg-white/10"
          style={{ gridRow: row + 2, gridColumn: "2 / -1" }}
        />,
        ...room.bars.map((bar) => (
          <span
            key={`${room.name}-${bar.from}`}
            className={`mx-0.5 h-11 truncate rounded-control px-3 font-medium leading-11 ${tones[bar.tone]}`}
            style={{
              gridRow: row + 2,
              gridColumn: `${bar.from + 1} / span ${bar.nights}`,
            }}
          >
            {bar.text}
          </span>
        )),
      ])}
    </div>
  );
}
