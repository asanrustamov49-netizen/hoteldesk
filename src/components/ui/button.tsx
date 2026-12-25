import type { ComponentProps } from "react";

const looks = {
  main: "bg-cherry text-white hover:bg-cherry-deep",
  brass: "bg-brass text-foreground hover:bg-brass-deep",
  outline: "border border-border-strong bg-surface hover:bg-tint",
};

type ButtonProps = ComponentProps<"button"> & { look?: keyof typeof looks };

export const buttonClass = (look: keyof typeof looks = "main") =>
  `inline-flex min-h-12 items-center justify-center rounded-control px-5 font-semibold whitespace-nowrap disabled:opacity-60 ${looks[look]}`;

export function Button({ look = "main", className = "", ...props }: ButtonProps) {
  return (
    <button
      className={`${buttonClass(look)} ${className}`}
      {...props}
    />
  );
}
