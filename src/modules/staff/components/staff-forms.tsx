import { ActionForm } from "@/components/shared/action-form";
import { TextField } from "@/components/ui/text-field";
import { roleNames } from "@/modules/auth/roles";
import { addStaff, newPassword, saveStaff } from "../actions";
import type { StaffMember } from "../server/staff";

type Hotels = { id: string; name: string }[];

function RoleFields({ hotels, roles = {} }: { hotels: Hotels; roles?: StaffMember["roles"] }) {
  return hotels.map((hotel) => (
    <label key={hotel.id} className="flex flex-col gap-1.5 font-medium">
      {hotel.name}
      <select
        name={`role:${hotel.id}`}
        defaultValue={roles[hotel.id] ?? ""}
        className="field font-normal"
      >
        <option value="">Не работает</option>
        {Object.entries(roleNames).map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
    </label>
  ));
}

export function AddStaffForm({ hotels }: { hotels: Hotels }) {
  return (
    <ActionForm action={addStaff} submit="Добавить сотрудника" look="outline">
      <TextField label="Имя" name="name" autoComplete="off" maxLength={80} />
      <TextField
        label="Телефон"
        name="phone"
        type="tel"
        autoComplete="off"
        placeholder="0555 123 456"
      />
      <RoleFields hotels={hotels} />
    </ActionForm>
  );
}

export function EditStaffForms({ member, hotels }: { member: StaffMember; hotels: Hotels }) {
  return (
    <div className="grid gap-6 py-3 sm:grid-cols-2">
      <ActionForm action={saveStaff} submit="Сохранить" look="outline">
        <input type="hidden" name="id" value={member.id} />
        <RoleFields hotels={hotels} roles={member.roles} />
        <label className="flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            name="isActive"
            value="yes"
            defaultChecked={member.isActive}
            className="size-5 accent-cherry"
          />
          Может входить
        </label>
      </ActionForm>
      <ActionForm action={newPassword} submit="Задать новый пароль" look="outline">
        <input type="hidden" name="id" value={member.id} />
        <p className="text-muted">Старый пароль перестанет работать, все входы закроются.</p>
      </ActionForm>
    </div>
  );
}
