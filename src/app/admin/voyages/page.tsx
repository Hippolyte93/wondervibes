import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { attempt, listTrips, todayIso } from "@/lib/admin/data";
import { getSupabaseAdmin } from "@/lib/supabase";
import { AdminShell, DbError, Badge, Card, dateRange, money, NotConfigured, PageTitle, btnPrimary } from "../_components/ui";
import { ImportButton } from "../_components/ImportButton";

export const metadata: Metadata = { title: "Voyages" };

export default async function TripsPage({ searchParams }: PageProps<"/admin/voyages">) {
  const admin = await requireAdmin();
  if (!getSupabaseAdmin())
    return (
      <AdminShell email={admin.email} current="/admin/voyages">
        <NotConfigured />
      </AdminShell>
    );

  const today = todayIso();
  const loaded = await attempt(listTrips);
  if (loaded.error !== null)
    return (
      <AdminShell email={admin.email} current="/admin/voyages">
        <DbError message={loaded.error} />
      </AdminShell>
    );
  const trips = loaded.data;
  const { supprime } = await searchParams;
  return (
    <AdminShell email={admin.email} current="/admin/voyages">
      <PageTitle title="Voyages et dates">
        <Link href="/admin/voyages/nouveau" className={btnPrimary}>
          + Nouveau voyage
        </Link>
      </PageTitle>

      {supprime && (
        <p role="status" className="mb-6 rounded-xl bg-[#e3f4e8] p-4 font-medium text-[#1d6b36]">
          Voyage supprimé.
        </p>
      )}

      {trips.length === 0 ? (
        <Card title="Aucun voyage dans la base">
          <p className="mb-4 text-ink/75">Importez les voyages déjà présents sur le site, ou créez-en un nouveau.</p>
          <ImportButton />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {trips.map((t) => {
            const next = t.sessions.filter((s) => s.end_date >= today && s.status !== "cancelled");
            const travelers = next.reduce((n, s) => n + s.paid + s.pending, 0);
            const cover = t.cover_url || t.poster_url;
            return (
              <Link key={t.slug} href={`/admin/voyages/${t.slug}`} className="group overflow-hidden rounded-2xl border border-ink/10 bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="relative aspect-[16/9] bg-sand">
                  {cover && <Image src={cover} alt="" fill sizes="(min-width:1024px) 33vw, 50vw" className="object-cover" unoptimized={cover.startsWith("http")} />}
                  {!t.published && <Badge className="absolute left-3 top-3 bg-ink/80 text-white">Masqué du site</Badge>}
                </div>
                <div className="p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink/50">{t.country}</p>
                  <h2 className="font-display text-xl font-bold text-ink group-hover:text-sky">{t.title}</h2>
                  <p className="mt-1 text-sm text-ink/70">À partir de {money(t.price_fcfa)}</p>
                  <div className="mt-3 border-t border-ink/10 pt-3 text-sm">
                    {next.length ? (
                      <p>
                        <strong>{next.length}</strong> date{next.length > 1 ? "s" : ""} à venir · prochain départ{" "}
                        <strong>{dateRange(next[0].start_date, next[0].end_date)}</strong>
                        <br />
                        <span className="text-ink/70">{travelers} voyageur{travelers > 1 ? "s" : ""} inscrit{travelers > 1 ? "s" : ""}</span>
                      </p>
                    ) : (
                      <p className="text-ink/60">Aucune date à venir</p>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </AdminShell>
  );
}
