"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { demoLogin } from "../actions";

export function DemoButtons() {
  const [state, action, pending] = useActionState(demoLogin, {});

  return (
    <form action={action} className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button name="role" value="admin" look="brass" disabled={pending}>
          Я администратор
        </Button>
        <Button name="role" value="reception" look="outline" disabled={pending}>
          Я на ресепшене
        </Button>
      </div>
      <p role="alert" className="text-sm text-danger empty:hidden">
        {state.message}
      </p>
    </form>
  );
}
