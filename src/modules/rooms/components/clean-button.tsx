import { Button } from "@/components/ui/button";
import { markClean } from "../actions";

export function CleanButton({ id, isClean }: { id: string; isClean: boolean }) {
  return (
    <form action={markClean}>
      <input type="hidden" name="roomId" value={id} />
      <input type="hidden" name="clean" value={isClean ? "no" : "yes"} />
      <Button look="outline">{isClean ? "Нужна уборка" : "Убрано"}</Button>
    </form>
  );
}
