import type { Metadata } from "next";
import { ActionForm } from "@/components/shared/action-form";
import { TextField } from "@/components/ui/text-field";
import { requireAdmin } from "@/modules/auth/server/current-user";
import { saveSettings } from "@/modules/settings/actions";
import { getHotel } from "@/modules/settings/server/hotel";

export const metadata: Metadata = { title: "Настройки" };

export default async function SettingsPage() {
  const { hotel } = await requireAdmin();
  const info = await getHotel(hotel.id);

  return (
    <>
      <h1 className="text-3xl font-bold">Настройки</h1>
      <div className="panel max-w-xl" key={hotel.id}>
        <ActionForm action={saveSettings} submit="Сохранить">
          <TextField label="Название" name="name" defaultValue={info.name} maxLength={80} />
          <TextField label="Город" name="city" defaultValue={info.city} maxLength={120} />
          <TextField label="Адрес" name="address" defaultValue={info.address} maxLength={120} />
          <TextField
            label="Телефон, необязательно"
            name="phone"
            type="tel"
            defaultValue={info.phone ?? ""}
          />
          <div className="grid grid-cols-2 gap-4">
            <TextField label="Заезд с" name="checkIn" type="time" defaultValue={info.checkIn} />
            <TextField label="Выезд до" name="checkOut" type="time" defaultValue={info.checkOut} />
          </div>
        </ActionForm>
      </div>
    </>
  );
}
