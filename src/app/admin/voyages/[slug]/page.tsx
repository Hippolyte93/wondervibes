import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { AMBIANCE_SQL, PAYMENT_SQL, attempt, getTrip, sqlEditorUrl, todayIso } from "@/lib/admin/data";
import { cleanTripPayment } from "@/lib/payments/pricing";
import { loadPaymentSettings } from "@/lib/payments/settings";
import { codeAmbiance, codeGallery } from "@/lib/catalog";
import { cleanAmbiance } from "@/lib/photos";
import { AdminShell, DbError, Badge, Card, dateRange, FillBar, FillLegend, money, PageTitle, SESSION_STATUS, btnGhost } from "../../_components/ui";
import { TripForm } from "../TripForm";
import { DeleteSessionButton, SessionForm } from "../SessionForm";
import { DeleteTripButton } from "../DeleteTripButton";

export const metadata: Metadata = { title: "Modifier un voyage" };

export default async function EditTripPage({ params, searchParams }: PageProps<"/admin/voyages/[slug]">) {
  const admin = await requireAdmin();
  const { slug } = await params;
  const { nouveau } = await searchParams;
  const loaded = await attempt(() => getTrip(slug));
  if (loaded.error !== null)
    return (
      <AdminShell email={admin.email} current="/admin/voyages">
        <DbError message={loaded.error} />
      </AdminShell>
    );
  const trip = loaded.data;
  if (!trip) notFound();
  const today = todayIso();
  const { depositPercent, balance } = await loadPaymentSettings();
  const defaults = { depositPercent, ...balance };
  const upcoming = trip.sessions.filter((s) => s.end_date >= today);
  const past = trip.sessions.filter((s) => s.end_date < today);

  return (
    <AdminShell email={admin.email} current="/admin/voyages">
      <PageTitle title={trip.title} back={{ href: "/admin/voyages", label: "Tous les voyages" }}>
        {trip.published && (
          <Link href={`/voyages/${trip.slug}`} target="_blank" className={btnGhost}>
            Voir sur le site ↗
          </Link>
        )}
      </PageTitle>

      {nouveau && (
        <p role="status" className="mb-6 rounded-xl bg-[#e3f4e8] p-4 font-medium text-[#1d6b36]">
          Voyage créé. Ajoutez maintenant ses dates de départ ci-dessous.
        </p>
      )}

      <Card title="Dates de départ" action={<FillLegend />} className="mb-8">
        {upcoming.length === 0 && <p className="mb-4 text-ink/60">Aucune date à venir pour ce voyage.</p>}
        <ul className="divide-y divide-ink/5">
          {upcoming.map((s) => (
            <li key={s.id} className="py-3">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                <div className="w-48">
                  <p className="font-semibold tabular-nums">{dateRange(s.start_date, s.end_date)}</p>
                  <p className="text-sm text-ink/60">{money(s.price_fcfa ?? trip.price_fcfa)} / pers.</p>
                </div>
                <FillBar paid={s.paid} pending={s.pending} seats={s.seats_total} />
                <Badge className={SESSION_STATUS[s.status].className}>{SESSION_STATUS[s.status].label}</Badge>
                <div className="ml-auto flex items-center gap-4 text-sm font-semibold">
                  <Link href={`/admin/dates/${encodeURIComponent(s.id)}`} className="text-sky hover:underline">
                    Inscrits ({s.paid + s.pending})
                  </Link>
                  <DeleteSessionButton id={s.id} tripSlug={trip.slug} hasTravelers={s.paid + s.pending > 0} />
                </div>
              </div>
              <details className="mt-2">
                <summary className="cursor-pointer text-sm font-semibold text-ink/60 hover:text-sky">Modifier cette date</summary>
                <SessionForm tripSlug={trip.slug} session={s} />
              </details>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-xl bg-sky/5 p-4">
          <h3 className="font-display text-lg font-bold text-ink">Ajouter une date</h3>
          <SessionForm tripSlug={trip.slug} />
        </div>
        {past.length > 0 && (
          <details className="mt-4 text-sm">
            <summary className="cursor-pointer font-semibold text-ink/60">Dates passées ({past.length})</summary>
            <ul className="mt-2 space-y-1">
              {past.map((s) => (
                <li key={s.id}>
                  <Link href={`/admin/dates/${encodeURIComponent(s.id)}`} className="hover:text-sky hover:underline">
                    {dateRange(s.start_date, s.end_date)} · {s.paid + s.pending} voyageurs
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </Card>

      <h2 className="mb-4 font-display text-2xl font-bold text-ink">Fiche du voyage</h2>
      <TripForm
        trip={trip}
        gallery={trip.gallery.length ? trip.gallery : codeGallery(trip.slug)}
        ambiance={
          // Colonne absente : la ligne lue avec select("*") n'a pas de clé `ambiance`.
          "ambiance" in trip
            ? { ready: true, photos: cleanAmbiance(trip.ambiance) ?? codeAmbiance(trip.slug) }
            : { ready: false, sql: AMBIANCE_SQL, editorUrl: sqlEditorUrl() }
        }
        payment={
          // Même principe : la clé `payment` n'existe que si la colonne a été créée.
          "payment" in trip
            ? { ready: true, rules: cleanTripPayment(trip.payment), defaults }
            : { ready: false, sql: PAYMENT_SQL, editorUrl: sqlEditorUrl(), defaults }
        }
      />

      <Card title="Supprimer le voyage" className="mt-8">
        <p className="mb-4 max-w-2xl text-sm text-ink/70">
          Pour un voyage de test ou créé par erreur. Ses dates sont supprimées avec lui. Si des voyageurs ont réservé, la
          suppression est refusée : décochez plutôt « Visible sur le site » pour le masquer.
        </p>
        <DeleteTripButton slug={trip.slug} title={trip.title} />
      </Card>
    </AdminShell>
  );
}
