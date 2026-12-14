import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { attempt, listRequests } from "@/lib/admin/data";
import { durations, groupTypes, guideOptions, budgetRanges, labelOf, orgTypes, proActivities } from "@/lib/requests";
import { getSupabaseAdmin } from "@/lib/supabase";
import { AdminShell, DbError, Badge, Card, dateTime, NotConfigured, PageTitle } from "../_components/ui";
import { RequestStatusSelect } from "./RequestStatusSelect";

export const metadata: Metadata = { title: "Demandes de devis" };

function describe(kind: string, d: Record<string, string | number>) {
  const s = (k: string) => String(d[k] ?? "");
  const parts =
    kind === "sur-mesure"
      ? [`${labelOf(groupTypes, s("groupType"))}, ${s("people")} pers.`, labelOf(guideOptions, s("guide")), s("budget") && labelOf(budgetRanges, s("budget"))]
      : [`${labelOf(orgTypes, s("orgType"))} : ${s("orgName")}`, labelOf(proActivities[s("orgType")] ?? [], s("activity")), `environ ${s("people")} participants`];
  return [...parts, s("destinations") && `Destination : ${s("destinations")}`, s("period") && `Période : ${s("period")}`, s("duration") && labelOf(durations, s("duration"))].filter(Boolean);
}

export default async function RequestsPage() {
  const admin = await requireAdmin();
  if (!getSupabaseAdmin())
    return (
      <AdminShell email={admin.email} current="/admin/demandes">
        <NotConfigured />
      </AdminShell>
    );
  const loaded = await attempt(listRequests);
  if (loaded.error !== null)
    return (
      <AdminShell email={admin.email} current="/admin/demandes">
        <DbError message={loaded.error} />
      </AdminShell>
    );
  const requests = loaded.data;
  return (
    <AdminShell email={admin.email} current="/admin/demandes">
      <PageTitle title="Demandes de devis" />
      <Card>
        {requests.length === 0 ? (
          <p className="text-ink/60">Aucune demande pour l’instant. Elles arrivent depuis les pages « Sur mesure » et « Entreprises et écoles ».</p>
        ) : (
          <ul className="divide-y divide-ink/5">
            {requests.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className={r.kind === "sur-mesure" ? "bg-sky/10 text-sky-deep" : "bg-flame/10 text-[#a33a00]"}>
                      {r.kind === "sur-mesure" ? "Sur mesure" : "Entreprise / école"}
                    </Badge>
                    <span className="font-semibold">{r.name}</span>
                    <a href={`https://wa.me/${r.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="text-sm font-medium text-sky hover:underline">
                      {r.phone}
                    </a>
                    {r.email && <span className="text-sm text-ink/60">{r.email}</span>}
                  </div>
                  <p className="mt-1 text-sm text-ink/75">{describe(r.kind, r.details).join(" · ")}</p>
                  {r.message && <p className="mt-1 text-sm italic text-ink/65">« {r.message} »</p>}
                  <p className="mt-1 text-xs text-ink/45">
                    {r.reference} · {dateTime(r.created_at)}
                  </p>
                </div>
                <RequestStatusSelect id={r.id} status={r.status} />
              </li>
            ))}
          </ul>
        )}
      </Card>
    </AdminShell>
  );
}
