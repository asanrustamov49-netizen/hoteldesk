import type { Metadata } from "next";
import { formatPhone } from "@/lib/format/phone";
import { ModalButton } from "@/components/ui/modal-button";
import { PageHead } from "@/components/ui/page-head";
import { roleNames } from "@/modules/auth/roles";
import { requireAdmin } from "@/modules/auth/server/current-user";
import { AddStaffForm, EditStaffForms } from "@/modules/staff/components/staff-forms";
import { listStaff } from "@/modules/staff/server/staff";

export const metadata: Metadata = { title: "Сотрудники" };

export default async function StaffPage() {
  const user = await requireAdmin();
  const { hotel, isDemo } = user;
  const staff = await listStaff(hotel.id, { isDemo });
  const hotels = user.hotels.filter(({ role }) => role === "admin");

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Сотрудники"
        hint={
          isDemo
            ? "В демо сотрудников можно только смотреть."
            : "Кто может входить и в какой гостинице работает."
        }
      >
        {!isDemo && (
          <ModalButton
            label="Новый сотрудник"
            icon="plus"
            look="main"
            hint="Пароль придумает система и покажет один раз."
          >
            <AddStaffForm hotels={hotels} />
          </ModalButton>
        )}
      </PageHead>
        <ul className="panel divide-y divide-border py-1">
          {staff.map((member) => (
            <li key={member.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
              <p className="min-w-48 flex-1">
                <span className="font-semibold">{member.name}</span>
                <span className="block text-muted">
                  {member.isActive ? roleNames[member.roles[hotel.id]] : "Отключён"}
                </span>
              </p>
              {member.phone && <p className="tabular-nums">{formatPhone(member.phone)}</p>}
              {!isDemo && !member.isDemo && (
                <ModalButton
                  label="Изменить"
                  ariaLabel={`Изменить: ${member.name}`}
                  title={member.name}
                >
                  <EditStaffForms member={member} hotels={hotels} />
                </ModalButton>
              )}
            </li>
          ))}
        </ul>
    </div>
  );
}
