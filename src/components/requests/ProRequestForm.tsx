"use client";

import { useState } from "react";
import { PRO_GROUP_MAX, durations, orgTypes, proActivities } from "@/lib/requests";
import { ChoiceTile, FieldError, Stepper, Wizard, fieldClass, invalid, isEmail, isPhone, readForm, type WizardStep } from "./FormKit";

/** Valeur de la liste déroulante qui ouvre le champ libre. */
const OTHER = "autre";

/** La destination choisie dans la liste, ou celle écrite librement. */
function collect(form: HTMLFormElement) {
  const d = readForm(form);
  const destinations = d.destinationChoice === OTHER ? d.otherDestination : d.destinationChoice;
  return { ...d, destinations: destinations ?? "" };
}

const orgHints: Record<string, string> = {
  entreprise: "Team building, séminaire, récompense, fin d'année.",
  ecole: "Sortie pédagogique, voyage de fin d'année, excursion.",
};

const activityHints: Record<string, string> = {
  "team-building": "Activités en équipe, au bord de l'eau ou en pleine nature.",
  seminaire: "Un hôtel au calme, une salle et des moments de détente.",
  incentive: "Une escapade pour remercier vos meilleurs éléments.",
  "fin-annee": "Une parenthèse festive pour clôturer l'année.",
  pedagogique: "Sites historiques, parcs, visites culturelles.",
  decouverte: "Une journée de découverte, transport compris.",
  autre: "Décrivez-nous votre idée à l'étape suivante.",
};

export function ProRequestForm({ destinations }: { destinations: { title: string; country: string }[] }) {
  const [orgType, setOrgType] = useState("entreprise");
  const [choice, setChoice] = useState("");
  const isSchool = orgType === "ecole";

  const steps: WizardStep[] = [
    {
      label: "Qui",
      title: "Vous organisez pour…",
      fields: ["orgType", "orgName"],
      check: (d) => ({
        ...(!d.orgType && { orgType: "Précisez s'il s'agit d'une entreprise ou d'une école." }),
        ...(!d.orgName && { orgName: "Indiquez le nom de votre structure." }),
      }),
      content: (errors) => (
        <div className="space-y-8">
          <div role="radiogroup" aria-label="Type de structure" {...invalid(errors, "orgType")}>
            <div className="grid gap-3 sm:grid-cols-2">
              {orgTypes.map((o) => (
                <ChoiceTile
                  key={o.value}
                  name="orgType"
                  value={o.value}
                  label={o.label}
                  hint={orgHints[o.value]}
                  defaultChecked={o.value === "entreprise"}
                  onSelect={setOrgType}
                />
              ))}
            </div>
            <FieldError id="orgType" message={errors.orgType} />
          </div>
          <label className="block font-medium sm:max-w-md">
            {isSchool ? "Nom de l'école" : "Nom de l'entreprise"}
            <input name="orgName" autoComplete="organization" className={fieldClass} {...invalid(errors, "orgName")} />
            <FieldError id="orgName" message={errors.orgName} />
          </label>
        </div>
      ),
    },
    {
      label: "Quoi",
      title: "Quel type de sortie ?",
      fields: ["activity", "people"],
      check: (d) => ({
        ...(!d.activity && { activity: "Choisissez le type de sortie." }),
        ...(!(Number(d.people) >= 1 && Number(d.people) <= PRO_GROUP_MAX) && {
          people: "Indiquez le nombre approximatif de participants.",
        }),
      }),
      content: (errors) => (
        <div className="space-y-8">
          <div key={orgType} role="radiogroup" aria-label="Type de sortie" {...invalid(errors, "activity")}>
            <div className="grid gap-3 sm:grid-cols-2">
              {(proActivities[orgType] ?? []).map((o) => (
                <ChoiceTile key={o.value} name="activity" value={o.value} label={o.label} hint={activityHints[o.value]} />
              ))}
            </div>
            <FieldError id="activity" message={errors.activity} />
          </div>
          <Stepper
            name="people"
            label={isSchool ? "Combien d'élèves et d'accompagnateurs ?" : "Combien de participants ?"}
            min={1}
            max={PRO_GROUP_MAX}
            placeholder="Env."
            errors={errors}
          />
        </div>
      ),
    },
    {
      label: "Quand",
      title: "Quand, et où ?",
      fields: ["period", "duration", "destinationChoice", "otherDestination", "message"],
      content: (errors) => (
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block font-medium">
            Période souhaitée
            <input name="period" className={fieldClass} placeholder="Ex. : fin juin 2027" />
          </label>
          <label className="block font-medium">
            Durée
            <select name="duration" defaultValue="" className={fieldClass} {...invalid(errors, "duration")}>
              <option value="">À définir</option>
              {durations.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <FieldError id="duration" message={errors.duration} />
          </label>
          <label className="block font-medium sm:col-span-2">
            Destination <span className="font-normal text-ink/60">(facultatif)</span>
            <select name="destinationChoice" value={choice} onChange={(e) => setChoice(e.target.value)} className={fieldClass}>
              <option value="">Pas encore d&apos;idée, conseillez-nous</option>
              <optgroup label="Nos destinations">
                {destinations.map((t) => (
                  <option key={t.title} value={`${t.title} (${t.country})`}>
                    {t.title}, {t.country}
                  </option>
                ))}
              </optgroup>
              <option value={OTHER}>Une autre destination…</option>
            </select>
          </label>
          {choice === OTHER && (
            <label className="block font-medium sm:col-span-2">
              Quelle destination ?
              <input name="otherDestination" className={fieldClass} placeholder="Ex. : Kribi, Dakar, une plage proche de Lomé…" autoFocus />
            </label>
          )}
          <label className="block font-medium sm:col-span-2">
            Précisions
            <textarea
              name="message"
              rows={4}
              className={fieldClass}
              placeholder={isSchool ? "Niveau des élèves, objectifs pédagogiques, budget par élève…" : "Objectif de la sortie, budget, activités souhaitées…"}
            />
          </label>
        </div>
      ),
    },
    {
      label: "Vous",
      title: "Comment vous joindre ?",
      hint: "Nous revenons vers vous avec une proposition de package et un tarif par participant.",
      fields: ["name", "role", "phone", "email"],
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
            Votre fonction <span className="font-normal text-ink/60">(facultatif)</span>
            <input name="role" autoComplete="organization-title" className={fieldClass} placeholder={isSchool ? "Ex. : directeur, enseignante" : "Ex. : responsable RH"} />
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
      ),
    },
  ];

  return <Wizard kind="entreprise-ecole" collect={collect} steps={steps} submitLabel="Demander un devis" />;
}
