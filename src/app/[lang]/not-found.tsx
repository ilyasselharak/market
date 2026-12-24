import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/logo";
import { Link } from "@/i18n/client";
import { getDictionary } from "@/i18n/server";

export default async function NotFound() {
  const t = await getDictionary();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-7 bg-lilas p-6 text-center">
      <Logo />
      <div className="space-y-2">
        <h1 className="display text-[2.4rem] sm:text-6xl">{t.notFound.title}</h1>
        <p className="text-lg">{t.notFound.text}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild className="h-12 rounded-full px-6"><Link href="/">{t.common.backHome}</Link></Button>
        <Button asChild variant="outline" className="h-12 rounded-full px-6"><Link href="/recherche"><Search /> {t.notFound.search}</Link></Button>
      </div>
    </div>
  );
}
