/** Кто и в какой гостинице действует. Собирается только из сессии. */
export type Actor = {
  hotelId: string;
  userId: string;
  role: "admin" | "reception";
};

export const toActor = (user: {
  id: string;
  role: Actor["role"];
  hotel: { id: string };
}): Actor => ({
  hotelId: user.hotel.id,
  userId: user.id,
  role: user.role,
});
