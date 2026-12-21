import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "../actions";
import { formatFcfa } from "@/lib/site";

export const inputClass =
  "mt-1 w-full rounded-lg border border-ink/20 bg-white px-3 py-2 text-[15px] outline-none focus:border-sky focus:ring-2 focus:ring-sky/20 aria-[invalid=true]:border-[#b42318]";
export const btnPrimary =
  "inline-flex items-center justify-center gap-2 rounded-full bg-sky px-5 py-2.5 font-semibold text-white hover:bg-sky-deep disabled:opacity-60";
export const btnGhost =
  "inline-flex items-center justify-center gap-2 rounded-full border border-ink/20 bg-white px-4 py-2 font-semibold text-ink hover:border-sky hover:text-sky";

const NAV = [
  { href: "/admin", label: "Tableau de bord" },
  { href: "/admin/voyages", label: "Voyages et dates" },
  { href: "/admin/demandes", label: "Demandes de devis" },
  { href: "/admin/paiements", label: "Paiements" },
] as const;

export function AdminShell({ email, current, children }: { email: string; current: (typeof NAV)[number]["href"]; children: ReactNode }) {
  return (
    <div>
      <div className="border-b border-ink/10 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <Link href="/admin" className="font-display text-lg font-extrabold text-sky">WonderVibes · Admin</Link>
          <nav aria-label="Admin" className="flex flex-wrap gap-1">
            {NAV.map((n) => (
              <Link
                key={n.href}
                href={n.href}
                aria-current={current === n.href ? "page" : undefined}
                className="rounded-full px-3 py-1.5 text-sm font-semibold text-ink/70 hover:bg-sky/10 hover:text-sky aria-[current=page]:bg-sky aria-[current=page]:text-white"
              >
                {n.label}
              </Link>
            ))}
          </nav>
          <form action={logout} className="ml-auto flex items-center gap-4 text-sm text-ink/60">
            <Link href="/" target="_blank" className="font-semibold text-ink/70 hover:text-sky">
              Voir le site ↗
            </Link>
            <span className="hidden md:inline">{email}</span>
            <button className="font-semibold text-ink/70 underline-offset-2 hover:text-sky hover:underline">Se déconnecter</button>
          </form>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-5 pt-8">{children}</div>
    </div>
  );
}

export function PageTitle({ title, children, back }: { title: string; children?: ReactNode; back?: { href: string; label: string } }) {
  return (
    <div className="mb-6">
      {back && (
        <Link href={back.href} className="text-sm font-semibold text-sky hover:underline">
          ← {back.label}
        </Link>
      )}
      <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </div>
  );
}

export function Card({ title, action, children, className = "" }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-ink/10 bg-white p-5 shadow-[0_1px_2px_rgba(16,38,63,0.04)] ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="font-display text-xl font-bold text-ink">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatTile({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-ink/10 bg-white p-5">
      <p className="text-sm font-medium text-ink/60">{label}</p>
      <p className="mt-1 font-display text-4xl font-extrabold tabular-nums text-ink">{value}</p>
      {hint && <p className="mt-1 text-sm text-ink/60">{hint}</p>}
    </div>
  );
}

export const FILL_COLORS = { paid: "#1767b5", pending: "#d99a00" };

/** Jauge de remplissage d’une date : payés, en attente, puis places libres. */
export function FillBar({ paid, pending, seats }: { paid: number; pending: number; seats: number | null }) {
  const taken = paid + pending;
  const total = seats ?? Math.max(taken, 1);
  const pct = (n: number) => `${Math.min(100, (n / total) * 100)}%`;
  const left = seats == null ? null : Math.max(0, seats - taken);
  const title = `${paid} payé(s), ${pending} en attente${left == null ? ", sans limite de places" : `, ${left} place(s) libre(s) sur ${seats}`}`;
  return (
    <div className="min-w-40">
      <div role="img" aria-label={title} title={title} className="flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-ink/10">
        {paid > 0 && <span className="h-full rounded-l-full" style={{ width: pct(paid), background: FILL_COLORS.paid }} />}
        {pending > 0 && <span className="h-full" style={{ width: pct(pending), background: FILL_COLORS.pending }} />}
      </div>
      <p className="mt-1 text-xs tabular-nums text-ink/70">
        <strong className="text-ink">{taken}</strong>
        {seats != null ? ` / ${seats} places` : " inscrits · sans limite"}
        {pending > 0 && ` · ${pending} en attente`}
      </p>
    </div>
  );
}

export function FillLegend() {
  return (
    <p className="flex gap-4 text-xs text-ink/70">
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-full" style={{ background: FILL_COLORS.paid }} /> Payé
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-full" style={{ background: FILL_COLORS.pending }} /> En attente de paiement
      </span>
      <span className="flex items-center gap-1.5">
        <span className="size-2.5 rounded-full bg-ink/10" /> Libre
      </span>
    </p>
  );
}

const fmt = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", ...opts }).format(new Date(iso.length === 10 ? iso + "T12:00:00Z" : iso));

export function dateRange(start: string, end: string) {
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  const a = fmt(start, sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" });
  const b = fmt(end, { day: "numeric", month: "short", year: "numeric" });
  return start === end ? b : `${a} → ${b}`;
}

export function dateTime(iso: string) {
  return fmt(iso, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lome" });
}

export const money = formatFcfa;

export const SESSION_STATUS: Record<string, { label: string; className: string }> = {
  open: { label: "Ouverte", className: "bg-[#e3f4e8] text-[#1d6b36]" },
  full: { label: "Complète", className: "bg-sky/10 text-sky-deep" },
  cancelled: { label: "Annulée", className: "bg-ink/10 text-ink/70" },
};

export const BOOKING_STATUS: Record<string, string> = {
  pending_payment: "En attente de paiement",
  deposit_paid: "Acompte payé",
  paid: "Payé",
  cancelled: "Annulé",
  refunded: "Remboursé",
};

export const PAYMENT_METHODS: Record<string, string> = {
  mobile_money: "Mobile Money",
  tmoney: "Mixx by Yas (T-Money)",
  flooz: "Flooz",
  card: "Carte",
  cash: "Espèces",
  virement: "Virement",
  autre: "Autre",
};

export { cashedAmount } from "@/lib/payments/pricing";

export const PAYMENT_STATUS: Record<string, { label: string; className: string }> = {
  pending: { label: "En cours", className: "bg-sand text-ink/80" },
  paid: { label: "Reçu", className: "bg-[#e3f4e8] text-[#1d6b36]" },
  failed: { label: "Échoué", className: "bg-[#fde8e6] text-[#b42318]" },
};

export const PAYMENT_KIND: Record<string, string> = {
  deposit: "Acompte",
  full: "Totalité",
  balance: "Solde",
  manual: "Reçu à la main",
};

export function Badge({ className, children }: { className: string; children: ReactNode }) {
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${className}`}>{children}</span>;
}

export function NotConfigured() {
  return (
    <Card title="La base de données n’est pas encore branchée">
      <p className="text-ink/75">
        L’espace admin a besoin de Supabase. Ajoutez les variables <code>SUPABASE_URL</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code> et{" "}
        <code>ADMIN_EMAILS</code> dans Vercel, puis redéployez le site. Le guide pas à pas est dans <code>docs/admin-supabase.md</code>.
      </p>
    </Card>
  );
}


export function DbError({ message }: { message: string }) {
  return (
    <Card title="La base de données a répondu par une erreur">
      <p className="text-ink/75">Les données n’ont pas pu être lues. Transmettez ce message à votre développeur :</p>
      <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-ink/5 p-3 text-sm text-[#b42318]">{message}</pre>
    </Card>
  );
}
