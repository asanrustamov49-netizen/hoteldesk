import { ActionForm } from "@/components/shared/action-form";
import { SelectField } from "@/components/ui/select-field";
import { Stepper } from "@/components/ui/stepper";
import { TextField } from "@/components/ui/text-field";
import { addRoom, addType, changePrice, removeRoom } from "../actions";
import type { RoomType } from "../server/rooms";

export function PriceForm({ type }: { type: RoomType }) {
  return (
    <ActionForm
      action={changePrice}
      submit="Сохранить цену"
     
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
    <ActionForm action={removeRoom} submit="Удалить номер" look="outline">
      <input type="hidden" name="roomId" value={roomId} />
      <p className="max-w-prose text-muted">
        Номер исчезнет из списков, прошлые брони останутся.
      </p>
    </ActionForm>
  );
}

export function AddRoomForm({ types }: { types: RoomType[] }) {
  return (
    <ActionForm action={addRoom} submit="Добавить номер">
      <TextField label="Номер на двери" name="name" maxLength={20} />
      <SelectField
        label="Категория"
        name="typeId"
        options={types.map(({ id, name }) => [id, name] as const)}
      />
      <TextField label="Этаж, необязательно" name="floor" inputMode="numeric" />
    </ActionForm>
  );
}

export function AddTypeForm() {
  return (
    <ActionForm action={addType} submit="Добавить категорию">
      <TextField label="Название" name="name" maxLength={60} />
      <Stepper
        label="Сколько гостей помещается"
        name="capacity"
        max={20}
        defaultValue={2}
      />
      <TextField label="Цена за ночь, сом" name="price" inputMode="decimal" />
      <TextField label="Описание, необязательно" name="description" maxLength={300} />
    </ActionForm>
  );
}
