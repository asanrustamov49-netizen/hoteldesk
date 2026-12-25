import type { Metadata } from "next";
import { ActionForm } from "@/components/shared/action-form";
import { PageHead } from "@/components/ui/page-head";
import { SelectField } from "@/components/ui/select-field";
import { PhoneField } from "@/components/ui/phone-field";
import { TextField } from "@/components/ui/text-field";
import { requireAdmin } from "@/modules/auth/server/current-user";
import { saveSettings } from "@/modules/settings/actions";
import { getHotel } from "@/modules/settings/server/hotel";

export const metadata: Metadata = { title: "Настройки" };

/** Каждые полчаса и сохранённое время, если оно другое. */
const timeOptions = (saved: string) =>
  [...new Set([...Array.from({ length: 48 }, (_, half) =>
    `${String(half >> 1).padStart(2, "0")}:${half % 2 ? "30" : "00"}`), saved])]
    .sort()
    .map((time) => [time, time] as const);

export default async function SettingsPage() {
  const { hotel } = await requireAdmin();
  const info = await getHotel(hotel.id);

  return (
    <div className="flex flex-col gap-6">
      <PageHead title="Настройки" hint="Эти данные печатаются в счёте гостя." />
      <div className="panel max-w-xl" key={hotel.id}>
        <ActionForm action={saveSettings} submit="Сохранить">
          <TextField label="Название" name="name" defaultValue={info.name} maxLength={80} />
          <TextField label="Город" name="city" defaultValue={info.city} maxLength={120} />
          <TextField label="Адрес" name="address" defaultValue={info.address} maxLength={120} />
          <PhoneField
            label="Телефон, необязательно"
            name="phone"
            defaultValue={info.phone ?? ""}
          />
          <div className="grid grid-cols-2 gap-4">
            <SelectField
              label="Заезд с"
              name="checkIn"
              defaultValue={info.checkIn}
              options={timeOptions(info.checkIn)}
            />
            <SelectField
              label="Выезд до"
              name="checkOut"
              defaultValue={info.checkOut}
              options={timeOptions(info.checkOut)}
            />
          </div>
        </ActionForm>
      </div>
    </div>
  );
}
