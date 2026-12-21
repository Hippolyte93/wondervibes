/** Moyens proposés sur le site. L'opérateur (Mixx by Yas, Flooz, Orange, MTN, Wave…) se choisit sur la page du prestataire. */
export type PaymentMethod = "mobile_money" | "card";

export const paymentMethods: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: "mobile_money", label: "Mobile Money", hint: "Mixx by Yas (ex T-Money), Flooz, Orange, MTN, Wave…" },
  { id: "card", label: "Carte bancaire", hint: "Visa ou Mastercard" },
];

/** Acompte pour bloquer la place, ou totalité du voyage. Le solde se règle ensuite. */
export type PaymentPlan = "deposit" | "full";
export type PaymentKind = "deposit" | "full" | "balance" | "manual";

export type PaymentRequest = {
  /** Identifiant unique de la transaction chez le prestataire (une réservation peut en avoir plusieurs). */
  transactionId: string;
  amount: number; // FCFA (XOF), frais de paiement compris
  description: string;
  method: PaymentMethod;
  customer: { firstName: string; lastName: string; email: string; phone: string };
  returnUrl: string;
  notifyUrl: string;
};

export type PaymentResult =
  | { mode: "demo"; status: "pending" }
  | { mode: "live" | "sandbox"; status: "redirect"; providerId: string; paymentUrl: string };

/** Résultat d'une vérification auprès du prestataire. */
export type PaymentCheck = { status: "paid" | "failed" | "pending"; amount?: number; detail?: string };

export interface PaymentProvider {
  name: string;
  /** Moyens que ce prestataire sait encaisser. */
  methods: PaymentMethod[];
  /** Montant maximal d'un paiement, s'il y en a un. */
  maxAmount?: number;
  createPayment(req: PaymentRequest): Promise<PaymentResult>;
  /** Relit l'état réel d'une transaction chez le prestataire (seule source de vérité). */
  checkPayment(tx: { transactionId: string; providerId: string | null }): Promise<PaymentCheck>;
}
