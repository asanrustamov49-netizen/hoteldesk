import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button";
import { PageHead } from "@/components/ui/page-head";
import { getToday } from "@/lib/dates";
import { requireUser } from "@/modules/auth/server/current-user";
import { RequestList } from "@/modules/requests/components/request-list";
import { listRequests } from "@/modules/requests/server/requests";

export const metadata: Metadata = { title: "Заявки" };

export default async function RequestsPage() {
  const { hotel } = await requireUser();
  const requests = await listRequests(hotel.id);

  return (
    <div className="flex flex-col gap-6">
      <PageHead
        title="Заявки с сайта"
        hint="Позвоните гостю и подтвердите: бронь создастся сама, в свободном номере и по цене из заявки."
      />
      {requests.length > 0 ? (
        <RequestList requests={requests} today={getToday()} />
      ) : (
        <div className="panel flex flex-col items-start gap-4">
          <p className="text-lg">
            Новых заявок нет. Гости оставляют их на главной странице сайта.
          </p>
          <Link href="/" className={buttonClass("outline")}>
            Открыть страницу для гостей
          </Link>
        </div>
      )}
    </div>
  );
}
