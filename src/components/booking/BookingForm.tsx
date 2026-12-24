"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { isBookable, nightsLabel, sessionLabel, sessionNights, sessionPrice, type TripWithUpcoming } from "@/lib/trips";
import { formatFcfa } from "@/lib/site";
import { paymentMethods, type PaymentMethod, type PaymentPlan } from "@/lib/payments/types";
import { depositAllowed, planAmount, quote, settingsForTrip, type PaymentSettings } from "@/lib/payments/pricing";
import { Segmented } from "./Segmented";

type Errors = Partial<Record<string, string>>;

const field = "mt-1.5 w-full rounded-xl border-2 border-ink/15 bg-white px-4 py-3 outline-none focus:border-sky";

/** Date proposée par défaut : celle demandée dans l'adresse si elle est réservable, sinon la première réservable. */
function defaultSession(trip: TripWithUpcoming | undefined, wanted?: string | null) {
  if (!trip) return "";
  const open = trip.upcoming.filter(isBookable);
  return (open.find((s) => s.id === wanted) ?? open[0])?.id ?? "";
}

export function BookingForm({
  trips,
  settings: defaults,
  methods,
  maxAmount,
}: {
  trips: TripWithUpcoming[];
  settings: PaymentSettings;
  /** Moyens encaissables par le prestataire actif. */
  methods: PaymentMethod[];
  /** Plafond d'un paiement chez le prestataire, s'il y en a un. */
  maxAmount?: number;
}) {
  const offered = paymentMethods.filter((m) => methods.includes(m.id));
  const router = useRouter();
  const params = useSearchParams();
  const bookable = trips.filter((t) => t.upcoming.some(isBookable));
  const initialTrip = bookable.find((t) => t.slug === params.get("voyage"));

  const [tripSlug, setTripSlug] = useState(initialTrip?.slug ?? "");
  const [sessionId, setSessionId] = useState(defaultSession(initialTrip, params.get("date")));
  const [travelers, setTravelers] = useState(1);
  const [method, setMethod] = useState<PaymentMethod>(offered[0]?.id ?? "mobile_money");
  const [chosenPlan, setPlan] = useState<PaymentPlan>("deposit");
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const trip = bookable.find((t) => t.slug === tripSlug);
  const session = trip?.upcoming.find((s) => s.id === sessionId);
  // Acompte et date limite : ceux du voyage s'il en a, sinon les réglages par défaut.
  const settings = settingsForTrip(defaults, trip);
  // Acompte proposé seulement si la date limite du solde n'est pas passée (sinon : totalité).
  const hasDeposit = session ? depositAllowed(session.startDate, session.endDate, settings) : settings.depositPercent < 100;
  const plan: PaymentPlan = hasDeposit ? chosenPlan : "full";
  const price = trip && session ? sessionPrice(trip, session) : 0;
  const total = price * travelers;
  const due = planAmount(total, plan, settings);
  const { fee, charged } = quote(due, method, settings);
  const overLimit = !!maxAmount && !!session && charged > maxAmount;

  function chooseTrip(slug: string) {
    setTripSlug(slug);
    setSessionId(defaultSession(bookable.find((t) => t.slug === slug)));
  }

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
        body: JSON.stringify({ ...data, tripSlug, sessionId, travelers, method, plan }),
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
      router.push(`/reserver/confirmation?ref=${json.reference}&voyage=${tripSlug}&date=${sessionId}&n=${travelers}&du=${json.charged}&demo=1`);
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
              <select value={tripSlug} onChange={(e) => chooseTrip(e.target.value)} className={field} {...describe("tripSlug")}>
                <option value="">Choisir un voyage</option>
                {bookable.map((t) => (
                  <option key={t.slug} value={t.slug}>
                    {t.title}, {t.country}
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
          {trip && (
            <div className="mt-6" role="radiogroup" aria-labelledby="date-label" {...describe("sessionId")}>
              <p id="date-label" className="font-medium">
                {trip.upcoming.length > 1 ? "Choisissez votre date" : "Date du voyage"}
              </p>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {trip.upcoming.map((s) => {
                  const open = isBookable(s);
                  const selected = s.id === sessionId;
                  return (
                    <label
                      key={s.id}
                      className={`rounded-2xl border-2 p-4 has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-flame ${
                        !open ? "cursor-not-allowed border-ink/5 bg-ink/[0.03] text-ink/45" : selected ? "cursor-pointer border-sky bg-sky/5" : "cursor-pointer border-ink/15 bg-white"
                      }`}
                    >
                      <input type="radio" name="sessionId" value={s.id} checked={selected} disabled={!open} onChange={() => setSessionId(s.id)} className="sr-only" />
                      <span className="block font-display text-lg font-bold">{sessionLabel(s)}</span>
                      <span className="text-sm text-ink/65">
                        {nightsLabel(sessionNights(s))}, {formatFcfa(sessionPrice(trip, s))} / pers.
                        {!open && ", complet"}
                        {open && s.seatsLeft !== undefined && s.seatsLeft <= 5 && `, plus que ${s.seatsLeft} ${s.seatsLeft > 1 ? "places" : "place"}`}
                      </span>
                    </label>
                  );
                })}
              </div>
              {err("sessionId")}
            </div>
          )}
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
          <div className="mt-4 space-y-5">
            {hasDeposit && (
              <div {...describe("plan")}>
                <p className="mb-2 font-medium">Je paie maintenant</p>
                <Segmented
                  name="plan"
                  label="Je paie maintenant"
                  value={plan}
                  onChange={setPlan}
                  options={[
                    { id: "deposit", label: `Un acompte de ${settings.depositPercent} %` },
                    { id: "full", label: "La totalité" },
                  ]}
                />
                <p className="mt-2 text-sm text-ink/65">
                  {plan === "deposit" ? "Votre place est bloquée tout de suite, le solde se règle avant le départ." : "Tout est réglé en une fois."}
                </p>
                {err("plan")}
              </div>
            )}
            {!hasDeposit && session && settings.depositPercent < 100 && (
              <p className="rounded-xl bg-sun/25 p-3 text-sm">Le départ est proche : le voyage se règle en une seule fois.</p>
            )}
            {offered.length > 1 ? (
              <div>
                <p className="mb-2 font-medium">Avec</p>
                <Segmented name="method" label="Moyen de paiement" value={method} onChange={setMethod} options={offered.map((m) => ({ id: m.id, label: m.label }))} />
                <p className="mt-2 text-sm text-ink/65">{offered.find((m) => m.id === method)?.hint}</p>
              </div>
            ) : (
              <p className="text-sm text-ink/65">
                Paiement par <strong className="text-ink">{offered[0]?.label}</strong> : {offered[0]?.hint}
              </p>
            )}
            {err("method")}
          </div>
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
              <p className="text-ink/70">{session ? sessionLabel(session) : "Choisissez une date"}</p>
              <dl className="mt-4 space-y-1 border-t border-ink/10 pt-4">
                <div className="flex justify-between gap-3">
                  <dt>
                    Total du voyage
                    {session && (
                      <span className="block text-sm text-ink/60">
                        {travelers} × {formatFcfa(price)}
                      </span>
                    )}
                  </dt>
                  <dd>{session ? formatFcfa(total) : "–"}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-ink/10 pt-3">
                  <dt className="font-semibold">À payer maintenant</dt>
                  <dd className="whitespace-nowrap font-display text-xl font-extrabold">{formatFcfa(session ? charged : 0)}</dd>
                </div>
                {session && (fee > 0 || due < total) && (
                  <p className="text-sm text-ink/60">
                    {fee > 0 && `Dont ${formatFcfa(fee)} de frais de paiement. `}
                    {due < total && `Puis ${formatFcfa(total - due)} avant le départ.`}
                  </p>
                )}
              </dl>
            </>
          ) : (
            <p className="text-ink/70">Choisissez un voyage et une date pour voir le total.</p>
          )}
          {overLimit && (
            <p className="mt-4 rounded-xl bg-sun/25 p-3 text-sm">
              Un paiement en ligne est limité à {formatFcfa(maxAmount!)}.{" "}
              {plan === "full" && hasDeposit ? "Choisissez l'acompte : le solde pourra se payer en plusieurs fois." : "Réduisez le nombre de voyageurs ou écrivez-nous sur WhatsApp."}
            </p>
          )}
          {formError && (
            <p role="alert" className="mt-4 rounded-xl bg-[#fde8e6] p-3 text-sm font-medium text-[#b42318]">
              {formError}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting || overLimit}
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
