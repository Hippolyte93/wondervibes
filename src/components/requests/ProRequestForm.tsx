"use client";

import { useState } from "react";
import { PRO_GROUP_MAX, durations, orgTypes, proActivities } from "@/lib/requests";
import { ChoiceCard, FieldError, RequestSent, SubmitRow, fieldClass, invalid, readForm, useRequestSubmit } from "./FormKit";

export function ProRequestForm() {
  const { errors, formError, submitting, sent, onSubmit } = useRequestSubmit("entreprise-ecole", readForm);
  const [orgType, setOrgType] = useState("entreprise");
  if (sent) return <RequestSent sent={sent} />;

  const isSchool = orgType === "ecole";

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-8 rounded-3xl bg-white p-6 shadow-xl shadow-ink/10 md:p-10">
      <fieldset {...invalid(errors, "orgType")}>
        <legend className="font-display text-xl font-bold text-ink">Vous représentez…</legend>
        <div className="mt-3 grid grid-cols-2 gap-3 md:max-w-md">
          {orgTypes.map((o) => (
            <ChoiceCard key={o.value} name="orgType" value={o.value} label={o.label} defaultChecked={o.value === "entreprise"} onSelect={setOrgType} />
          ))}
        </div>
        <FieldError id="orgType" message={errors.orgType} />
      </fieldset>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block font-medium">
          {isSchool ? "Nom de l'école" : "Nom de l'entreprise"}
          <input name="orgName" autoComplete="organization" className={fieldClass} {...invalid(errors, "orgName")} />
          <FieldError id="orgName" message={errors.orgName} />
        </label>
        <label className="block font-medium">
          Type de sortie
          <select key={orgType} name="activity" defaultValue="" className={fieldClass} {...invalid(errors, "activity")}>
            <option value="" disabled>Choisir…</option>
            {(proActivities[orgType] ?? []).map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
          <FieldError id="activity" message={errors.activity} />
        </label>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        <label className="block font-medium">
          {isSchool ? "Nombre d'élèves et d'accompagnateurs" : "Nombre de participants"}
          <input name="people" type="number" min={1} max={PRO_GROUP_MAX} inputMode="numeric" className={fieldClass} placeholder="Environ…" {...invalid(errors, "people")} />
          <FieldError id="people" message={errors.people} />
        </label>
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
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <label className="block font-medium">
          Destination ou idée <span className="font-normal text-ink/60">(facultatif)</span>
          <input name="destinations" className={fieldClass} placeholder="Ex. : Akosombo, une plage proche de Lomé…" />
        </label>
        <label className="block font-medium md:row-span-2">
          Précisions
          <textarea name="message" rows={5} className={fieldClass} placeholder={isSchool ? "Niveau des élèves, objectifs pédagogiques, budget par élève…" : "Objectif de la sortie, budget, activités souhaitées…"} />
        </label>
      </div>

      <div className="grid gap-5 border-t border-ink/10 pt-8 md:grid-cols-2">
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

      <SubmitRow submitting={submitting} formError={formError} label="Demander un devis" />
    </form>
  );
}
