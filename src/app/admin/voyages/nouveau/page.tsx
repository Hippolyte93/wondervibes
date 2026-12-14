import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { AdminShell, PageTitle } from "../../_components/ui";
import { TripForm } from "../TripForm";

export const metadata: Metadata = { title: "Nouveau voyage" };

export default async function NewTripPage() {
  const admin = await requireAdmin();
  return (
    <AdminShell email={admin.email} current="/admin/voyages">
      <PageTitle title="Nouveau voyage" back={{ href: "/admin/voyages", label: "Tous les voyages" }} />
      <p className="-mt-3 mb-6 text-ink/70">Remplissez la fiche, enregistrez, puis ajoutez une ou plusieurs dates de départ.</p>
      <TripForm />
    </AdminShell>
  );
}
