import { ActionForm } from "@/components/shared/action-form";
import { Button } from "@/components/ui/button";
import { DateField } from "@/components/ui/date-field";
import { TextField } from "@/components/ui/text-field";
import { addDays, getToday } from "@/lib/dates";
import { formatDay } from "@/lib/format/stay";
import type { Room } from "@/modules/rooms/server/rooms";
import { closeRoom, openRoom } from "../actions";

export function RepairForm({ roomId }: { roomId: string }) {
  const today = getToday();

  return (
    <ActionForm action={closeRoom} submit="Закрыть на ремонт">
      <input type="hidden" name="roomId" value={roomId} />
      <div className="grid grid-cols-2 gap-4">
        <DateField label="Закрыть с" name="from" min={today} defaultValue={today} />
        <DateField
          label="Открыть с"
          name="to"
          min={today}
          defaultValue={addDays(today, 1)}
        />
      </div>
      <TextField label="Причина" name="reason" maxLength={200} />
    </ActionForm>
  );
}

export function RepairList({
  repairs,
  canEnd,
}: {
  repairs: Room["repairs"];
  canEnd: boolean;
}) {
  return repairs.map((repair) => (
    <form
      key={repair.id}
      action={openRoom}
      className="flex flex-wrap items-center gap-x-4 gap-y-2"
    >
      <input type="hidden" name="periodId" value={repair.id} />
      <p className="text-sm text-muted">
        Ремонт до {formatDay(repair.to)}: {repair.reason}
      </p>
      {canEnd && <Button look="outline">Закончить ремонт</Button>}
    </form>
  ));
}
