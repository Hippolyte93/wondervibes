"use client";

import { keepValues } from "../_components/keepValues";
import { useActionState, useState, type ReactNode } from "react";
import { prepareUpload, saveTrip, type FormState } from "../actions";
import type { TripRow } from "@/lib/catalog";
import type { Photo } from "@/lib/photos";
import type { TripPaymentRules } from "@/lib/payments/pricing";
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

/** Largeur et hauteur réelles d'une photo (pour la mise en page des vignettes sur le site). */
async function imageSize(file: File): Promise<{ width: number; height: number }> {
  try {
    const bmp = await createImageBitmap(file);
    const size = { width: bmp.width, height: bmp.height };
    bmp.close();
    return size;
  } catch {
    return { width: 1200, height: 900 };
  }
}

/** Échange un élément avec son voisin (dir = -1 vers la gauche, 1 vers la droite). */
function move<T>(list: T[], k: number, dir: number): T[] {
  const j = k + dir;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[k], next[j]] = [next[j], next[k]];
  return next;
}

const arrow = "grid size-6 place-items-center rounded-full bg-white/90 text-xs font-bold text-ink hover:text-sky disabled:opacity-30";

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
        Galerie <span className="font-normal text-ink/55">· section « Le séjour en images », dans cet ordre</span>
      </p>
      <input type="hidden" name="gallery" value={urls.join("\n")} />
      <div className="mt-1 flex flex-wrap gap-3 rounded-xl border border-dashed border-ink/25 bg-white p-3">
        {urls.map((u, k) => (
          <div key={u} className="relative size-20 overflow-hidden rounded-lg bg-sand">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="size-full object-cover" />
            <div className="absolute inset-x-1 bottom-1 flex justify-between">
              <button type="button" aria-label="Déplacer vers la gauche" disabled={k === 0} onClick={() => setUrls(move(urls, k, -1))} className={arrow}>
                ←
              </button>
              <button type="button" aria-label="Déplacer vers la droite" disabled={k === urls.length - 1} onClick={() => setUrls(move(urls, k, 1))} className={arrow}>
                →
              </button>
            </div>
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


export type AmbianceSetup = { ready: true; photos: Photo[] } | { ready: false; sql: string; editorUrl: string | null };

function AmbianceField({ slug, initial }: { slug: string; initial: Photo[] }) {
  const [photos, setPhotos] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const update = (k: number, alt: string) => setPhotos(photos.map((p, i) => (i === k ? { ...p, alt } : p)));
  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-5" aria-labelledby="ambiance-titre">
      <h3 id="ambiance-titre" className="font-display text-lg font-bold text-ink">
        Photos d&apos;ambiance
      </h3>
      <p className="mt-1 max-w-3xl text-sm text-ink/65">
        Affichées dans « L&apos;ambiance de la destination », dans cet ordre. La première sert aussi de vignette dans le
        formulaire « Sur mesure ». Donnez une courte légende à chaque photo : elle s&apos;affiche quand on agrandit la photo
        et elle est lue aux personnes malvoyantes.
      </p>
      <input type="hidden" name="ambiance" value={JSON.stringify(photos)} />
      <ul className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {photos.map((p, k) => (
          <li key={p.src} className="rounded-xl border border-ink/10 p-2">
            <div className="relative aspect-[4/5] overflow-hidden rounded-lg bg-sand">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.src} alt="" className="size-full object-cover" />
              <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-xs font-bold text-ink">{k + 1}</span>
            </div>
            <input
              aria-label={`Légende de la photo ${k + 1}`}
              value={p.alt}
              maxLength={200}
              onChange={(e) => update(k, e.target.value)}
              placeholder="Ex. Coucher de soleil sur la plage"
              className={`${inputClass} text-sm`}
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="flex gap-1">
                <button type="button" aria-label={`Avancer la photo ${k + 1}`} disabled={k === 0} onClick={() => setPhotos(move(photos, k, -1))} className={`${arrow} border border-ink/15`}>
                  ←
                </button>
                <button type="button" aria-label={`Reculer la photo ${k + 1}`} disabled={k === photos.length - 1} onClick={() => setPhotos(move(photos, k, 1))} className={`${arrow} border border-ink/15`}>
                  →
                </button>
              </span>
              <button type="button" onClick={() => setPhotos(photos.filter((_, i) => i !== k))} className="text-xs font-semibold text-ink/60 hover:text-[#b42318]">
                Retirer
              </button>
            </div>
          </li>
        ))}
        <li>
          <label className="grid h-full min-h-40 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-ink/20 p-3 text-center text-sm font-semibold text-ink/60 hover:border-sky hover:text-sky">
            {busy ? "Envoi…" : "+ Ajouter des photos"}
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              disabled={busy}
              onChange={async (e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = "";
                if (!files.length) return;
                setBusy(true);
                setError("");
                try {
                  for (const f of files) {
                    const [size, src] = await Promise.all([imageSize(f), upload(slug, f)]);
                    setPhotos((prev) => [...prev, { src, alt: "", ...size }]);
                  }
                } catch (err) {
                  setError((err as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
        </li>
      </ul>
      {error && <p className="mt-2 text-sm font-medium text-[#b42318]">{error}</p>}
    </section>
  );
}

/** Réglages par défaut (page Paiements), rappelés dans la fiche du voyage. */
export type PaymentDefaults = { depositPercent: number; shortDaysBefore: number; longDaysBefore: number; longTripDays: number };

export type PaymentSetup =
  | { ready: true; rules: TripPaymentRules | null; defaults: PaymentDefaults }
  | { ready: false; sql: string; editorUrl: string | null; defaults: PaymentDefaults };

/** Acompte et date limite du solde du voyage. Champ vide = réglage par défaut. */
function PaymentField({ setup, errors }: { setup: PaymentSetup; errors: Record<string, string> }) {
  const d = setup.defaults;
  const rules = setup.ready ? setup.rules : null;
  const defaultDays =
    d.shortDaysBefore === d.longDaysBefore ? `${d.shortDaysBefore}` : `${d.shortDaysBefore}, ou ${d.longDaysBefore} dès ${d.longTripDays} jours de voyage,`;
  const hint = "mt-1 block text-xs font-normal text-ink/60";
  const err = (n: string) => errors[n] && <span className="mt-1 block text-xs font-medium text-[#b42318]">{errors[n]}</span>;

  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-5 text-sm" aria-labelledby="paiement-voyage">
      <h3 id="paiement-voyage" className="font-display text-lg font-bold text-ink">
        Paiement
      </h3>
      {!setup.ready ? (
        <div className="mt-2 rounded-xl border border-[#e8c46a] bg-[#fff8e6] p-4">
          <p className="max-w-3xl text-ink/75">
            Pour régler l&apos;acompte et la date limite du solde de ce voyage, lancez une fois cette ligne dans l&apos;éditeur SQL de Supabase,
            puis rechargez la page. En attendant, le voyage suit les réglages par défaut : acompte de {d.depositPercent} %, solde dû {defaultDays}{" "}
            jours avant le départ.
          </p>
          <code className="mt-2 inline-block rounded-lg bg-white px-3 py-2 font-mono text-[13px] text-ink">{setup.sql}</code>
          {setup.editorUrl && (
            <a href={setup.editorUrl} target="_blank" rel="noopener noreferrer" className="ml-3 font-semibold text-sky underline underline-offset-2">
              Ouvrir l&apos;éditeur SQL ↗
            </a>
          )}
        </div>
      ) : (
        <>
          <input type="hidden" name="payment_ready" value="1" />
          <div className="mt-3 grid gap-5 sm:grid-cols-2 lg:max-w-3xl">
            <label className="font-semibold">
              Acompte pour réserver (%)
              <input
                name="pay_deposit"
                type="number"
                min={1}
                max={100}
                step="1"
                defaultValue={rules?.depositPercent ?? ""}
                placeholder={`Par défaut : ${d.depositPercent}`}
                className={inputClass}
                aria-invalid={!!errors.pay_deposit}
              />
              {err("pay_deposit")}
              <span className={hint}>100 = paiement total obligatoire.</span>
            </label>
            <label className="font-semibold">
              Solde à payer (jours avant le départ)
              <input
                name="pay_days"
                type="number"
                min={0}
                max={90}
                step="1"
                defaultValue={rules?.balanceDaysBefore ?? ""}
                placeholder={`Par défaut : ${defaultDays.replace(/,$/, "")}`}
                className={inputClass}
                aria-invalid={!!errors.pay_days}
              />
              {err("pay_days")}
              <span className={hint}>7 = une semaine, 21 = trois semaines.</span>
            </label>
          </div>
          <p className="mt-3 text-ink/60">
            Laissez un champ vide pour garder le réglage par défaut (page Paiements). Ces réglages valent pour toutes les dates du voyage. La date
            limite est montrée au client après son paiement ; passé cette date, l&apos;acompte n&apos;est plus proposé.
          </p>
        </>
      )}
    </section>
  );
}

/** Affiché tant que la colonne `ambiance` n'existe pas dans la base. */
function AmbianceSetupNotice({ sql, editorUrl }: { sql: string; editorUrl: string | null }) {
  const [copied, setCopied] = useState(false);
  return (
    <section className="rounded-2xl border border-[#e8c46a] bg-[#fff8e6] p-5 text-sm" aria-labelledby="ambiance-maj">
      <h3 id="ambiance-maj" className="font-display text-lg font-bold text-ink">
        Photos d&apos;ambiance : une mise à jour de la base est nécessaire
      </h3>
      <p className="mt-1 max-w-3xl text-ink/75">
        À faire une seule fois : ouvrez l&apos;éditeur SQL de Supabase, collez la ligne ci-dessous, cliquez sur « Run », puis
        rechargez cette page. En attendant, le site affiche les photos d&apos;ambiance prévues au départ.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <code className="rounded-lg bg-white px-3 py-2 font-mono text-[13px] text-ink">{sql}</code>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(sql);
            setCopied(true);
          }}
          className={`${btnGhost} text-sm`}
        >
          {copied ? "Copié" : "Copier"}
        </button>
        {editorUrl && (
          <a href={editorUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-sky underline underline-offset-2">
            Ouvrir l&apos;éditeur SQL de Supabase ↗
          </a>
        )}
      </div>
    </section>
  );
}

export function TripForm({ trip, gallery, ambiance, payment }: { trip?: TripRow; gallery?: string[]; ambiance: AmbianceSetup; payment: PaymentSetup }) {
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
          <GalleryField slug={slug} initial={gallery ?? trip?.gallery ?? []} />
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

      <PaymentField setup={payment} errors={e} />

      {ambiance.ready ? <AmbianceField slug={slug} initial={ambiance.photos} /> : <AmbianceSetupNotice sql={ambiance.sql} editorUrl={ambiance.editorUrl} />}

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
