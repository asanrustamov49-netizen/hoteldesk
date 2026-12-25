"use client";

import { useState } from "react";
import { formatPhone } from "@/lib/format/phone";
import { useSearch } from "@/components/shared/use-search";
import { PhoneField } from "@/components/ui/phone-field";
import { TextField } from "@/components/ui/text-field";
import { formatStays } from "@/lib/format/stay";
import { findGuests } from "../actions";

type Picked = { id: string; name: string; phone: string };

/** Новый гость или один из тех, кто уже приезжал. */
export function GuestPicker({ initial = null }: { initial?: Picked | null }) {
  const [picked, setPicked] = useState<Picked | null>(initial);
  const { found, run } = useSearch(findGuests);

  if (picked) {
    return (
      <div className="flex flex-wrap items-center gap-x-4 rounded-control bg-canvas px-4 py-2">
        <input type="hidden" name="guestId" value={picked.id} />
        <p>
          <span className="font-semibold">{picked.name}</span>
          <span className="block text-sm text-muted">{formatPhone(picked.phone)}</span>
        </p>
        <button
          type="button"
          onClick={() => {
            setPicked(null);
            run("");
          }}
          className="ml-auto min-h-11 underline"
        >
          Другой гость
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Имя гостя"
          name="name"
          autoComplete="off"
          maxLength={100}
          onChange={(event) => run(event.target.value)}
        />
        <PhoneField
          label="Телефон"
          name="phone"
          autoComplete="off"
          onChange={run}
        />
      </div>
      <div role="status">
        {found && found.length > 0 && (
          <div className="rounded-control bg-canvas p-2">
            <p className="px-2 text-sm text-muted">Уже есть в базе:</p>
            <ul>
              {found.map((guest) => (
                <li key={guest.id}>
                  <button
                    type="button"
                    onClick={() => setPicked(guest)}
                    className="flex min-h-11 w-full flex-wrap items-center gap-x-3 rounded-control px-2 text-left hover:bg-tint"
                  >
                    <span className="font-semibold">{guest.name}</span>
                    <span>{formatPhone(guest.phone)}</span>
                    {guest.stays > 0 && (
                      <span className="text-sm text-muted">
                        приезжал(а) {formatStays(guest.stays)}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
