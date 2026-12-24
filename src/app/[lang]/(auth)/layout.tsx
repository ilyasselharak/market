import { connection } from "next/server";
import { Logo } from "@/components/shared/logo";
import { getDictionary } from "@/i18n/server";

export default async function AuthLayout({ children }: LayoutProps<"/[lang]">) {
  // Per request: sign-in pages depend on the visitor's session, never prerendered.
  await connection();
  const t = await getDictionary();
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-lilas lg:flex lg:flex-col lg:justify-between lg:p-12">
        <Logo className="relative w-fit" />
        <div className="relative space-y-3">
          <p className="display max-w-md text-5xl">{t.auth.asideTitle}</p>
          <p className="text-lg">{[t.trust.deliveryTitle, t.trust.codTitle].join(t.meta.languageName === "Français" ? ", " : "، ")}</p>
        </div>
      </div>
      <div className="flex flex-col items-center justify-center p-6">
        <div className="mb-8 lg:hidden"><Logo /></div>
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
