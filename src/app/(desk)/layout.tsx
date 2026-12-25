import type { Metadata } from "next";
import { Suspense } from "react";
import { DeskHeader } from "@/modules/auth/components/desk-header";

export const metadata: Metadata = { robots: { index: false } };

export default function DeskLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Suspense fallback={<div className="h-16 border-b border-border bg-surface" />}>
        <DeskHeader />
      </Suspense>
      <main className="page-width flex-1 pt-6 pb-24 md:pb-10">
        <Suspense fallback={<p className="text-muted">Загружаем…</p>}>
          {children}
        </Suspense>
      </main>
    </>
  );
}
