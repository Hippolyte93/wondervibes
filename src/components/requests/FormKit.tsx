"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { WhatsAppIcon } from "@/components/WhatsAppButton";
import { requestSummary, type RequestKind } from "@/lib/requests";
import { site, whatsappLink } from "@/lib/site";

export const fieldClass = "mt-1.5 w-full rounded-xl border-2 border-ink/15 bg-white px-4 py-3 outline-none focus:border-sky aria-[invalid=true]:border-[#b42318]";

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-[#b42318]">
      {message}
    </p>
  );
}

/** Attributs d'accessibilité pour un champ, selon qu'il a une erreur ou non. */
export function invalid(errors: Record<string, string>, name: string) {
  return errors[name] ? { "aria-invalid": true, "aria-describedby": `${name}-error` } : {};
}

/** Bouton radio présenté en carte, utilisé pour les choix courts. */
export function ChoiceCard({ name, value, label, hint, defaultChecked, onSelect }: { name: string; value: string; label: string; hint?: string; defaultChecked?: boolean; onSelect?: (value: string) => void }) {
  return (
    <label className="flex cursor-pointer flex-col rounded-2xl border-2 border-ink/15 bg-white px-4 py-3 has-[:checked]:border-sky has-[:checked]:bg-sky/5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-sky">
      <span className="flex items-center gap-2 font-semibold">
        <input type="radio" name={name} value={value} defaultChecked={defaultChecked} onChange={onSelect && (() => onSelect(value))} className="accent-sky" />
        {label}
      </span>
      {hint && <span className="mt-1 pl-6 text-sm text-ink/65">{hint}</span>}
    </label>
  );
}

type Sent = { reference: string; stored: boolean; text: string };

export function useRequestSubmit(kind: RequestKind, collect: (form: HTMLFormElement) => Record<string, string>) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = collect(form);
    setSubmitting(true);
    setErrors({});
    setFormError("");
    try {
      const res = await fetch("/api/demandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, kind }),
      });
      const json = await res.json();
      if (res.status === 422) {
        setErrors(json.errors ?? {});
        const first = Object.keys(json.errors ?? {})[0];
        if (first) form.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
        return;
      }
      if (!res.ok) {
        setFormError(json.error ?? "La demande n'a pas pu être envoyée. Réessayez ou écrivez-nous sur WhatsApp.");
        return;
      }
      setSent({ reference: json.reference, stored: json.stored, text: requestSummary(kind, data, json.reference) });
      const box = form.closest("dialog");
      if (box) box.scrollTo({ top: 0, behavior: "smooth" });
      else form.closest("section")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setFormError("Connexion impossible. Vérifiez votre réseau et réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  return { errors, formError, submitting, sent, onSubmit };
}

export function RequestSent({ sent, children }: { sent: Sent; children?: ReactNode }) {
  return (
    <div role="status" className="rounded-3xl bg-white p-8 shadow-xl shadow-ink/10">
      <h3 className="text-3xl font-extrabold">{sent.stored ? "Demande bien reçue" : "Plus qu'une étape"}</h3>
      <p className="mt-3 text-lg text-ink/80">
        {sent.stored
          ? "Merci ! Notre équipe étudie votre projet et vous recontacte par téléphone ou WhatsApp pour construire la proposition avec vous."
          : "Envoyez-nous votre demande sur WhatsApp : le message est déjà rédigé, il suffit d'appuyer sur Envoyer."}
      </p>
      <p className="mt-2 text-ink/65">Référence de votre demande : <strong className="text-ink">{sent.reference}</strong></p>
      <div className="mt-6 flex flex-wrap gap-3">
        <a
          href={whatsappLink(sent.text)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-[#1fa855] px-6 py-3 font-semibold text-white hover:bg-[#178a45]"
        >
          <WhatsAppIcon className="h-5 w-5" /> {sent.stored ? "Compléter sur WhatsApp" : "Envoyer sur WhatsApp"}
        </a>
        <a
          href={`mailto:${site.email}?subject=${encodeURIComponent(`Demande ${sent.reference}`)}&body=${encodeURIComponent(sent.text)}`}
          className="rounded-full border-2 border-ink px-6 py-3 font-semibold hover:bg-ink hover:text-cream"
        >
          Envoyer par e-mail
        </a>
      </div>
      {children}
    </div>
  );
}

export function SubmitRow({ submitting, formError, label }: { submitting: boolean; formError: string; label: string }) {
  return (
    <div>
      {formError && <p role="alert" className="mb-3 font-medium text-[#b42318]">{formError}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="rounded-full bg-flame px-8 py-4 text-lg font-semibold text-white hover:bg-[#d94e00] disabled:opacity-60"
      >
        {submitting ? "Envoi en cours…" : label}
      </button>
    </div>
  );
}

/** Lit les champs du formulaire ; les cases cochées de même nom sont jointes par des virgules. */
export function readForm(form: HTMLFormElement) {
  const d = new FormData(form);
  const out: Record<string, string> = {};
  for (const key of new Set(d.keys())) out[key] = d.getAll(key).map(String).map((s) => s.trim()).filter(Boolean).join(", ");
  return out;
}
