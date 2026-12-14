"use client";

import { SMALL_GROUP_MAX, budgetRanges, durations, groupTypes, guideOptions } from "@/lib/requests";
import { ChoiceTile, FieldError, PhotoTile, Stepper, Wizard, fieldClass, invalid, isEmail, isPhone, readForm, type WizardStep } from "./FormKit";

function collect(form: HTMLFormElement) {
  const d = readForm(form);
  const picked = [d.picked, d.otherDestination].filter(Boolean).join(", ");
  return { ...d, destinations: picked };
}

const groupHints: Record<string, string> = {
  famille: "Grands et petits, à un rythme qui convient à tous.",
  amis: "Activités, sorties et bonnes adresses pour votre bande.",
  couple: "Lune de miel, anniversaire ou escapade à deux.",
  autre: "Collègues, association, cousins… dites-nous tout.",
};

const guideHints: Record<string, string> = {
  "avec-guide": "Un guide vous accompagne pendant tout le séjour.",
  "sans-guide": "Vous voyagez librement, tout est réservé pour vous.",
  "a-voir": "On en parle ensemble.",
};

/** Destination proposée à l'étape « Où » (voyages du catalogue). */
export type Destination = { title: string; country: string; photo: string };

const buildSteps = (destinations: Destination[]): WizardStep[] => [
  {
    label: "Qui",
    title: "Avec qui partez-vous ?",
    fields: ["groupType", "people"],
    check: (d) => ({
      ...(!d.groupType && { groupType: "Choisissez avec qui vous voyagez." }),
      ...(!(Number(d.people) >= 1 && Number(d.people) <= SMALL_GROUP_MAX) && {
        people: `Indiquez entre 1 et ${SMALL_GROUP_MAX} voyageurs. Au-delà, écrivez-nous sur WhatsApp.`,
      }),
    }),
    content: (errors) => (
      <div className="space-y-8">
        <div role="radiogroup" aria-label="Vous voyagez" {...invalid(errors, "groupType")}>
          <div className="grid gap-3 sm:grid-cols-2">
            {groupTypes.map((g) => (
              <ChoiceTile key={g.value} name="groupType" value={g.value} label={g.label} hint={groupHints[g.value]} />
            ))}
          </div>
          <FieldError id="groupType" message={errors.groupType} />
        </div>
        <Stepper name="people" label="Combien de voyageurs ?" min={1} max={SMALL_GROUP_MAX} defaultValue={2} errors={errors} />
      </div>
    ),
  },
  {
    label: "Où",
    title: "Où rêvez-vous d'aller ?",
    hint: "Choisissez une ou plusieurs destinations, ou proposez la vôtre.",
    fields: ["destinations"],
    content: () => (
      <div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
          {destinations.map((t) => (
            <PhotoTile key={t.title} name="picked" value={`${t.title} (${t.country})`} label={t.title} sub={t.country} photo={t.photo} />
          ))}
        </div>
        <label className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1 font-semibold">
          Une autre idée ?
          <input
            name="otherDestination"
            className="min-w-56 flex-1 border-0 border-b-2 border-ink/20 bg-transparent px-1 py-2.5 font-normal outline-none focus:border-sky"
            placeholder="Dakar, Kribi, Marrakech…"
          />
        </label>
      </div>
    ),
  },
  {
    label: "Quand",
    title: "Quand, et comment ?",
    fields: ["period", "duration", "guide", "budget"],
    check: (d): Record<string, string> => (d.guide ? {} : { guide: "Choisissez une formule." }),
    content: (errors) => (
      <div className="space-y-8">
        <div className="grid gap-5 sm:grid-cols-2">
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
        <div role="radiogroup" aria-labelledby="sm-formule" {...invalid(errors, "guide")}>
          <p id="sm-formule" className="font-medium">Votre formule</p>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            {guideOptions.map((g) => (
              <ChoiceTile key={g.value} name="guide" value={g.value} label={g.label} hint={guideHints[g.value]} />
            ))}
          </div>
          <FieldError id="guide" message={errors.guide} />
        </div>
        <label className="block font-medium sm:max-w-md">
          Budget indicatif <span className="font-normal text-ink/60">(facultatif)</span>
          <select name="budget" defaultValue="" className={fieldClass} {...invalid(errors, "budget")}>
            <option value="">Choisir…</option>
            {budgetRanges.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <FieldError id="budget" message={errors.budget} />
        </label>
      </div>
    ),
  },
  {
    label: "Vous",
    title: "Comment vous joindre ?",
    hint: "Nous vous recontactons pour construire le programme avec vous.",
    fields: ["name", "phone", "email", "message"],
    check: (d) => ({
      ...(!d.name && { name: "Indiquez votre nom." }),
      ...(!isPhone(d.phone) && { phone: "Indiquez un numéro de téléphone ou WhatsApp valide." }),
      ...(!isEmail(d.email) && { email: "Cette adresse e-mail n'est pas valide." }),
    }),
    content: (errors) => (
      <div className="grid gap-5 sm:grid-cols-2">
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
        <label className="block font-medium sm:col-span-2">
          Vos envies
          <textarea
            name="message"
            rows={4}
            className={fieldClass}
            placeholder="Anniversaire, lune de miel, plage, aventure, détente… Dites-nous ce qui rendrait ce voyage unique."
          />
        </label>
      </div>
    ),
  },
];

export function CustomTripForm({ destinations }: { destinations: Destination[] }) {
  return <Wizard kind="sur-mesure" collect={collect} steps={buildSteps(destinations)} submitLabel="Envoyer ma demande" />;
}
