import Link from "next/link";
import { requireAdmin } from "@/lib/admin/auth";
import { attempt, countNewRequests, listTrips, recentBookings, todayIso } from "@/lib/admin/data";
import { getSupabaseAdmin } from "@/lib/supabase";
import { AdminShell, DbError, Badge, BOOKING_STATUS, Card, dateRange, dateTime, FillBar, FillLegend, money, NotConfigured, PageTitle, SESSION_STATUS, StatTile, btnPrimary } from "./_components/ui";
import { ImportButton } from "./_components/ImportButton";

export default async function DashboardPage() {
  const admin = await requireAdmin();
  if (!getSupabaseAdmin()) {
    return (
      <AdminShell email={admin.email} current="/admin">
        <NotConfigured />
      </AdminShell>
    );
  }

  const today = todayIso();
  const loaded = await attempt(() => Promise.all([listTrips(), recentBookings(), countNewRequests()]));
  if (loaded.error !== null)
    return (
      <AdminShell email={admin.email} current="/admin">
        <DbError message={loaded.error} />
      </AdminShell>
    );
  const [trips, bookings, newRequests] = loaded.data;
  const titles = new Map(trips.map((t) => [t.slug, t.title]));
  const upcoming = trips
    .flatMap((t) => t.sessions.map((s) => ({ ...s, title: t.title, published: t.published })))
    .filter((s) => s.end_date >= today && s.status !== "cancelled")
    .sort((a, b) => a.start_date.localeCompare(b.start_date));

  const travelers = upcoming.reduce((n, s) => n + s.paid + s.pending, 0);
  const paid = upcoming.reduce((n, s) => n + s.paid, 0);
  const limited = upcoming.filter((s) => s.seats_total != null);
  const seatsLeft = limited.reduce((n, s) => n + Math.max(0, s.seats_total! - s.paid - s.pending), 0);

  return (
    <AdminShell email={admin.email} current="/admin">
      <PageTitle title="Tableau de bord">
        <Link href="/admin/voyages/nouveau" className={btnPrimary}>
          + Nouveau voyage
        </Link>
      </PageTitle>

      {trips.length === 0 && (
        <Card title="Bienvenue !" className="mb-6">
          <p className="mb-4 text-ink/75">
            La base est vide. Importez les voyages déjà présents sur le site pour commencer : vous pourrez ensuite les modifier et
            ajouter des dates.
          </p>
          <ImportButton />
        </Card>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Prochains départs" value={upcoming.length} hint={upcoming[0] ? `Le prochain : ${dateRange(upcoming[0].start_date, upcoming[0].end_date)}` : "Aucune date prévue"} />
        <StatTile label="Voyageurs inscrits" value={travelers} hint={`dont ${paid} ont payé`} />
        <StatTile label="Places restantes" value={limited.length ? seatsLeft : "—"} hint={limited.length ? `sur ${limited.length} date(s) avec une limite` : "Aucune limite de places définie"} />
        <StatTile
          label="Demandes de devis à traiter"
          value={newRequests}
          hint={
            <Link href="/admin/demandes" className="font-semibold text-sky hover:underline">
              Voir les demandes
            </Link>
          }
        />
      </div>

      <Card title="Prochains départs" className="mt-6" action={<FillLegend />}>
        {upcoming.length === 0 ? (
          <p className="text-ink/60">Aucune date à venir. Ajoutez-en depuis la page d’un voyage.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-ink/50">
                <tr className="border-b border-ink/10">
                  <th className="px-5 py-2 font-semibold">Dates</th>
                  <th className="px-3 py-2 font-semibold">Voyage</th>
                  <th className="px-3 py-2 font-semibold">Remplissage</th>
                  <th className="px-3 py-2 font-semibold">Statut</th>
                  <th className="px-5 py-2" />
                </tr>
              </thead>
              <tbody>
                {upcoming.map((s) => (
                  <tr key={s.id} className="border-b border-ink/5 last:border-0 hover:bg-sky/[0.03]">
                    <td className="whitespace-nowrap px-5 py-3 font-semibold tabular-nums">{dateRange(s.start_date, s.end_date)}</td>
                    <td className="px-3 py-3">
                      {s.title}
                      {!s.published && <span className="ml-2 text-xs text-ink/50">(masqué)</span>}
                    </td>
                    <td className="px-3 py-3">
                      <FillBar paid={s.paid} pending={s.pending} seats={s.seats_total} />
                    </td>
                    <td className="px-3 py-3">
                      <Badge className={SESSION_STATUS[s.status].className}>{SESSION_STATUS[s.status].label}</Badge>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link href={`/admin/dates/${encodeURIComponent(s.id)}`} className="font-semibold text-sky hover:underline">
                        Inscrits →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Dernières inscriptions" className="mt-6">
        {bookings.length === 0 ? (
          <p className="text-ink/60">Aucune inscription pour l’instant.</p>
        ) : (
          <ul className="divide-y divide-ink/5">
            {bookings.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2.5 text-sm">
                <span className="w-28 shrink-0 text-ink/50">{dateTime(b.created_at)}</span>
                <span className="font-semibold">
                  {b.first_name} {b.last_name}
                </span>
                <span className="text-ink/70">
                  {titles.get(b.trip_slug) ?? b.trip_slug} · {b.travelers} pers. · {money(b.amount)}
                </span>
                <span className="ml-auto flex items-center gap-3">
                  <Badge className={b.status === "paid" ? "bg-[#e3f4e8] text-[#1d6b36]" : b.status === "deposit_paid" ? "bg-sky/10 text-sky-deep" : "bg-sand text-ink/80"}>{BOOKING_STATUS[b.status]}</Badge>
                  {b.session_id && (
                    <Link href={`/admin/dates/${encodeURIComponent(b.session_id)}`} className="font-semibold text-sky hover:underline">
                      Voir
                    </Link>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </AdminShell>
  );
}
