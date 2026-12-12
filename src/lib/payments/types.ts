export type PaymentMethod = "tmoney" | "flooz" | "card";

export const paymentMethods: { id: PaymentMethod; label: string; hint: string }[] = [
  { id: "tmoney", label: "T-Money", hint: "Mobile Money Togocom" },
  { id: "flooz", label: "Flooz", hint: "Mobile Money Moov Africa" },
  { id: "card", label: "Carte bancaire", hint: "Visa ou Mastercard" },
];

export type PaymentRequest = {
  reference: string;
  amount: number; // FCFA (XOF)
  description: string;
  method: PaymentMethod;
  customer: { firstName: string; lastName: string; email: string; phone: string };
  returnUrl: string;
};

export type PaymentResult =
  | { mode: "demo"; status: "pending"; reference: string }
  | { mode: "live" | "sandbox"; status: "redirect"; reference: string; providerId: string; paymentUrl: string };

export interface PaymentProvider {
  name: string;
  createPayment(req: PaymentRequest): Promise<PaymentResult>;
}
