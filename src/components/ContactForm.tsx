"use client";

import { useState, type FormEvent } from "react";
import { site, whatsappLink } from "@/lib/site";

const field = "mt-1.5 w-full rounded-xl border-2 border-ink/15 bg-white px-4 py-3 outline-none focus:border-sky";

export function ContactForm() {
  const [error, setError] = useState("");

  function compose(form: HTMLFormElement) {
    const d = new FormData(form);
    const name = String(d.get("name") ?? "").trim();
    const message = String(d.get("message") ?? "").trim();
    if (!name || !message) {
      setError("Indiquez votre nom et votre message.");
      return null;
    }
    setError("");
    return { name, message, text: `Bonjour, je suis ${name}. ${message}` };
  }

  function sendWhatsApp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const m = compose(e.currentTarget);
    if (m) window.open(whatsappLink(m.text), "_blank", "noopener");
  }

  function sendEmail(form: HTMLFormElement | null) {
    if (!form) return;
    const m = compose(form);
    if (m) window.location.href = `mailto:${site.email}?subject=${encodeURIComponent(`Demande de ${m.name}`)}&body=${encodeURIComponent(m.message)}`;
  }

  return (
    <form onSubmit={sendWhatsApp} noValidate className="space-y-4" id="contact-form">
      <label className="block font-medium">
        Votre nom
        <input name="name" autoComplete="name" className={field} />
      </label>
      <label className="block font-medium">
        Votre message
        <textarea name="message" rows={5} className={field} placeholder="Le voyage qui vous intéresse, le nombre de personnes, vos questions…" />
      </label>
      {error && <p role="alert" className="text-sm font-medium text-[#b42318]">{error}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="rounded-full bg-[#1fa855] px-6 py-3 font-semibold text-white hover:bg-[#178a45]">
          Envoyer sur WhatsApp
        </button>
        <button
          type="button"
          onClick={(e) => sendEmail(e.currentTarget.form)}
          className="rounded-full border-2 border-ink px-6 py-3 font-semibold hover:bg-ink hover:text-cream"
        >
          Envoyer par e-mail
        </button>
      </div>
    </form>
  );
}
