import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { attempt, getSessionDetail, paymentsByBooking } from "@/lib/admin/data";
import { AdminShell, DbError, Badge, Card, cashedAmount, dateRange, dateTime, FillBar, money, PageTitle, PAYMENT_KIND, PAYMENT_METHODS, PAYMENT_STATUS, SESSION_STATUS, StatTile, btnGhost } from "../../_components/ui";
import { balanceDeadline, cleanTripPayment, longDate, settingsForTrip, todayIso } from "@/lib/payments/pricing";
import { loadPaymentSettings } from "@/lib/payments/settings";
import { BalanceLink, BookingStatusSelect, ManualPaymentForm, ParticipantForm } from "./ParticipantForm";

export const metadata: Metadata = { title: "Inscrits" };

const waLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

export default async function SessionPage({ params }: PageProps<"/admin/dates/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  const loaded = await attempt(async () => {
    const detail = await getSessionDetail(decodeURIComponent(id));
    return detail && { ...detail, payments: await paymentsByBooking(detail.bookings.map((b) => b.id)) };
  });
  if (loaded.error !== null)
    return (
      <AdminShell email={admin.email} current="/admin/voyages">
        <DbError message={loaded.error} />
      </AdminShell>
    );
  const detail = loaded.data;
  if (!detail) notFound();
  const { session, trip, bookings, payments } = detail;

  const active = bookings.filter((b) => b.status === "paid" || b.status === "deposit_paid" || b.status === "pending_payment");
  const paid = active.filter((b) => b.status !== "pending_payment").reduce((n, b) => n + b.travelers, 0);
  const pending = active.filter((b) => b.status === "pending_payment").reduce((n, b) => n + b.travelers, 0);
  const cashed = active.reduce((n, b) => n + cashedAmount(b), 0);
  const expected = active.reduce((n, b) => n + b.amount, 0);
  const left = session.seats_total == null ? null : Math.max(0, session.seats_total - paid - pending);
  const unit = session.price_fcfa ?? trip?.price_fcfa ?? 0;
  const deadline = balanceDeadline(
    session.start_date,
    session.end_date,
    settingsForTrip(await loadPaymentSettings(), { payment: cleanTripPayment(trip?.payment) }).balance,
  );

  return (
    <AdminShell email={admin.email} current="/admin/voyages">
      <PageTitle title={`${trip?.title ?? session.trip_slug} · ${dateRange(session.start_date, session.end_date)}`} back={{ href: `/admin/voyages/${session.trip_slug}`, label: trip?.title ?? "Voyage" }}>
        <a href={`/api/admin/dates/${encodeURIComponent(session.id)}/csv`} className={btnGhost}>
          Télécharger la liste (Excel)
        </a>
      </PageTitle>
      <div className="-mt-3 mb-6 flex flex-wrap items-center gap-3">
        <Badge className={SESSION_STATUS[session.status].className}>{SESSION_STATUS[session.status].label}</Badge>
        <span className="text-sm text-ink/60">{money(unit)} par personne</span>
        <span className={`text-sm ${deadline < todayIso() ? "font-medium text-[#b42318]" : "text-ink/60"}`}>
          Solde dû au plus tard le {longDate(deadline)}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatTile label="Voyageurs inscrits" value={paid + pending} hint={<FillBar paid={paid} pending={pending} seats={session.seats_total} />} />
        <StatTile label="Places restantes" value={left ?? "∞"} hint={session.seats_total ? `sur ${session.seats_total} places` : "Pas de limite définie"} />
        <StatTile label="Encaissé" value={<span className="text-2xl sm:text-3xl">{money(cashed)}</span>} hint={`${paid} voyageur(s) avec acompte ou payé`} />
        <StatTile label="Reste à encaisser" value={<span className="text-2xl sm:text-3xl">{money(expected - cashed)}</span>} hint={`${pending} voyageur(s) sans paiement`} />
      </div>

      <Card title={`Liste des inscrits (${bookings.length})`} className="mt-6">
        {bookings.length === 0 ? (
          <p className="text-ink/60">Personne n’est encore inscrit à cette date.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-ink/50">
                <tr className="border-b border-ink/10">
                  <th className="px-5 py-2 font-semibold">Nom</th>
                  <th className="px-3 py-2 font-semibold">Contact</th>
                  <th className="px-3 py-2 text-right font-semibold">Pers.</th>
                  <th className="px-3 py-2 text-right font-semibold">Payé / total</th>
                  <th className="px-3 py-2 font-semibold">Paiement</th>
                  <th className="px-5 py-2 font-semibold">Statut</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.id} className={`border-b border-ink/5 last:border-0 ${b.status === "cancelled" || b.status === "refunded" ? "text-ink/45" : ""}`}>
                    <td className="px-5 py-3">
                      <p className="font-semibold">
                        {b.first_name} {b.last_name}
                      </p>
                      <p className="text-xs text-ink/50">
                        {b.reference} · {dateTime(b.created_at)} · {b.source === "admin" ? "ajouté à la main" : "via le site"}
                      </p>
                      {b.notes && <p className="mt-1 max-w-xs text-xs italic text-ink/60">« {b.notes} »</p>}
                    </td>
                    <td className="px-3 py-3">
                      <a href={waLink(b.phone)} target="_blank" rel="noreferrer" className="font-medium text-sky hover:underline">
                        {b.phone}
                      </a>
                      {b.email && <p className="text-xs text-ink/60">{b.email}</p>}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">{b.travelers}</td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      <p className="font-semibold">{money(cashedAmount(b))}</p>
                      <p className="text-xs text-ink/55">sur {money(b.amount)}</p>
                      {b.fees_paid > 0 && <p className="text-xs text-ink/55">+ {money(b.fees_paid)} de frais</p>}
                    </td>
                    <td className="px-3 py-3">
                      <p>{PAYMENT_METHODS[b.payment_method] ?? b.payment_method}</p>
                      {b.payment_plan === "deposit" && <p className="text-xs text-ink/55">avec acompte</p>}
                      {(payments.get(b.id) ?? []).map((p) => (
                        <p key={p.id} className="text-xs text-ink/60">
                          {PAYMENT_KIND[p.kind] ?? p.kind} {money(p.charged)} · <span className={p.status === "failed" ? "text-[#b42318]" : ""}>{PAYMENT_STATUS[p.status]?.label ?? p.status}</span>
                        </p>
                      ))}
                    </td>
                    <td className="px-5 py-3">
                      <BookingStatusSelect id={b.id} status={b.status} />
                      {(b.status === "pending_payment" || b.status === "deposit_paid") && (
                        <details className="mt-2 text-xs">
                          <summary className="cursor-pointer font-semibold text-sky">Paiement reçu / lien</summary>
                          <div className="mt-2 w-64 space-y-3">
                            <BalanceLink reference={b.reference} />
                            <ManualPaymentForm bookingId={b.id} remaining={Math.max(0, b.amount - cashedAmount(b))} />
                          </div>
                        </details>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Inscrire quelqu’un à la main" className="mt-6">
        <p className="mb-4 text-sm text-ink/65">Pour une réservation faite sur WhatsApp, par téléphone ou à l’agence.</p>
        <ParticipantForm sessionId={session.id} unitPrice={unit} />
      </Card>
    </AdminShell>
  );
}
