"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { PhoneField } from "@/components/ui/phone-field";
import { TextField } from "@/components/ui/text-field";
import { login } from "../actions";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, {});

  return (
    <form action={action} noValidate className="flex flex-col gap-4">
      <PhoneField
        label="Телефон"
        name="phone"
        autoComplete="username"
        defaultValue={state.phone}
        error={state.errors?.phone?.[0]}
      />
      <TextField
        label="Пароль"
        name="password"
        type="password"
        autoComplete="current-password"
        error={state.errors?.password?.[0]}
      />
      <p role="alert" className="text-sm text-danger empty:hidden">
        {state.message}
      </p>
      <Button type="submit" disabled={pending}>
        {pending ? "Входим…" : "Войти"}
      </Button>
    </form>
  );
}
