"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { WhatsAppIcon } from "@/components/WhatsAppButton";
import { requestSummary, type RequestKind } from "@/lib/requests";
import { site, whatsappLink } from "@/lib/site";

export type Errors = Record<string, string>;

export const fieldClass =
  "mt-1.5 w-full rounded-xl border-2 border-ink/15 bg-white px-4 py-3 outline-none focus:border-sky aria-[invalid=true]:border-[#b42318]";

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={`${id}-error`} className="mt-2 text-sm font-medium text-[#b42318]">
      {message}
    </p>
  );
}

/** Attributs d'accessibilité pour un champ, selon qu'il a une erreur ou non. */
export function invalid(errors: Errors, name: string) {
  return errors[name] ? { "aria-invalid": true, "aria-describedby": `${name}-error` } : {};
}

const tileFocus = "has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky";

/** Grande carte de choix (bouton radio), utilisée pour les questions à réponse unique. */
export function ChoiceTile({
  name,
  value,
  label,
  hint,
  defaultChecked,
  onSelect,
}: {
  name: string;
  value: string;
  label: string;
  hint?: string;
  defaultChecked?: boolean;
  onSelect?: (value: string) => void;
}) {
  return (
    <label
      className={`group relative flex cursor-pointer flex-col rounded-2xl border-2 border-ink/10 bg-white px-5 py-4 transition-colors hover:border-sky/50 has-[:checked]:border-flame has-[:checked]:bg-flame/5 ${tileFocus}`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        onChange={onSelect && (() => onSelect(value))}
        className="sr-only"
      />
      <span className="font-display text-xl font-bold text-ink">{label}</span>
      {hint && <span className="mt-1 text-ink/65">{hint}</span>}
      <Check />
    </label>
  );
}

/** Carte photo cochable (plusieurs choix possibles), pour les destinations. */
export function PhotoTile({ name, value, label, sub, photo }: { name: string; value: string; label: string; sub?: string; photo: string }) {
  return (
    <label
      className={`group relative block h-32 cursor-pointer overflow-hidden rounded-2xl outline-3 outline-offset-3 outline-transparent has-[:checked]:outline-flame md:h-36 ${tileFocus}`}
    >
      <input type="checkbox" name={name} value={value} className="sr-only" />
      <Image src={photo} alt="" fill sizes="(min-width: 768px) 15rem, 50vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
      <span aria-hidden="true" className="absolute inset-0 bg-linear-to-b from-transparent from-35% to-ink/80" />
      <span className="absolute inset-x-3.5 bottom-2.5 text-white">
        <span className="block font-display text-base leading-tight font-bold md:text-lg">{label}</span>
        {sub && <span className="text-sm text-white/85">{sub}</span>}
      </span>
      <Check />
    </label>
  );
}

function Check() {
  return (
    <span
      aria-hidden="true"
      className="absolute top-2.5 right-2.5 hidden h-7 w-7 place-items-center rounded-full bg-flame text-white group-has-[:checked]:grid"
    >
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor">
        <path d="M8 14.6L3.4 10l1.4-1.4L8 11.8l7.2-7.2 1.4 1.4z" />
      </svg>
    </span>
  );
}

/** Champ nombre avec boutons − et +. */
export function Stepper({ name, label, min, max, defaultValue, errors, placeholder }: { name: string; label: string; min: number; max: number; defaultValue?: number; errors: Errors; placeholder?: string }) {
  const ref = useRef<HTMLInputElement>(null);
  const bump = (up: boolean) => {
    const el = ref.current;
    if (!el) return;
    if (!el.value) el.value = String(min);
    else if (up) el.stepUp();
    else el.stepDown();
  };
  const round = "grid h-12 w-12 shrink-0 place-items-center rounded-full border-2 border-sky text-2xl font-bold text-sky hover:bg-sky hover:text-white";
  return (
    <div>
      <label htmlFor={name} className="font-medium">{label}</label>
      <div className="mt-2 flex items-center gap-3">
        <button type="button" className={round} onClick={() => bump(false)} aria-label="Un de moins">−</button>
        <input
          ref={ref}
          id={name}
          name={name}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          defaultValue={defaultValue}
          placeholder={placeholder}
          className="w-28 rounded-xl border-2 border-ink/15 bg-white px-3 py-2.5 text-center font-display text-2xl font-bold outline-none focus:border-sky aria-[invalid=true]:border-[#b42318]"
          {...invalid(errors, name)}
        />
        <button type="button" className={round} onClick={() => bump(true)} aria-label="Un de plus">+</button>
      </div>
      <FieldError id={name} message={errors[name]} />
    </div>
  );
}

type Sent = { reference: string; stored: boolean; text: string };

/** Envoie la demande à l'API. Renvoie les erreurs de champ du serveur, ou null. */
function useRequestSubmit(kind: RequestKind, collect: (form: HTMLFormElement) => Record<string, string>) {
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState<Sent | null>(null);

  async function submit(form: HTMLFormElement): Promise<Errors | null> {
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
        return json.errors ?? {};
      }
      if (!res.ok) {
        setFormError(json.error ?? "La demande n'a pas pu être envoyée. Réessayez ou écrivez-nous sur WhatsApp.");
        return null;
      }
      setSent({ reference: json.reference, stored: json.stored, text: requestSummary(kind, data, json.reference) });
      return null;
    } catch {
      setFormError("Connexion impossible. Vérifiez votre réseau et réessayez.");
      return null;
    } finally {
      setSubmitting(false);
    }
  }

  return { errors, setErrors, formError, submitting, sent, submit };
}

