import type { Metadata } from "next";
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
    <>
      <h1 className="text-3xl font-bold">Сотрудники</h1>
      {isDemo && (
        <p className="text-muted">В демо сотрудников можно только смотреть.</p>
      )}
      <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
        <ul className="panel divide-y divide-border py-1">
          {staff.map((member) => (
            <li key={member.id} className="py-3">
              <p className="flex flex-wrap justify-between gap-x-4">
                <span className="font-semibold">{member.name}</span>
                <span className="text-muted">
                  {member.isActive ? roleNames[member.roles[hotel.id]] : "Отключён"}
                </span>
              </p>
              {member.phone && <p className="tabular-nums">{member.phone}</p>}
              {!isDemo && !member.isDemo && (
                <details>
                  <summary className="min-h-11 cursor-pointer content-center text-muted">
                    Изменить
                  </summary>
                  <EditStaffForms member={member} hotels={hotels} />
                </details>
              )}
            </li>
          ))}
        </ul>
        {!isDemo && (
          <section className="panel flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Новый сотрудник</h2>
            <AddStaffForm hotels={hotels} />
          </section>
        )}
      </div>
    </>
  );
}
