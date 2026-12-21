import type { PaymentMethod, PaymentPlan } from "./types";

/** Réglages modifiables dans l'admin (page « Paiements »). */
export type PaymentSettings = {
  /** Pourcentage du voyage à payer pour bloquer la place. */
  depositPercent: number;
  /** Frais de paiement ajoutés au montant payé par le client, en % par moyen (0 = frais absorbés par l'agence). */
  feePercent: Record<PaymentMethod, number>;
};

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  depositPercent: 50,
  feePercent: { mobile_money: 0, card: 0 },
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
