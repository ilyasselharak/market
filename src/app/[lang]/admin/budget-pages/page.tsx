import { redirect } from "next/navigation";
import { api } from "@convex/_generated/api";
import { PageHeader } from "@/components/admin/page-header";
import { fetchAuthQuery } from "@/lib/convex";
import { isAdmin, requireStaffPage } from "@/lib/session";
import { BudgetPagesManager } from "./budget-pages-manager";

export const metadata = { title: "Pages budget" };

export default async function BudgetPagesAdmin() {
  const user = await requireStaffPage();
  if (!isAdmin(user)) redirect("/admin");
  const pages = await fetchAuthQuery(api.budgetPages.adminList, {});
  return (
    <>
      <PageHeader
        title="Pages budget"
        description="Textes des pages /budget/<montant>/<pièce> (titre Google, description, titre de page, introduction). Un champ vide garde le texte généré, affiché en gris. Les montants courants sont indexés par Google ; les autres pages servent au partage."
      />
      <BudgetPagesManager pages={pages} />
    </>
  );
}
