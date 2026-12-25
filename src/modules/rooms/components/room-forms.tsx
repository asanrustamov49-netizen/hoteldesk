import { ActionForm } from "@/components/shared/action-form";
import { TextField } from "@/components/ui/text-field";
import { addRoom, addType, changePrice, removeRoom } from "../actions";
import type { RoomType } from "../server/rooms";

export function PriceForm({ type }: { type: RoomType }) {
  return (
    <ActionForm
      action={changePrice}
      submit="Сохранить цену"
      look="outline"
      className="flex flex-wrap items-end gap-3"
    >
      <input type="hidden" name="typeId" value={type.id} />
      <TextField
        label="Цена за ночь, сом"
        name="price"
        inputMode="decimal"
        defaultValue={Number(type.price)}
      />
    </ActionForm>
  );
}

export function RemoveRoomForm({ roomId }: { roomId: string }) {
  return (
    <ActionForm action={removeRoom} submit="Вывести из работы" look="outline">
      <input type="hidden" name="roomId" value={roomId} />
      <p className="max-w-prose text-muted">
        Номер исчезнет из списков, прошлые брони останутся.
      </p>
    </ActionForm>
  );
}

export function AddRoomForm({ types }: { types: RoomType[] }) {
  return (
    <ActionForm action={addRoom} submit="Добавить номер" look="outline">
      <TextField label="Обозначение" name="name" maxLength={20} />
      <label className="flex flex-col gap-1.5 font-medium">
        Категория
        <select name="typeId" className="field font-normal">
          {types.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </select>
      </label>
      <TextField label="Этаж, необязательно" name="floor" inputMode="numeric" />
    </ActionForm>
  );
}

export function AddTypeForm() {
  return (
    <ActionForm action={addType} submit="Добавить категорию" look="outline">
      <TextField label="Название" name="name" maxLength={60} />
      <TextField
        label="Сколько гостей помещается"
        name="capacity"
        type="number"
        min={1}
        max={20}
        defaultValue={2}
      />
      <TextField label="Цена за ночь, сом" name="price" inputMode="decimal" />
      <TextField label="Описание, необязательно" name="description" maxLength={300} />
    </ActionForm>
  );
}
