import type { Metadata } from "next";
import { ActionForm } from "@/components/shared/action-form";
import { TextField } from "@/components/ui/text-field";
import { formatMoney } from "@/lib/format/money";
import { requireUser } from "@/modules/auth/server/current-user";
import { newService, saveService } from "@/modules/billing/actions";
import { listServices } from "@/modules/billing/server/catalog";

export const metadata: Metadata = { title: "Услуги" };

export default async function ServicesPage() {
  const { hotel, role } = await requireUser();
  const isAdmin = role === "admin";
  const services = await listServices(hotel.id);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold">Услуги</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        {services.length > 0 ? (
          <ul className="panel divide-y divide-border py-1">
            {services.map((service) => (
              <li key={service.id} className="py-3">
                <p className="flex justify-between gap-4">
                  <span className="font-semibold">
                    {service.name}
                    {!service.isActive && (
                      <span className="font-normal text-muted">, сейчас недоступна</span>
                    )}
                  </span>
                  <span className="whitespace-nowrap tabular-nums">
                    {formatMoney(service.price)}
                  </span>
                </p>
                {isAdmin && (
                  <details>
                    <summary className="min-h-11 cursor-pointer content-center text-muted">
                      Изменить
                    </summary>
                    <ActionForm action={saveService} submit="Сохранить" look="outline">
                      <input type="hidden" name="id" value={service.id} />
                      <TextField
                        label="Цена, сом"
                        name="price"
                        inputMode="decimal"
                        defaultValue={Number(service.price)}
                      />
                      <label className="flex min-h-11 items-center gap-3">
                        <input
                          type="checkbox"
                          name="isActive"
                          value="yes"
                          defaultChecked={service.isActive}
                          className="size-5 accent-cherry"
                        />
                        Доступна гостям
                      </label>
                    </ActionForm>
                  </details>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">Услуг пока нет. Их добавляет администратор.</p>
        )}
        {isAdmin && (
          <section className="panel flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Новая услуга</h2>
            <ActionForm action={newService} submit="Добавить услугу" look="outline">
              <TextField label="Название" name="name" maxLength={60} />
              <TextField label="Цена, сом" name="price" inputMode="decimal" />
            </ActionForm>
          </section>
        )}
      </div>
    </div>
  );
}
