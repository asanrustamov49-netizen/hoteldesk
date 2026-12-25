import type { ComponentProps } from "react";

const looks = {
  main: "bg-cherry text-white shadow-sm hover:bg-cherry-deep",
  brass: "bg-brass text-foreground shadow-sm hover:bg-brass-deep",
  outline: "border border-border-strong bg-surface hover:border-cherry hover:bg-tint",
  quiet: "bg-tint text-cherry-deep hover:bg-cherry hover:text-white",
};

export type ButtonLook = keyof typeof looks;

type ButtonProps = ComponentProps<"button"> & { look?: ButtonLook };

export const buttonClass = (look: ButtonLook = "main") =>
  `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-semibold whitespace-nowrap disabled:opacity-60 ${looks[look]}`;

export function Button({ look = "main", className = "", ...props }: ButtonProps) {
  return <button className={`${buttonClass(look)} ${className}`} {...props} />;
}
