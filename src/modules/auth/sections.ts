import type { IconName } from "@/components/ui/icon";

type Section = { href: string; name: string; icon: IconName };

/** Один список разделов для сайдбара, меню телефона и страницы «Ещё». */
export const sections: { name: string; adminOnly?: boolean; links: Section[] }[] = [
  {
    name: "Каждый день",
    links: [
      { href: "/today", name: "Сегодня", icon: "today" },
      { href: "/requests", name: "Заявки", icon: "requests" },
      { href: "/board", name: "Шахматка", icon: "board" },
      { href: "/bookings", name: "Брони", icon: "bookings" },
      { href: "/guests", name: "Гости", icon: "guests" },
    ],
  },
  {
    name: "Гостиница",
    links: [
      { href: "/rooms", name: "Номера", icon: "rooms" },
      { href: "/services", name: "Услуги", icon: "services" },
    ],
  },
  {
    name: "Управление",
    adminOnly: true,
    links: [
      { href: "/admin/reports", name: "Отчёты", icon: "reports" },
      { href: "/admin/staff", name: "Сотрудники", icon: "staff" },
      { href: "/admin/journal", name: "Журнал", icon: "journal" },
      { href: "/admin/settings", name: "Настройки", icon: "settings" },
    ],
  },
];

/** Внизу телефона помещаются четыре раздела, остальные — на странице «Ещё». */
export const tabLinks = sections[0].links.slice(0, 4);

export const sectionsFor = (role: "admin" | "reception") =>
  sections.filter(({ adminOnly }) => !adminOnly || role === "admin");
