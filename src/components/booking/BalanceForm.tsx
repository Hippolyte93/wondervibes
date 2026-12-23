"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { formatFcfa } from "@/lib/site";
import { quote, longDate, todayIso, DEFAULT_PAYMENT_SETTINGS } from "@/lib/payments/pricing";
import { paymentMethods, type PaymentMethod } from "@/lib/payments/types";
import { Segmented } from "./Segmented";

type Summary = {
  reference: string;
  firstName: string;
  trip: string;
  travelers: number;
  total: number;
  paid: number;
  remaining: number;
  /** Date limite du solde (AAAA-MM-JJ), si elle est connue. */
  deadline: string | null;
  dueNow: number;
  isDeposit: boolean;
  isPartial: boolean;
  methods: PaymentMethod[];
  feePercent: Record<PaymentMethod, number>;
};

const field = "mt-1.5 w-full rounded-xl border-2 border-ink/15 bg-white px-4 py-3 outline-none focus:border-sky";
const primary = "w-full rounded-full bg-flame px-6 py-3.5 font-semibold text-white hover:bg-[#d94e00] disabled:opacity-60";

export function BalanceForm() {
  const params = useSearchParams();
  const [reference, setReference] = useState((params.get("ref") ?? "").toUpperCase());
  const [phone, setPhone] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("mobile_money");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(withMethod: boolean) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/bookings/solde", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, phone, ...(withMethod ? { method } : {}) }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "Une erreur est survenue. Réessayez.");
        return;
      }
      setSummary(json.summary);
      if (json.summary?.methods && !json.summary.methods.includes(method)) setMethod(json.summary.methods[0]);
      setDone(!!json.done);
      if (json.payment?.status === "redirect") window.location.href = json.payment.paymentUrl;
      else if (withMethod) setError("Le paiement en ligne n'est pas encore activé. Écrivez-nous sur WhatsApp avec votre référence.");
    } catch {
      setError("Connexion impossible. Vérifiez votre réseau et réessayez.");
    } finally {
      setBusy(false);
    }
  }

  const onFind = (e: FormEvent) => {
    e.preventDefault();
    void call(false);
  };
  const onPay = (e: FormEvent) => {
    e.preventDefault();
    void call(true);
  };

  const errorBox = error && (
    <p role="alert" className="mt-4 rounded-xl bg-[#fde8e6] p-3 text-sm font-medium text-[#b42318]">
      {error}
    </p>
  );

  if (!summary)
    return (
      <form onSubmit={onFind} className="rounded-3xl bg-white p-6 shadow-xl shadow-ink/10 sm:p-8">
        <label className="block font-medium">
          Référence de réservation
          <input value={reference} onChange={(e) => setReference(e.target.value.toUpperCase())} placeholder="WV-1A2B3C4D" required className={field} />
        </label>
        <label className="mt-4 block font-medium">
          Téléphone
          <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="tel" placeholder="+228 90 00 00 00" required className={field} />
        </label>
        {errorBox}
        <button disabled={busy} className={`${primary} mt-6`}>
          {busy ? "Recherche…" : "Retrouver ma réservation"}
        </button>
      </form>
    );

  const settings = { ...DEFAULT_PAYMENT_SETTINGS, feePercent: summary.feePercent };
  const offered = paymentMethods.filter((m) => summary.methods.includes(m.id));
  const { fee, charged } = quote(summary.dueNow, method, settings);

  return (
    <form onSubmit={onPay} className="rounded-3xl bg-white p-6 shadow-xl shadow-ink/10 sm:p-8">
      <p className="font-display text-xl font-bold">{summary.trip}</p>
      <p className="text-ink/70">
        Réservation {summary.reference} au nom de {summary.firstName}, {summary.travelers} {summary.travelers > 1 ? "voyageurs" : "voyageur"}
      </p>
      <dl className="mt-4 space-y-1 border-t border-ink/10 pt-4">
        <div className="flex justify-between">
          <dt>Total du voyage</dt>
          <dd>{formatFcfa(summary.total)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>Déjà payé</dt>
          <dd>{formatFcfa(summary.paid)}</dd>
        </div>
        <div className="flex justify-between font-semibold">
          <dt>Reste à payer</dt>
          <dd>{formatFcfa(summary.remaining)}</dd>
        </div>
      </dl>
      {!done && summary.deadline && !summary.isDeposit && (
        <p className={`mt-3 rounded-xl p-3 text-sm ${summary.deadline < todayIso() ? "bg-[#fde8e6] font-medium text-[#b42318]" : "bg-cream/70"}`}>
          {summary.deadline < todayIso()
            ? `La date limite du solde était le ${longDate(summary.deadline)}. Réglez-le au plus vite ou écrivez-nous sur WhatsApp.`
            : `À régler au plus tard le ${longDate(summary.deadline)}.`}
        </p>
      )}

      {done ? (
        <p className="mt-6 rounded-xl bg-[#e3f4e8] p-4 font-medium text-[#1d6b36]">Cette réservation est entièrement réglée. Merci !</p>
      ) : (
        <>
          {offered.length > 1 ? (
            <div className="mt-6">
              <p className="mb-2 font-medium">Payer avec</p>
              <Segmented name="method" label="Moyen de paiement" value={method} onChange={setMethod} options={offered.map((m) => ({ id: m.id, label: m.label }))} />
              <p className="mt-2 text-sm text-ink/65">{offered.find((m) => m.id === method)?.hint}</p>
            </div>
          ) : (
            <p className="mt-6 text-sm text-ink/65">
              Paiement par <strong className="text-ink">{offered[0]?.label}</strong> : {offered[0]?.hint}
            </p>
          )}
          <div className="mt-4 flex items-baseline justify-between gap-3 border-t border-ink/10 pt-3">
            <span className="font-semibold">À payer maintenant</span>
            <span className="whitespace-nowrap font-display text-xl font-extrabold">{formatFcfa(charged)}</span>
          </div>
          {(fee > 0 || summary.isPartial || summary.isDeposit) && (
            <p className="mt-1 text-sm text-ink/60">
              {summary.isDeposit && "Acompte pour bloquer votre place. "}
              {fee > 0 && `Dont ${formatFcfa(fee)} de frais de paiement. `}
              {summary.isPartial && "Un paiement en ligne est plafonné : le reste se paiera ensuite avec le même lien."}
            </p>
          )}
          {errorBox}
          <button disabled={busy} className={`${primary} mt-6`}>
            {busy ? "Redirection…" : `Payer ${formatFcfa(charged)}`}
          </button>
          <p className="mt-3 text-center text-sm text-ink/60">Vous serez redirigé vers une page de paiement sécurisée.</p>
        </>
      )}
      <p className="mt-6 text-center text-sm">
        <Link href="/voyages" className="text-sky hover:underline">
          Voir les autres voyages
        </Link>
      </p>
    </form>
  );
}
