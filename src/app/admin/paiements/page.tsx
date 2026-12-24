import type { Metadata } from "next";
import { requireAdmin } from "@/lib/admin/auth";
import { attempt, listPayments } from "@/lib/admin/data";
import { getPaymentProvider } from "@/lib/payments";
import { loadPaymentSettings } from "@/lib/payments/settings";
import { getSupabaseAdmin } from "@/lib/supabase";
import { AdminShell, Badge, Card, DbError, dateTime, money, NotConfigured, PageTitle, PAYMENT_KIND, PAYMENT_METHODS, PAYMENT_STATUS } from "../_components/ui";
import { PaymentSettingsForm } from "./PaymentSettingsForm";

export const metadata: Metadata = { title: "Paiements" };

const PROVIDERS: Record<string, string> = { cinetpay: "CinetPay", fedapay: "FedaPay", demo: "Démo", manual: "À la main" };

export default async function PaymentsPage() {
  const admin = await requireAdmin();
  if (!getSupabaseAdmin())
    return (
      <AdminShell email={admin.email} current="/admin/paiements">
        <NotConfigured />
      </AdminShell>
    );
  const [loaded, settings] = await Promise.all([attempt(() => listPayments()), loadPaymentSettings()]);
  const provider = getPaymentProvider().name;

  return (
    <AdminShell email={admin.email} current="/admin/paiements">
      <PageTitle title="Paiements" />
      {provider === "demo" && (
        <p className="mb-6 rounded-xl bg-sand/70 p-4 text-sm">
          Le paiement en ligne est en <strong>mode démo</strong> : aucune transaction réelle. Ajoutez les clés CinetPay dans Vercel pour
          l’activer (voir <code>docs/paiement-cinetpay.md</code>).
        </p>
      )}

      <Card title="Réglages par défaut">
        <p className="-mt-1 mb-4 max-w-3xl text-sm text-ink/65">
          Les frais s’appliquent à tous les voyages. L’acompte et la date limite du solde s’appliquent aux voyages qui n’ont pas leurs propres
          réglages : chaque voyage peut avoir les siens, dans sa fiche (Voyages &gt; un voyage &gt; Paiement).
        </p>
        <PaymentSettingsForm settings={settings} />
      </Card>

      <Card title="Derniers paiements" className="mt-6">
        {loaded.error !== null ? (
          <DbError message={loaded.error} />
        ) : loaded.data.length === 0 ? (
          <p className="text-ink/60">Aucun paiement pour l’instant.</p>
        ) : (
          <div className="-mx-5 overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-ink/50">
                <tr className="border-b border-ink/10">
                  <th className="px-5 py-2 font-semibold">Date</th>
                  <th className="px-3 py-2 font-semibold">Réservation</th>
                  <th className="px-3 py-2 font-semibold">Type</th>
                  <th className="px-3 py-2 font-semibold">Moyen</th>
                  <th className="px-3 py-2 text-right font-semibold">Voyage</th>
                  <th className="px-3 py-2 text-right font-semibold">Frais</th>
                  <th className="px-3 py-2 text-right font-semibold">Débité</th>
                  <th className="px-5 py-2 font-semibold">Statut</th>
                </tr>
              </thead>
              <tbody>
                {loaded.data.map((p) => (
                  <tr key={p.id} className="border-b border-ink/5 last:border-0">
                    <td className="px-5 py-3 whitespace-nowrap">{dateTime(p.paid_at ?? p.created_at)}</td>
                    <td className="px-3 py-3">
                      <p className="font-semibold">
                        {p.bookings ? `${p.bookings.first_name} ${p.bookings.last_name}` : "—"}
                      </p>
                      <p className="text-xs text-ink/50">
                        {p.bookings?.reference} · {PROVIDERS[p.provider] ?? p.provider}
                      </p>
                      {p.detail && <p className="text-xs italic text-ink/55">{p.detail}</p>}
                    </td>
                    <td className="px-3 py-3">{PAYMENT_KIND[p.kind] ?? p.kind}</td>
                    <td className="px-3 py-3">{PAYMENT_METHODS[p.method] ?? p.method}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{money(p.amount)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">{p.fee ? money(p.fee) : "—"}</td>
                    <td className="px-3 py-3 text-right tabular-nums font-semibold">{money(p.charged)}</td>
                    <td className="px-5 py-3">
                      <Badge className={PAYMENT_STATUS[p.status]?.className ?? ""}>{PAYMENT_STATUS[p.status]?.label ?? p.status}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AdminShell>
  );
}