export type WizardStep = {
  /** Nom court affiché sur le chemin de vol (Qui, Où, Quand…). */
  label: string;
  /** La question posée à cette étape. */
  title: string;
  hint?: string;
  /** Champs de l'étape, pour y revenir si le serveur signale une erreur. */
  fields: string[];
  /** Vérification avant de passer à l'étape suivante. */
  check?: (d: Record<string, string>) => Errors;
  content: (errors: Errors) => ReactNode;
};

/** Le petit avion avance sur un trait pointillé, d'une étape à l'autre. */
function FlightPath({ labels, current, onGo }: { labels: string[]; current: number; onGo: (i: number) => void }) {
  return (
    <ol className="flex items-start pr-12" aria-label="Étapes de la demande">
      {labels.map((label, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={label} className="flex flex-1 items-start last:flex-none">
            <button
              type="button"
              disabled={!done}
              onClick={() => onGo(i)}
              aria-current={now ? "step" : undefined}
              className={`flex w-14 flex-col items-center gap-1.5 text-sm font-semibold ${done || now ? "text-sky" : "text-ink/45"} ${done ? "cursor-pointer hover:text-sky-deep" : ""}`}
            >
              <span
                aria-hidden="true"
                className={`rounded-full border-[3px] ${now ? "h-6 w-6 border-flame bg-sun" : done ? "mt-0.5 h-5 w-5 border-sky bg-sky" : "mt-0.5 h-5 w-5 border-sky/40 bg-cream"}`}
              />
              {label}
              {done && <span className="sr-only">(terminée, revenir à cette étape)</span>}
            </button>
            {i < labels.length - 1 && (
              <span aria-hidden="true" className={`relative mx-[-0.85rem] mt-3 flex-1 border-t-[3px] border-dashed ${done ? "border-sky" : "border-sky/30"}`}>
                {now && (
                  <svg viewBox="0 0 24 24" className="absolute -top-[0.8rem] left-1/3 h-5 w-5 rotate-90 text-flame" fill="currentColor">
                    <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 00-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
                  </svg>
                )}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Formulaire en plusieurs étapes, une question par écran. */
export function Wizard({
  kind,
  collect,
  steps,
  submitLabel,
}: {
  kind: RequestKind;
  collect: (form: HTMLFormElement) => Record<string, string>;
  steps: WizardStep[];
  submitLabel: string;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const moved = useRef(false);
  const [step, setStep] = useState(0);
  const { errors, setErrors, formError, submitting, sent, submit } = useRequestSubmit(kind, collect);
  const last = step === steps.length - 1;

  // Après un changement d'étape : on remonte en haut et on place le focus sur la question.
  useEffect(() => {
    if (!moved.current) return;
    const form = formRef.current;
    form?.closest("[data-scroll]")?.scrollTo({ top: 0, behavior: "smooth" });
    form?.querySelector<HTMLElement>(`#${kind}-q-${step}`)?.focus();
  }, [step, kind]);

  function go(i: number) {
    moved.current = true;
    setErrors({});
    setStep(i);
  }

  function focusFirst(errs: Errors) {
    const first = Object.keys(errs)[0];
    if (first) formRef.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
  }

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const errs = steps[step].check?.(collect(form)) ?? {};
    setErrors(errs);
    if (Object.keys(errs).length) return focusFirst(errs);
    if (!last) return go(step + 1);
    const server = await submit(form);
    if (server) {
      const i = steps.findIndex((s) => s.fields.some((f) => server[f]));
      if (i >= 0 && i !== step) {
        moved.current = true;
        setStep(i);
      } else focusFirst(server);
    }
  }

  if (sent) return <RequestSent sent={sent} />;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex min-h-full flex-col">
      <FlightPath labels={steps.map((s) => s.label)} current={step} onGo={go} />
      {steps.map((s, i) => (
        <section key={s.label} hidden={i !== step} aria-labelledby={`${kind}-q-${i}`} className="mt-8 md:mt-10">
          <h3 id={`${kind}-q-${i}`} tabIndex={-1} className="text-3xl font-extrabold outline-none md:text-5xl">
            {s.title}
          </h3>
          {s.hint && <p className="mt-2 text-lg text-ink/70">{s.hint}</p>}
          <div className="mt-7">{s.content(errors)}</div>
        </section>
      ))}
      <div className="sticky bottom-0 mt-auto -mx-1 flex flex-wrap items-center justify-between gap-3 bg-cream px-1 pt-6 pb-5 md:pt-8 md:pb-8">
        {step > 0 ? (
          <button type="button" onClick={() => go(step - 1)} className="rounded-full py-3 pr-4 font-semibold hover:text-sky">
            ← Retour
          </button>
        ) : (
          <span className="text-sm text-ink/55">Étape 1 sur {steps.length}</span>
        )}
        {formError && <p role="alert" className="order-first w-full font-medium text-[#b42318]">{formError}</p>}
        <button
          type="submit"
          disabled={submitting}
          className="rounded-full bg-flame px-8 py-3.5 text-lg font-semibold text-white hover:bg-[#d94e00] disabled:opacity-60"
        >
          {last ? (submitting ? "Envoi en cours…" : submitLabel) : "Continuer"}
        </button>
      </div>
    </form>
  );
}

export function RequestSent({ sent }: { sent: Sent }) {
  return (
    <div role="status" className="py-6 md:py-10">
      <p className="font-script text-3xl text-flame">Bon voyage !</p>
      <h3 className="mt-1 text-4xl font-extrabold md:text-5xl">{sent.stored ? "Demande bien reçue" : "Plus qu'une étape"}</h3>
      <p className="mt-4 max-w-xl text-lg text-ink/80">
        {sent.stored
          ? "Merci ! Notre équipe étudie votre projet et vous recontacte par téléphone ou WhatsApp pour construire la proposition avec vous."
          : "Envoyez-nous votre demande sur WhatsApp : le message est déjà rédigé, il suffit d'appuyer sur Envoyer."}
      </p>
      <p className="mt-2 text-ink/65">
        Référence de votre demande : <strong className="text-ink">{sent.reference}</strong>
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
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

export const isPhone = (v?: string) => (v ?? "").replace(/\D/g, "").length >= 8;
export const isEmail = (v?: string) => !v || /^\S+@\S+\.\S+$/.test(v);
