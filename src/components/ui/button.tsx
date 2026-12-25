import type { ComponentProps } from "react";

const looks = {
  main: "bg-cherry text-white hover:bg-cherry-deep",
  brass: "bg-brass text-foreground hover:bg-brass-deep",
  outline: "border border-border-strong bg-surface hover:bg-tint",
};

type ButtonProps = ComponentProps<"button"> & { look?: keyof typeof looks };

export function Button({ look = "main", className = "", ...props }: ButtonProps) {
  return (
    <button
      className={`min-h-12 rounded-control px-5 font-semibold disabled:opacity-60 ${looks[look]} ${className}`}
      {...props}
    />
  );
}
