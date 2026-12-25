import type { Metadata } from "next";
import { ActionForm } from "@/components/shared/action-form";
import { ModalButton } from "@/components/ui/modal-button";
import { PageHead } from "@/components/ui/page-head";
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
      <PageHead
        title="Услуги"
        hint="Завтрак, прачечная, трансфер. В счёт гостя услуга добавляется на странице брони."
      >
        {isAdmin && (
          <ModalButton label="Новая услуга" icon="plus" look="main">
            <ActionForm action={newService} submit="Добавить услугу">
              <TextField label="Название" name="name" maxLength={60} />
              <TextField label="Цена, сом" name="price" inputMode="decimal" />
            </ActionForm>
          </ModalButton>
        )}
      </PageHead>
        {services.length > 0 ? (
          <ul className="panel divide-y divide-border py-1">
            {services.map((service) => (
              <li key={service.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
                <p className="flex flex-1 justify-between gap-4">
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
                  <ModalButton
                    label="Изменить"
                    ariaLabel={`Изменить: ${service.name}`}
                    title={service.name}
                    hint="Старые счета не изменятся."
                  >
                    <ActionForm action={saveService} submit="Сохранить">
                      <input type="hidden" name="id" value={service.id} />
                      <TextField
                        label="Цена, сом"
                        name="price"
                        inputMode="decimal"
                        defaultValue={Number(service.price)}
                      />
                      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-medium">
                        Доступна гостям
                        <input
                          type="checkbox"
                          name="isActive"
                          value="yes"
                          defaultChecked={service.isActive}
                        />
                      </label>
                    </ActionForm>
                  </ModalButton>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted">Услуг пока нет. Их добавляет администратор.</p>
        )}
    </div>
  );
}
