import type { Metadata } from "next";
import { ModalButton } from "@/components/ui/modal-button";
import { PageHead } from "@/components/ui/page-head";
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
import { stateLooks, stateNames } from "@/modules/rooms/states";

export const metadata: Metadata = { title: "Номера" };

export default async function RoomsPage() {
  const { hotel, role } = await requireUser();
  const isAdmin = role === "admin";
  const [rooms, types] = await Promise.all([listRooms(hotel.id), listTypes(hotel.id)]);

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Номера"
        hint="Все номера по категориям: кто где живёт, что убрать, где ремонт."
      >
        {isAdmin && (
          <>
            {types.length > 0 && (
              <ModalButton label="Новый номер" icon="plus" look="main">
                <AddRoomForm types={types} />
              </ModalButton>
            )}
            <ModalButton
              label="Новая категория"
              icon="plus"
              hint="Например «Стандарт» или «Люкс»: общая цена и вместимость."
            >
              <AddTypeForm />
            </ModalButton>
          </>
        )}
      </PageHead>
      {types.length === 0 && (
        <p className="text-muted">Номеров пока нет. Их добавляет администратор.</p>
      )}
      {types.map((type) => (
        <section key={type.id} className="panel">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{type.name}</h2>
              <p className="text-muted">
                До {type.capacity === 1 ? "1 гостя" : `${type.capacity} гостей`},{" "}
                {formatMoney(type.price)} за ночь
              </p>
              {type.description && <p className="max-w-prose">{type.description}</p>}
            </div>
            {isAdmin && (
              <ModalButton
                label="Изменить цену"
                ariaLabel={`Изменить цену: ${type.name}`}
                title={`Цена: ${type.name}`}
                hint="Уже созданные брони останутся по старой цене."
              >
                <PriceForm type={type} />
              </ModalButton>
            )}
          </div>
          <ul className="mt-2 divide-y divide-border">
            {rooms
              .filter((room) => room.typeId === type.id)
              .map((room) => (
                <li
                  key={room.id}
                  id={`room-${room.id}`}
                  className="flex scroll-mt-4 flex-col gap-1 py-3 target:bg-tint"
                >
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <span className="flex h-11 min-w-12 items-center justify-center rounded-control bg-foreground px-2 font-bold text-white">
                      {room.name}
                    </span>
                    <p className="min-w-32 flex-1">
                      <span
                        className={`inline-block rounded-lg px-2.5 py-0.5 font-semibold first-letter:uppercase ${stateLooks[room.state]}`}
                      >
                        {stateNames[room.state]}
                      </span>
                      {!room.isClean && room.state !== "dirty" && ", убрать"}
                      {room.floor !== null && (
                        <span className="block text-sm text-muted">{room.floor} этаж</span>
                      )}
                    </p>
                    <CleanButton id={room.id} isClean={room.isClean} />
                    {isAdmin && (
                      <ModalButton
                        label="Изменить"
                        ariaLabel={`Изменить номер ${room.name}`}
                        title={`Номер ${room.name}`}
                      >
                        <h3 className="text-lg font-semibold">Закрыть на ремонт</h3>
                        <RepairForm roomId={room.id} />
                        <h3 className="border-t border-border pt-5 text-lg font-semibold">
                          Удалить из списка
                        </h3>
                        <RemoveRoomForm roomId={room.id} />
                      </ModalButton>
                    )}
                  </div>
                  <RepairList repairs={room.repairs} canEnd={isAdmin} />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
