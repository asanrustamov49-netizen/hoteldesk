import type { IconName } from "@/components/ui/icon";
import type { Tone } from "@/components/ui/tile";

type Section = {
  href: string;
  name: string;
  icon: IconName;
  /** Другие слова, по которым раздел находит поиск. */
  words: string;
};

/** Один список разделов для сайдбара, меню телефона и страницы «Ещё». */
export const sections: { name: string; tone: Tone; adminOnly?: boolean; links: Section[] }[] = [
  {
    name: "Каждый день",
    tone: "cherry",
    links: [
      { href: "/today", name: "Сегодня", icon: "today", words: "главная дела заезды выезды" },
      { href: "/requests", name: "Заявки", icon: "requests", words: "сайт онлайн подтвердить" },
      { href: "/board", name: "Шахматка", icon: "board", words: "календарь занятость свободные" },
      { href: "/bookings", name: "Брони", icon: "bookings", words: "бронирования список оплата счёт" },
      { href: "/guests", name: "Гости", icon: "guests", words: "клиенты телефон история" },
    ],
  },
  {
    name: "Гостиница",
    tone: "lake",
    links: [
      { href: "/rooms", name: "Номера", icon: "rooms", words: "комнаты категории цены уборка ремонт" },
      { href: "/services", name: "Услуги", icon: "services", words: "завтрак трансфер прайс" },
    ],
  },
  {
    name: "Управление",
    tone: "sun",
    adminOnly: true,
    links: [
      { href: "/admin/reports", name: "Отчёты", icon: "reports", words: "деньги выручка оплата загрузка касса" },
      { href: "/admin/staff", name: "Сотрудники", icon: "staff", words: "работники пароль доступ" },
      { href: "/admin/journal", name: "Журнал", icon: "journal", words: "история действия кто изменил" },
      { href: "/admin/settings", name: "Настройки", icon: "settings", words: "адрес телефон гостиница время заезда" },
    ],
  },
];

/** Внизу телефона помещаются четыре раздела, остальные — на странице «Ещё». */
export const tabLinks = sections[0].links.slice(0, 4);

export const sectionsFor = (role: "admin" | "reception") =>
  sections.filter(({ adminOnly }) => !adminOnly || role === "admin");
