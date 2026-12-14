"use client";

import { keepValues } from "../../_components/keepValues";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { addParticipant, setBookingStatus, type FormState } from "../../actions";
import { BOOKING_STATUS, PAYMENT_METHODS, btnPrimary, inputClass, money } from "../../_components/ui";

export function ParticipantForm({ sessionId, unitPrice }: { sessionId: string; unitPrice: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addParticipant, undefined);
  const [travelers, setTravelers] = useState(1);
  const [lastOk, setLastOk] = useState(state);
  const form = useRef<HTMLFormElement>(null);
  const e = state?.errors ?? {};
  // Après une inscription réussie : on vide le formulaire.
  if (state?.ok && state !== lastOk) {
    setLastOk(state);
    setTravelers(1);
  }
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  const err = (n: string) => e[n] && <span className="mt-1 block text-xs font-medium text-[#b42318]">{e[n]}</span>;

  return (
    <form ref={form} action={action} onSubmit={keepValues(action)} className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
      <input type="hidden" name="session_id" value={sessionId} />
      <label className="font-semibold">
        Prénom
        <input name="first_name" required className={inputClass} aria-invalid={!!e.first_name} />
        {err("first_name")}
      </label>
      <label className="font-semibold">
        Nom
        <input name="last_name" required className={inputClass} aria-invalid={!!e.last_name} />
        {err("last_name")}
      </label>
      <label className="font-semibold">
        Téléphone / WhatsApp
        <input name="phone" type="tel" required className={inputClass} aria-invalid={!!e.phone} />
        {err("phone")}
      </label>
      <label className="font-semibold">
        E-mail <span className="font-normal text-ink/55">(facultatif)</span>
        <input name="email" type="email" className={inputClass} aria-invalid={!!e.email} />
        {err("email")}
      </label>
      <label className="font-semibold">
        Nombre de voyageurs
        <input name="travelers" type="number" min={1} max={50} value={travelers} onChange={(ev) => setTravelers(Number(ev.target.value))} className={inputClass} aria-invalid={!!e.travelers} />
        {err("travelers")}
        <span className="mt-1 block text-xs font-normal text-ink/60">Total : {money(unitPrice * (travelers || 0))}</span>
      </label>
      <label className="font-semibold">
        Moyen de paiement
        <select name="payment_method" defaultValue="tmoney" className={inputClass}>
          {Object.entries(PAYMENT_METHODS).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </label>
      <label className="font-semibold">
        Statut
        <select name="status" defaultValue="pending_payment" className={inputClass}>
          <option value="pending_payment">En attente de paiement</option>
          <option value="paid">Payé</option>
        </select>
      </label>
      <label className="font-semibold">
        Note <span className="font-normal text-ink/55">(facultatif)</span>
        <input name="notes" placeholder="ex. acompte de 50 %" className={inputClass} />
      </label>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-4">
        <button disabled={pending} className={btnPrimary}>
          {pending ? "Inscription…" : "Inscrire"}
        </button>
        {state?.ok && <p className="font-medium text-[#1d6b36]">{state.ok}</p>}
        {state?.error && <p className="font-medium text-[#b42318]">{state.error}</p>}
      </div>
    </form>
  );
}

export function BookingStatusSelect({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Statut de la réservation"
      defaultValue={status}
      disabled={pending}
      onChange={(e) => {
        const v = e.target.value;
        start(() => setBookingStatus(id, v));
      }}
      className={`rounded-lg border px-2 py-1.5 text-sm font-semibold ${status === "paid" ? "border-[#1d6b36]/30 bg-[#e3f4e8] text-[#1d6b36]" : status === "pending_payment" ? "border-[#d99a00]/40 bg-sand/60" : "border-ink/15 bg-white text-ink/60"}`}
    >
      {Object.entries(BOOKING_STATUS).map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}
