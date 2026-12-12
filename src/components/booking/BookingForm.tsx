"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { trips } from "@/lib/trips";
import { formatFcfa } from "@/lib/site";
import { paymentMethods, type PaymentMethod } from "@/lib/payments/types";

type Errors = Partial<Record<string, string>>;

const field = "mt-1.5 w-full rounded-xl border-2 border-ink/15 bg-white px-4 py-3 outline-none focus:border-sky";

export function BookingForm() {
  const router = useRouter();
  const params = useSearchParams();
  const sorted = [...trips].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const initial = sorted.find((t) => t.slug === params.get("voyage"))?.slug ?? "";

  const [tripSlug, setTripSlug] = useState(initial);
  const [travelers, setTravelers] = useState(1);
  const [method, setMethod] = useState<PaymentMethod>("tmoney");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const trip = trips.find((t) => t.slug === tripSlug);
  const total = trip ? trip.price * travelers : 0;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setSubmitting(true);
    setErrors({});
    setFormError("");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, tripSlug, travelers, method }),
      });
      const json = await res.json();
      if (res.status === 422) {
        setErrors(json.errors ?? {});
        return;
      }
      if (!res.ok) {
        setFormError(json.error ?? "La réservation n'a pas abouti. Réessayez.");
        return;
      }
      if (json.payment?.status === "redirect") {
        window.location.href = json.payment.paymentUrl;
        return;
      }
      router.push(`/reserver/confirmation?ref=${json.reference}&voyage=${tripSlug}&n=${travelers}&demo=1`);
    } catch {
      setFormError("Connexion impossible. Vérifiez votre réseau et réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  const err = (name: string) =>
    errors[name] ? (
      <p id={`${name}-err`} className="mt-1 text-sm font-medium text-[#b42318]">
        {errors[name]}
      </p>
    ) : null;
  const describe = (name: string) => (errors[name] ? { "aria-invalid": true, "aria-describedby": `${name}-err` } : {});

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-10 lg:grid-cols-[1fr_22rem]">
      <div className="space-y-10">
        <fieldset>
          <legend className="font-display text-2xl font-extrabold text-sky">Votre voyage</legend>
          <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_10rem]">
            <label className="block font-medium">
              Voyage
              <select value={tripSlug} onChange={(e) => setTripSlug(e.target.value)} className={field} {...describe("tripSlug")}>
                <option value="">Choisir un voyage</option>
                {sorted.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.title}, {t.datesLabel.toLowerCase()} ({formatFcfa(t.price)})
                  </option>
                ))}
              </select>
              {err("tripSlug")}
            </label>
            <label className="block font-medium">
              Voyageurs
              <input
                type="number"
                min={1}
                max={10}
                value={travelers}
                onChange={(e) => setTravelers(Math.max(1, Math.min(10, Number(e.target.value) || 1)))}
                className={field}
                {...describe("travelers")}
              />
              {err("travelers")}
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-display text-2xl font-extrabold text-sky">Vos coordonnées</legend>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="block font-medium">
              Prénom
              <input name="firstName" autoComplete="given-name" required className={field} {...describe("firstName")} />
              {err("firstName")}
            </label>
            <label className="block font-medium">
              Nom
              <input name="lastName" autoComplete="family-name" required className={field} {...describe("lastName")} />
              {err("lastName")}
            </label>
            <label className="block font-medium">
              Téléphone (Mobile Money)
              <input name="phone" type="tel" autoComplete="tel" placeholder="+228 90 00 00 00" required className={field} {...describe("phone")} />
              {err("phone")}
            </label>
            <label className="block font-medium">
              E-mail
              <input name="email" type="email" autoComplete="email" required className={field} {...describe("email")} />
              {err("email")}
            </label>
            <label className="block font-medium sm:col-span-2">
              Précisions (facultatif)
              <textarea name="notes" rows={3} placeholder="Allergies, chambre partagée, questions…" className={field} />
            </label>
          </div>
        </fieldset>

        <fieldset>
          <legend className="font-display text-2xl font-extrabold text-sky">Paiement</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {paymentMethods.map((m) => (
              <label
                key={m.id}
                className={`cursor-pointer rounded-2xl border-2 p-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-flame ${
                  method === m.id ? "border-flame bg-flame/5" : "border-ink/15 bg-white"
                }`}
              >
                <input type="radio" name="method" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} className="sr-only" />
                <span className="block font-display text-lg font-bold">{m.label}</span>
                <span className="text-sm text-ink/65">{m.hint}</span>
              </label>
            ))}
          </div>
          {err("method")}
        </fieldset>
      </div>

      <aside>
        <div className="sticky top-24 rounded-3xl bg-white p-6 shadow-xl shadow-ink/10">
          {trip ? (
            <>
              <div className="torn-photo relative aspect-[33/16] overflow-hidden">
                <Image src={trip.cover} alt="" fill sizes="20rem" className="object-cover" />
              </div>
              <p className="mt-4 font-display text-xl font-bold">{trip.title}</p>
              <p className="text-ink/70">{trip.datesLabel}</p>
              <dl className="mt-4 space-y-1 border-t border-ink/10 pt-4">
                <div className="flex justify-between">
                  <dt>Prix par personne</dt>
                  <dd>{formatFcfa(trip.price)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Voyageurs</dt>
                  <dd>× {travelers}</dd>
                </div>
                <div className="flex justify-between pt-2 font-display text-xl font-extrabold">
                  <dt>Total</dt>
                  <dd>{formatFcfa(total)}</dd>
                </div>
              </dl>
            </>
          ) : (
            <p className="text-ink/70">Choisissez un voyage pour voir le total.</p>
          )}
          {formError && (
            <p role="alert" className="mt-4 rounded-xl bg-[#fde8e6] p-3 text-sm font-medium text-[#b42318]">
              {formError}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting}
            className="mt-6 w-full rounded-full bg-flame px-6 py-3.5 font-semibold text-white hover:bg-[#d94e00] disabled:opacity-60"
          >
            {submitting ? "Réservation en cours…" : "Réserver et payer"}
          </button>
          <p className="mt-3 text-center text-sm text-ink/60">Vous serez redirigé vers une page de paiement sécurisée.</p>
        </div>
      </aside>
    </form>
  );
}
