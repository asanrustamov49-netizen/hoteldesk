import { AdminTabs } from "@/modules/auth/components/admin-tabs";

/** Права проверяет каждая страница сама: общий макет их не гарантирует. */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="flex flex-col gap-6">
      <AdminTabs />
      {children}
    </div>
  );
}
