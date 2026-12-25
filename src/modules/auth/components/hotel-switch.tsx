import { switchHotel } from "../actions";
import type { StaffUser } from "../server/sessions";

export function HotelSwitch({ user, className = "" }: { user: StaffUser; className?: string }) {
  return (
    <form
      action={switchHotel}
      aria-label="Гостиница"
      className={`sliding flex min-w-0 rounded-xl bg-canvas p-1 ${className}`}
    >
      {user.hotels.map((hotel) => (
        <button
          key={hotel.id}
          name="hotelId"
          value={hotel.id}
          aria-pressed={hotel.id === user.hotel.id}
          className="min-h-11 min-w-0 flex-1 truncate rounded-lg px-2 font-semibold text-muted hover:text-foreground aria-pressed:bg-cherry aria-pressed:text-white aria-pressed:shadow-sm"
        >
          {hotel.name}
        </button>
      ))}
    </form>
  );
}
