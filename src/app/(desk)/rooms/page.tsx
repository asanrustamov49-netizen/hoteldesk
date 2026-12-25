import type { Metadata } from "next";
import { formatMoney } from "@/lib/format/money";
import { requireUser } from "@/modules/auth/server/current-user";
import { RepairForm, RepairList } from "@/modules/bookings/components/repair-forms";
import { CleanButton } from "@/modules/rooms/components/clean-button";
import {
  AddRoomForm,
  AddTypeForm,
  PriceForm,
  RemoveRoomForm,
} from "@/modules/rooms/components/room-forms";
import { listRooms, listTypes } from "@/modules/rooms/server/rooms";
import { stateNames } from "@/modules/rooms/states";

export const metadata: Metadata = { title: "Номера" };

const summary = "min-h-11 cursor-pointer content-center text-muted";

export default async function RoomsPage() {
  const { hotel, role } = await requireUser();
  const isAdmin = role === "admin";
  const [rooms, types] = await Promise.all([listRooms(hotel.id), listTypes(hotel.id)]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">Номера</h1>
      {types.length === 0 && (
        <p className="text-muted">Номеров пока нет. Их добавляет администратор.</p>
      )}
      {types.map((type) => (
        <section key={type.id} className="panel">
          <h2 className="text-lg font-semibold">{type.name}</h2>
          <p className="text-muted">
            До {type.capacity === 1 ? "1 гостя" : `${type.capacity} гостей`},{" "}
            {formatMoney(type.price)} за ночь
          </p>
          {type.description && <p className="max-w-prose">{type.description}</p>}
          {isAdmin && (
            <details>
              <summary className={summary}>Изменить цену</summary>
              <div className="py-3">
                <PriceForm type={type} />
              </div>
            </details>
          )}
          <ul className="mt-2 divide-y divide-border">
            {rooms
              .filter((room) => room.typeId === type.id)
              .map((room) => (
                <li
                  key={room.id}
                  id={`room-${room.id}`}
                  className="flex scroll-mt-4 flex-col gap-1 py-3 target:bg-tint"
                >
                  <div className="flex items-center gap-4">
                    <span className="flex h-11 min-w-12 items-center justify-center rounded-control bg-canvas px-2 font-bold">
                      {room.name}
                    </span>
                    <p className="flex-1">
                      <span className="font-medium">{stateNames[room.state]}</span>
                      {!room.isClean && room.state !== "dirty" && ", убрать"}
                      {room.floor !== null && (
                        <span className="block text-sm text-muted">{room.floor} этаж</span>
                      )}
                    </p>
                    <CleanButton id={room.id} isClean={room.isClean} />
                  </div>
                  <RepairList repairs={room.repairs} canEnd={isAdmin} />
                  {isAdmin && (
                    <details>
                      <summary className={summary}>Ремонт и вывод из работы</summary>
                      <div className="grid gap-6 py-3 lg:grid-cols-2">
                        <RepairForm roomId={room.id} />
                        <RemoveRoomForm roomId={room.id} />
                      </div>
                    </details>
                  )}
                </li>
              ))}
          </ul>
        </section>
      ))}
      {isAdmin && (
        <div className="grid items-start gap-6 lg:grid-cols-2">
          {types.length > 0 && (
            <section className="panel flex flex-col gap-4">
              <h2 className="text-lg font-semibold">Новый номер</h2>
              <AddRoomForm types={types} />
            </section>
          )}
          <section className="panel flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Новая категория</h2>
            <AddTypeForm />
          </section>
        </div>
      )}
    </div>
  );
}
