import type { ReactNode } from "react";

/** Что это за страница, зачем она и главное действие. */
export function PageHead({
  title,
  hint,
  children,
}: {
  title: ReactNode;
  hint?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div>
        <h1 className="text-3xl font-bold">{title}</h1>
        {hint && <p className="mt-1 max-w-prose text-muted">{hint}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3 print:hidden">{children}</div>}
    </div>
  );
}
