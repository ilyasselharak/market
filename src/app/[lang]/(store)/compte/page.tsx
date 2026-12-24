import { connection } from "next/server";
import { Link } from "@/i18n/client";
import { Package } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getMyOrders } from "@/server/queries/admin";
import { requireUser } from "@/lib/session";
import { formatPrice } from "@/lib/money";
import { formatDate } from "@/lib/utils";
import { ORDER_STATUS_STYLES } from "@/lib/constants";
import { fmt } from "@/i18n/fmt";
import { getDictionary, getLocale } from "@/i18n/server";
import { localizedMetadata } from "@/lib/seo-server";
import { SignOutButton } from "./sign-out-button";

export async function generateMetadata() {
  return localizedMetadata({ title: (await getDictionary()).account.title, path: "/compte", noIndex: true });
}

export default async function AccountPage() {
  // Per request: reads the signed-in user.
  await connection();
  const user = await requireUser("/compte");
  const [orders, locale] = await Promise.all([getMyOrders(), getLocale()]);
  const t = await getDictionary(locale);

  return (
    <div className="container-page max-w-4xl space-y-8 py-8 sm:py-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="display text-[2.1rem] sm:text-[3rem]">{fmt(t.account.hello, { name: user.name.split(" ")[0] })}</h1>
          <p className="text-muted-foreground">{user.email}</p>
        </div>
        <SignOutButton />
      </div>
      <section className="space-y-4">
        <h2 className="text-xl font-bold">{t.account.orders}</h2>
        {orders.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-md bg-pale p-10 text-center">
            <Package className="size-9" />
            <p className="font-medium">{t.account.noOrders}</p>
            <Button asChild className="h-12 rounded-full px-6"><Link href="/">{t.account.startShopping}</Link></Button>
          </div>
        ) : (
          <ul className="space-y-3">
            {orders.map((o) => (
              <li key={o.id} className="rounded-md bg-pale p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold" dir="ltr">{o.number}</p>
                  <Badge className={ORDER_STATUS_STYLES[o.status]}>{t.orderStatus[o.status]}</Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground"><span dir="ltr">{formatDate(o.createdAt)}</span>, {formatPrice(o.total, locale)}</p>
                <p className="mt-2 line-clamp-1 text-sm">{o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
