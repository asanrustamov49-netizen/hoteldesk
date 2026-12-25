/** Кто и в какой гостинице действует. Собирается только из сессии. */
export type Actor = { hotelId: string; userId: string };

export const toActor = (user: {
  id: string;
  hotel: { id: string };
}): Actor => ({ hotelId: user.hotel.id, userId: user.id });
