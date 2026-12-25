import { ActionForm } from "@/components/shared/action-form";
import { SelectField } from "@/components/ui/select-field";
import { PhoneField } from "@/components/ui/phone-field";
import { TextField } from "@/components/ui/text-field";
import { roleNames } from "@/modules/auth/roles";
import { addStaff, newPassword, saveStaff } from "../actions";
import type { StaffMember } from "../server/staff";

type Hotels = { id: string; name: string }[];

function RoleFields({ hotels, roles = {} }: { hotels: Hotels; roles?: StaffMember["roles"] }) {
  return hotels.map((hotel) => (
    <SelectField
      key={hotel.id}
      label={hotel.name}
      name={`role:${hotel.id}`}
      defaultValue={roles[hotel.id] ?? ""}
      options={[["", "Не работает"], ...Object.entries(roleNames)]}
    />
  ));
}

export function AddStaffForm({ hotels }: { hotels: Hotels }) {
  return (
    <ActionForm action={addStaff} submit="Добавить сотрудника">
      <TextField label="Имя" name="name" autoComplete="off" maxLength={80} />
      <PhoneField
        label="Телефон"
        name="phone"
        autoComplete="off"
      />
      <RoleFields hotels={hotels} />
    </ActionForm>
  );
}

export function EditStaffForms({ member, hotels }: { member: StaffMember; hotels: Hotels }) {
  return (
    <div className="flex flex-col gap-6 divide-y divide-border *:not-last:pb-6">
      <ActionForm action={saveStaff} submit="Сохранить">
        <input type="hidden" name="id" value={member.id} />
        <RoleFields hotels={hotels} roles={member.roles} />
        <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 font-medium">
          Может входить
          <input
            type="checkbox"
            name="isActive"
            value="yes"
            defaultChecked={member.isActive}
          />
        </label>
      </ActionForm>
      <ActionForm action={newPassword} submit="Задать новый пароль" look="outline">
        <input type="hidden" name="id" value={member.id} />
        <p className="text-muted">Старый пароль перестанет работать, все входы закроются.</p>
      </ActionForm>
    </div>
  );
}
