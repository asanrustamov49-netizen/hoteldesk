import type { RoomState } from "./server/rooms";

export const stateNames: Record<RoomState, string> = {
  live: "живут",
  repair: "ремонт",
  dirty: "убрать",
  free: "свободен",
};

export const stateLooks: Record<RoomState, string> = {
  live: "bg-brass text-foreground",
  repair: "bg-[#d3cbcf] text-foreground",
  dirty: "bg-tint text-cherry-deep ring-1 ring-inset ring-cherry",
  free: "bg-[#d9f0e0] text-[#0d4a26]",
};
