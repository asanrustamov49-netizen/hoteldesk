import type { RoomState } from "./server/rooms";

export const stateNames: Record<RoomState, string> = {
  live: "живут",
  repair: "ремонт",
  dirty: "убрать",
  free: "свободен",
};
