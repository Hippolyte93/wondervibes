"use client";

import { SMALL_GROUP_MAX, budgetRanges, durations, groupTypes, guideOptions } from "@/lib/requests";
import { trips } from "@/lib/trips";
import { ChoiceCard, FieldError, RequestSent, SubmitRow, fieldClass, invalid, readForm, useRequestSubmit } from "./FormKit";

function collect(form: HTMLFormElement) {
  const d = readForm(form);
  const picked = [d.picked, d.otherDestination].filter(Boolean).join(", ");
  return { ...d, destinations: picked };
}

const guideHints: Record<string, string> = {
  "avec-guide": "Un guide vous accompagne pendant tout le séjour.",
  "sans-guide": "Vous voyagez librement, tout est réservé pour vous.",
  "a-voir": "On en parle ensemble.",
};

export function CustomTripForm() {
  const { errors, formError, submitting, sent, onSubmit } = useRequestSubmit("sur-mesure", collect);
  if (sent) return <RequestSent sent={sent} />;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-8 rounded-3xl bg-white p-6 shadow-xl shadow-ink/10 md:p-10">
      <fieldset {...invalid(errors, "groupType")}>
        <legend className="font-display text-xl font-bold text-ink">Vous voyagez…</legend>
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          {groupTypes.map((g) => (
            <ChoiceCard key={g.value} name="groupType" value={g.value} label={g.label} />
          ))}
        </div>
        <FieldError id="groupType" message={errors.groupType} />
      </fieldset>

      <div className="grid gap-5 md:grid-cols-3">
        <label className="block font-medium">
          Nombre de voyageurs
          <input name="people" type="number" min={1} max={SMALL_GROUP_MAX} defaultValue={2} inputMode="numeric" className={fieldClass} {...invalid(errors, "people")} />
          <FieldError id="people" message={errors.people} />
        </label>
        <label className="block font-medium">
          Période souhaitée
          <input name="period" className={fieldClass} placeholder="Ex. : vacances de Pâques, août 2027" />
        </label>
        <label className="block font-medium">
          Durée
          <select name="duration" defaultValue="" className={fieldClass} {...invalid(errors, "duration")}>
            <option value="">Je ne sais pas encore</option>
            {durations.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <FieldError id="duration" message={errors.duration} />
        </label>
      </div>

      <fieldset>
        <legend className="font-display text-xl font-bold text-ink">Où aimeriez-vous aller ?</legend>
        <p className="mt-1 text-ink/70">Cochez une ou plusieurs de nos destinations, ou proposez la vôtre.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {trips.map((t) => (
            <label key={t.slug} className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-ink/10 px-4 py-2.5 has-[:checked]:border-sky has-[:checked]:bg-sky/5">
              <input type="checkbox" name="picked" value={`${t.title} (${t.country})`} className="h-4 w-4 accent-sky" />
              <span>
                <span className="font-semibold">{t.title}</span> <span className="text-ink/60">{t.country}</span>
              </span>
            </label>
          ))}
        </div>
        <label className="mt-4 block font-medium">
          Une autre destination en tête ?
          <input name="otherDestination" className={fieldClass} placeholder="Ex. : Zanzibar, Dakar, Kribi…" />
        </label>
      </fieldset>

      <fieldset {...invalid(errors, "guide")}>
        <legend className="font-display text-xl font-bold text-ink">Votre formule</legend>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {guideOptions.map((g) => (
            <ChoiceCard key={g.value} name="guide" value={g.value} label={g.label} hint={guideHints[g.value]} />
          ))}
        </div>
        <FieldError id="guide" message={errors.guide} />
      </fieldset>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block font-medium">
          Budget indicatif <span className="font-normal text-ink/60">(facultatif)</span>
          <select name="budget" defaultValue="" className={fieldClass} {...invalid(errors, "budget")}>
            <option value="">Choisir…</option>
            {budgetRanges.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <FieldError id="budget" message={errors.budget} />
        </label>
        <label className="block font-medium md:row-span-2">
          Vos envies
          <textarea name="message" rows={5} className={fieldClass} placeholder="Anniversaire, lune de miel, plage, aventure, détente… Dites-nous ce qui rendrait ce voyage unique." />
        </label>
      </div>

      <div className="grid gap-5 border-t border-ink/10 pt-8 md:grid-cols-3">
        <label className="block font-medium">
          Votre nom
          <input name="name" autoComplete="name" className={fieldClass} {...invalid(errors, "name")} />
          <FieldError id="name" message={errors.name} />
        </label>
        <label className="block font-medium">
          Téléphone ou WhatsApp
          <input name="phone" type="tel" autoComplete="tel" className={fieldClass} placeholder="+228 …" {...invalid(errors, "phone")} />
          <FieldError id="phone" message={errors.phone} />
        </label>
        <label className="block font-medium">
          E-mail <span className="font-normal text-ink/60">(facultatif)</span>
          <input name="email" type="email" autoComplete="email" className={fieldClass} {...invalid(errors, "email")} />
          <FieldError id="email" message={errors.email} />
        </label>
      </div>

      <SubmitRow submitting={submitting} formError={formError} label="Envoyer ma demande" />
    </form>
  );
}
