import type { PaymentMethod, PaymentPlan } from "./types";

/** Réglages modifiables dans l'admin (page « Paiements »). */
export type PaymentSettings = {
  /** Pourcentage du voyage à payer pour bloquer la place. */
  depositPercent: number;
  /** Frais de paiement ajoutés au montant payé par le client, en % par moyen (0 = frais absorbés par l'agence). */
  feePercent: Record<PaymentMethod, number>;
  /** Date limite du solde : nombre de jours avant le départ, selon la durée du voyage. */
  balance: BalanceRule;
};

export type BalanceRule = {
  /** À partir de cette durée (en jours, départ et retour compris), le voyage compte comme un long séjour. */
  longTripDays: number;
  /** Solde dû au plus tard ce nombre de jours avant le départ, pour un voyage court. */
  shortDaysBefore: number;
  /** Idem pour un long séjour. */
  longDaysBefore: number;
};

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  depositPercent: 50,
  feePercent: { mobile_money: 0, card: 0 },
  balance: { longTripDays: 5, shortDaysBefore: 7, longDaysBefore: 21 },
};

const clampPercent = (v: unknown, fallback: number, min = 0, max = 100) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 100) / 100)) : fallback;
};

/** Nettoie des réglages lus en base (valeurs manquantes ou hors bornes → valeurs par défaut). */
export function cleanSettings(raw: unknown): PaymentSettings {
  const r = (raw ?? {}) as Partial<PaymentSettings>;
  const d = DEFAULT_PAYMENT_SETTINGS;
  return {
    depositPercent: clampPercent(r.depositPercent, d.depositPercent, 1, 100),
    feePercent: {
      mobile_money: clampPercent(r.feePercent?.mobile_money, d.feePercent.mobile_money, 0, 20),
      card: clampPercent(r.feePercent?.card, d.feePercent.card, 0, 20),
    },
    balance: {
      longTripDays: Math.round(clampPercent(r.balance?.longTripDays, d.balance.longTripDays, 2, 60)),
      shortDaysBefore: Math.round(clampPercent(r.balance?.shortDaysBefore, d.balance.shortDaysBefore, 0, 90)),
      longDaysBefore: Math.round(clampPercent(r.balance?.longDaysBefore, d.balance.longDaysBefore, 0, 90)),
    },
  };
}

/** Arrondi au multiple de 5 FCFA supérieur (CinetPay n'accepte que des multiples de 5). */
export const roundUp5 = (n: number) => Math.ceil(Math.round(n) / 5) * 5;

/** Part du voyage réglée par ce paiement (sans les frais). */
export function planAmount(total: number, plan: PaymentPlan, settings: PaymentSettings) {
  if (plan === "full" || settings.depositPercent >= 100) return total;
  return Math.min(total, roundUp5((total * settings.depositPercent) / 100));
}

/** Détail d'un paiement : part du voyage, frais de paiement et montant débité. */
export function quote(amount: number, method: PaymentMethod, settings: PaymentSettings) {
  const fee = settings.feePercent[method] > 0 ? Math.round((amount * settings.feePercent[method]) / 100) : 0;
  const charged = roundUp5(amount + fee);
  return { amount, fee: charged - amount, charged };
}

/** Montant déjà encaissé pour une réservation (une réservation passée à « Payé » à la main compte en entier). */
export function cashedAmount(b: { status: string; amount: number; paid_amount?: number | null }) {
  if (b.status === "paid") return Math.max(b.amount, b.paid_amount ?? 0);
  if (b.status === "cancelled" || b.status === "refunded") return 0;
  return b.paid_amount ?? 0;
}

// ─── Date limite du solde ───────────────────────────────────────────────────

const DAY = 86_400_000;
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const isoDay = (t: number) => new Date(t).toISOString().slice(0, 10);

/** Durée d'un voyage en jours, départ et retour compris (du 8 au 10 = 3 jours). */
export function tripDays(startDate: string, endDate: string) {
  return Math.max(1, Math.round((utc(endDate) - utc(startDate)) / DAY) + 1);
}

/** Nombre de jours avant le départ où le solde doit être payé, pour ce voyage. */
export function balanceDaysBefore(startDate: string, endDate: string, rule: BalanceRule) {
  return tripDays(startDate, endDate) >= rule.longTripDays ? rule.longDaysBefore : rule.shortDaysBefore;
}

/** Date limite (AAAA-MM-JJ) pour payer le solde d'un voyage. */
export function balanceDeadline(startDate: string, endDate: string, rule: BalanceRule) {
  return isoDay(utc(startDate) - balanceDaysBefore(startDate, endDate, rule) * DAY);
}

/** Date du jour à Lomé (UTC+0), au format AAAA-MM-JJ. */
export const todayIso = () => isoDay(Date.now());

/**
 * L'acompte n'est proposé que si la date limite du solde n'est pas encore passée.
 * Le jour même de la date limite, il faut payer la totalité.
 */
export function depositAllowed(startDate: string, endDate: string, settings: PaymentSettings, today = todayIso()) {
  return settings.depositPercent < 100 && today < balanceDeadline(startDate, endDate, settings.balance);
}

/** « 12 janvier 2027 », « 1er mars 2027 ». */
export function longDate(iso: string) {
  const d = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));
  return d.replace(/^1 /, "1er ");
}
