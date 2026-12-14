"use client";

import { keepValues } from "../_components/keepValues";
import { useActionState, useEffect, useRef, useTransition } from "react";
import { deleteSession, saveSession, type FormState } from "../actions";
import type { SessionRow } from "@/lib/catalog";
import { btnPrimary, inputClass } from "../_components/ui";

export function SessionForm({ tripSlug, session }: { tripSlug: string; session?: SessionRow }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSession, undefined);
  const form = useRef<HTMLFormElement>(null);
  const e = state?.errors ?? {};
  useEffect(() => {
    if (state?.ok && !session) form.current?.reset();
  }, [state, session]);
  const err = (n: string) => e[n] && <span className="mt-1 block text-xs font-medium text-[#b42318]">{e[n]}</span>;

  return (
    <form ref={form} action={action} onSubmit={keepValues(action)} className="mt-3 grid grid-cols-2 items-start gap-3 text-sm sm:grid-cols-[repeat(5,minmax(0,1fr))_auto]">
      {session && <input type="hidden" name="id" value={session.id} />}
      <input type="hidden" name="trip_slug" value={tripSlug} />
      <label className="font-semibold">
        Départ
        <input type="date" name="start_date" required defaultValue={session?.start_date} className={inputClass} aria-invalid={!!e.start_date} />
        {err("start_date")}
      </label>
      <label className="font-semibold">
        Retour
        <input type="date" name="end_date" required defaultValue={session?.end_date} className={inputClass} aria-invalid={!!e.end_date} />
        {err("end_date")}
      </label>
      <label className="font-semibold">
        Places
        <input name="seats_total" inputMode="numeric" placeholder="Sans limite" defaultValue={session?.seats_total ?? ""} className={inputClass} aria-invalid={!!e.seats_total} />
        {err("seats_total")}
      </label>
      <label className="font-semibold">
        Prix (FCFA)
        <input name="price_fcfa" inputMode="numeric" placeholder="Prix du voyage" defaultValue={session?.price_fcfa ?? ""} className={inputClass} aria-invalid={!!e.price_fcfa} />
        {err("price_fcfa")}
      </label>
      <label className="font-semibold">
        Statut
        <select name="status" defaultValue={session?.status ?? "open"} className={inputClass}>
          <option value="open">Ouverte</option>
          <option value="full">Complète</option>
          <option value="cancelled">Annulée</option>
        </select>
      </label>
      <div className="col-span-2 flex flex-col gap-1 sm:col-span-1 sm:pt-6">
        <button disabled={pending} className={`${btnPrimary} py-2`}>
          {pending ? "…" : session ? "Enregistrer" : "Ajouter"}
        </button>
        {state?.ok && <span className="text-xs font-medium text-[#1d6b36]">{state.ok}</span>}
        {state?.error && <span className="text-xs font-medium text-[#b42318]">{state.error}</span>}
      </div>
    </form>
  );
}

export function DeleteSessionButton({ id, tripSlug, hasTravelers }: { id: string; tripSlug: string; hasTravelers: boolean }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        const msg = hasTravelers
          ? "Des voyageurs sont inscrits : la date sera marquée « Annulée » (et masquée du site) au lieu d’être supprimée. Continuer ?"
          : "Supprimer cette date ?";
        if (confirm(msg)) start(() => deleteSession(id, tripSlug));
      }}
      className="text-ink/50 hover:text-[#b42318]"
    >
      {hasTravelers ? "Annuler la date" : "Supprimer"}
    </button>
  );
}
