import { ViewTransition, type ReactNode } from "react";

/**
 * Стоит в `template.tsx`: шаблон создаётся заново для каждой страницы, поэтому
 * старая гаснет, а новая поднимается на её место. Движение описано в globals.css.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      {children}
    </ViewTransition>
  );
}

/** Заготовка гаснет поверх готового содержимого, а не пропадает рывком. */
export function FadeOut({ children }: { children: ReactNode }) {
  return (
    <ViewTransition exit="page-exit" default="none">
      {children}
    </ViewTransition>
  );
}
