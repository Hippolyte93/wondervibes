"use client";

import { useActionState } from "react";
import { keepValues } from "../_components/keepValues";
import { savePaymentSettings, type FormState } from "../actions";
import { btnPrimary, inputClass } from "../_components/ui";
import type { PaymentSettings } from "@/lib/payments/pricing";

export function PaymentSettingsForm({ settings }: { settings: PaymentSettings }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePaymentSettings, undefined);
  const e = state?.errors ?? {};
  const err = (n: string) => e[n] && <span className="mt-1 block text-xs font-medium text-[#b42318]">{e[n]}</span>;
  const hint = "mt-1 block text-xs font-normal text-ink/60";

  return (
    <form action={action} onSubmit={keepValues(action)} className="grid gap-5 text-sm sm:grid-cols-3">
      <label className="font-semibold">
        Acompte pour réserver (%)
        <input name="deposit_percent" type="number" min={1} max={100} step="1" defaultValue={settings.depositPercent} className={inputClass} aria-invalid={!!e.deposit_percent} />
        {err("deposit_percent")}
        <span className={hint}>Le client choisit entre cet acompte et la totalité. Mettez 100 pour imposer le paiement total.</span>
      </label>
      <label className="font-semibold">
        Frais Mobile Money payés par le client (%)
        <input name="fee_mobile_money" type="number" min={0} max={20} step="0.1" defaultValue={settings.feePercent.mobile_money} className={inputClass} aria-invalid={!!e.fee_mobile_money} />
        {err("fee_mobile_money")}
        <span className={hint}>0 = l’agence prend les frais à sa charge.</span>
      </label>
      <label className="font-semibold">
        Frais carte bancaire payés par le client (%)
        <input name="fee_card" type="number" min={0} max={20} step="0.1" defaultValue={settings.feePercent.card} className={inputClass} aria-invalid={!!e.fee_card} />
        {err("fee_card")}
        <span className={hint}>Ajoutés au montant et affichés avant le paiement.</span>
      </label>
      <fieldset className="grid gap-5 border-t border-ink/10 pt-5 sm:col-span-3 sm:grid-cols-3">
        <legend className="sr-only">Date limite du solde</legend>
        <p className="font-semibold sm:col-span-3">
          Date limite du solde
          <span className={hint}>Montrée au client après son paiement. Passé cette date, l’acompte n’est plus proposé et le client paie la totalité.</span>
        </p>
        <label className="font-semibold">
          Voyages courts : solde à payer (jours avant le départ)
          <input name="short_days_before" type="number" min={0} max={90} step="1" defaultValue={settings.balance.shortDaysBefore} className={inputClass} aria-invalid={!!e.short_days_before} />
          {err("short_days_before")}
          <span className={hint}>7 = une semaine avant le départ.</span>
        </label>
        <label className="font-semibold">
          Longs séjours : solde à payer (jours avant le départ)
          <input name="long_days_before" type="number" min={0} max={90} step="1" defaultValue={settings.balance.longDaysBefore} className={inputClass} aria-invalid={!!e.long_days_before} />
          {err("long_days_before")}
          <span className={hint}>21 = trois semaines avant le départ.</span>
        </label>
        <label className="font-semibold">
          Un séjour est long à partir de (jours)
          <input name="long_trip_days" type="number" min={2} max={60} step="1" defaultValue={settings.balance.longTripDays} className={inputClass} aria-invalid={!!e.long_trip_days} />
          {err("long_trip_days")}
          <span className={hint}>Départ et retour compris : du 8 au 12 = 5 jours.</span>
        </label>
      </fieldset>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-3">
        <button disabled={pending} className={btnPrimary}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </button>
        {state?.ok && <p className="font-medium text-[#1d6b36]">{state.ok}</p>}
        {state?.error && <p className="font-medium text-[#b42318]">{state.error}</p>}
      </div>
    </form>
  );
}
