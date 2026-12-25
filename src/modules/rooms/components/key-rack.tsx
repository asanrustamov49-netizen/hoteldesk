import Link from "next/link";
import type { Room, RoomState } from "../server/rooms";
import { stateNames } from "../states";

const looks: Record<RoomState, string> = {
  live: "bg-brass text-foreground",
  free: "bg-white text-foreground",
  dirty: "bg-white text-foreground ring-4 ring-inset ring-[#e9899f]",
  repair:
    "bg-[repeating-linear-gradient(45deg,#8d4a5e_0_5px,#7a3349_5px_10px)] text-white",
};

/** Ряд ключей, как на стойке: сразу видно состояние каждого номера. */
export function KeyRack({ rooms }: { rooms: Room[] }) {
  const live = rooms.filter((room) => room.state === "live").length;

  return (
    <section className="rounded-panel bg-cherry-deep p-5 text-white">
      <h2 className="text-lg font-semibold">
        Занято номеров: {live} из {rooms.length}
      </h2>
      <p className="text-on-cherry">Нажмите на ключ, чтобы открыть номер.</p>
      <ul className="mt-4 grid grid-cols-5 gap-x-1 gap-y-3 sm:grid-cols-[repeat(auto-fill,minmax(4.25rem,1fr))]">
        {rooms.map((room) => (
          <li key={room.id}>
            <Link
              href={`/rooms#room-${room.id}`}
              className="flex flex-col items-center gap-1.5 text-xs text-on-cherry sm:text-sm focus-visible:outline-white"
            >
              <span
                className={`relative flex aspect-3/4 w-11 sm:w-14 items-center justify-center rounded-[48%/40%] pt-3 text-lg font-bold before:absolute before:top-2 before:size-2 before:rounded-full before:bg-cherry-deep ${looks[room.state]}`}
              >
                <span className="max-w-full truncate px-1">{room.name}</span>
              </span>
              {stateNames[room.state]}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
