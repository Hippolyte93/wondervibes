"use client";

import { keepValues } from "../_components/keepValues";
import { useActionState, useState, type ReactNode } from "react";
import { prepareUpload, saveTrip, type FormState } from "../actions";
import type { TripRow } from "@/lib/catalog";
import { btnGhost, btnPrimary, inputClass } from "../_components/ui";

function Field({ label, hint, error, name, children }: { label: string; hint?: string; error?: string; name: string; children: ReactNode }) {
  return (
    <label className="block text-sm font-semibold" htmlFor={name}>
      {label}
      {hint && <span className="ml-1 font-normal text-ink/55">· {hint}</span>}
      {children}
      {error && (
        <span id={`${name}-error`} className="mt-1 block font-medium text-[#b42318]">
          {error}
        </span>
      )}
    </label>
  );
}

async function upload(slug: string, file: File): Promise<string> {
  const prep = await prepareUpload(slug, file.name);
  if ("error" in prep) throw new Error(prep.error);
  const res = await fetch(prep.signedUrl!, { method: "PUT", body: file, headers: { "content-type": file.type || "image/jpeg", "x-upsert": "true" } });
  if (!res.ok) throw new Error("L’envoi de la photo a échoué.");
  return prep.publicUrl!;
}

function ImageField({ name, label, hint, slug, initial }: { name: string; label: string; hint: string; slug: string; initial: string | null }) {
  const [url, setUrl] = useState(initial ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="text-sm">
      <p className="font-semibold">
        {label} <span className="font-normal text-ink/55">· {hint}</span>
      </p>
      <input type="hidden" name={name} value={url} />
      <div className="mt-1 flex items-center gap-4 rounded-xl border border-dashed border-ink/25 bg-white p-3">
        <div className="size-20 shrink-0 overflow-hidden rounded-lg bg-sand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url && <img src={url} alt="" className="size-full object-cover" />}
        </div>
        <div className="space-y-2">
          <label className={`${btnGhost} cursor-pointer text-sm`}>
            {busy ? "Envoi…" : url ? "Changer la photo" : "Choisir une photo"}
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setBusy(true);
                setError("");
                try {
                  setUrl(await upload(slug, file));
                } catch (err) {
                  setError((err as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          {url && (
            <button type="button" onClick={() => setUrl("")} className="block text-xs font-semibold text-ink/60 hover:text-[#b42318]">
              Retirer
            </button>
          )}
          {error && <p className="text-xs font-medium text-[#b42318]">{error}</p>}
        </div>
      </div>
    </div>
  );
}

function GalleryField({ slug, initial }: { slug: string; initial: string[] }) {
  const [urls, setUrls] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="text-sm">
      <p className="font-semibold">
        Galerie <span className="font-normal text-ink/55">· photos affichées sur la fiche du voyage</span>
      </p>
      <input type="hidden" name="gallery" value={urls.join("\n")} />
      <div className="mt-1 flex flex-wrap gap-3 rounded-xl border border-dashed border-ink/25 bg-white p-3">
        {urls.map((u) => (
          <div key={u} className="relative size-20 overflow-hidden rounded-lg bg-sand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="size-full object-cover" />
            <button
              type="button"
              aria-label="Retirer cette photo"
              onClick={() => setUrls(urls.filter((x) => x !== u))}
              className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-white/90 text-xs font-bold text-ink hover:text-[#b42318]"
            >
              ✕
            </button>
          </div>
        ))}
        <label className="grid size-20 cursor-pointer place-items-center rounded-lg border border-ink/15 text-center text-xs font-semibold text-ink/60 hover:border-sky hover:text-sky">
          {busy ? "Envoi…" : "+ Ajouter"}
          <input
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            disabled={busy}
            onChange={async (e) => {
              const files = Array.from(e.target.files ?? []);
              if (!files.length) return;
              setBusy(true);
              setError("");
              try {
                const added: string[] = [];
                for (const f of files) added.push(await upload(slug, f));
                setUrls((prev) => [...prev, ...added]);
              } catch (err) {
                setError((err as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
      </div>
      {error && <p className="mt-1 text-xs font-medium text-[#b42318]">{error}</p>}
    </div>
  );
}

export function TripForm({ trip }: { trip?: TripRow }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveTrip, undefined);
  const [title, setTitle] = useState(trip?.title ?? "");
  const e = state?.errors ?? {};
  const slug = trip?.slug ?? (title || "nouveau-voyage");
  const aria = (n: string) => (e[n] ? { "aria-invalid": true, "aria-describedby": `${n}-error` } : {});

  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-6">
      {trip && <input type="hidden" name="original_slug" value={trip.slug} />}
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-4 rounded-2xl border border-ink/10 bg-white p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nom du voyage" name="title" error={e.title}>
              <input id="title" name="title" value={title} onChange={(ev) => setTitle(ev.target.value)} required className={inputClass} {...aria("title")} />
            </Field>
            <Field label="Pays" name="country" error={e.country}>
              <input id="country" name="country" defaultValue={trip?.country} required className={inputClass} {...aria("country")} />
            </Field>
          </div>
          <Field label="Prix par personne (FCFA)" hint="chaque date peut avoir son propre prix" name="price" error={e.price}>
            <input id="price" name="price" inputMode="numeric" defaultValue={trip?.price_fcfa} placeholder="250000" required className={`${inputClass} sm:max-w-60`} {...aria("price")} />
          </Field>
          <Field label="Présentation" hint="deux ou trois phrases" name="pitch">
            <textarea id="pitch" name="pitch" rows={3} defaultValue={trip?.pitch} className={inputClass} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Ce qui est inclus" hint="une ligne par élément" name="included">
              <textarea id="included" name="included" rows={6} defaultValue={trip?.included.join("\n")} className={inputClass} />
            </Field>
            <Field label="Au programme" hint="une ligne par activité" name="programme">
              <textarea id="programme" name="programme" rows={6} defaultValue={trip?.programme.join("\n")} className={inputClass} />
            </Field>
          </div>
          <Field label="Remarque" hint="facultatif, ex. supplément jetski" name="note">
            <input id="note" name="note" defaultValue={trip?.note ?? ""} className={inputClass} />
          </Field>
        </div>

        <div className="space-y-4 rounded-2xl border border-ink/10 bg-white p-5">
          <ImageField name="cover_url" label="Photo principale" hint="format paysage" slug={slug} initial={trip?.cover_url ?? null} />
          <ImageField name="poster_url" label="Affiche" hint="l’affiche Instagram" slug={slug} initial={trip?.poster_url ?? null} />
          <GalleryField slug={slug} initial={trip?.gallery ?? []} />
          <details className="text-sm">
            <summary className="cursor-pointer font-semibold">Position sur le globe (facultatif)</summary>
            <p className="mt-1 text-ink/60">Latitude et longitude de la destination, ex. 5.6 et -0.19 pour Accra. Vous les trouvez sur Google Maps (clic droit sur le lieu).</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <input name="lat" aria-label="Latitude" placeholder="Latitude" defaultValue={trip?.lat ?? ""} className={inputClass} />
              <input name="lon" aria-label="Longitude" placeholder="Longitude" defaultValue={trip?.lon ?? ""} className={inputClass} />
            </div>
            {e.lat && <p className="mt-1 font-medium text-[#b42318]">{e.lat}</p>}
          </details>
          <label className="flex items-start gap-3 rounded-xl bg-sky/5 p-3 text-sm">
            <input type="checkbox" name="published" defaultChecked={trip?.published ?? true} className="mt-0.5 size-4 accent-sky" />
            <span>
              <strong>Visible sur le site</strong>
              <br />
              <span className="text-ink/65">Décochez pour préparer un voyage sans le montrer.</span>
            </span>
          </label>
        </div>
      </div>

      <div className="sticky bottom-0 -mx-5 flex flex-wrap items-center gap-4 border-t border-ink/10 bg-[#f6f3ea]/95 px-5 py-3 backdrop-blur">
        <button disabled={pending} className={btnPrimary}>
          {pending ? "Enregistrement…" : trip ? "Enregistrer les modifications" : "Créer le voyage"}
        </button>
        {state?.ok && <p className="text-sm font-medium text-[#1d6b36]">{state.ok}</p>}
        {state?.error && <p className="text-sm font-medium text-[#b42318]">{state.error}</p>}
        {state?.errors && <p className="text-sm font-medium text-[#b42318]">Vérifiez les champs en rouge.</p>}
      </div>
    </form>
  );
}
