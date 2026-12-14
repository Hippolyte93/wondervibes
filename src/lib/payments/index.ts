import "server-only";
import { fedapayProvider } from "./fedapay";
import type { PaymentProvider } from "./types";

/** Mode démo : aucune transaction réelle, la réservation reste « en attente de paiement ». */
const demoProvider: PaymentProvider = {
  name: "demo",
  async createPayment(req) {
    return { mode: "demo", status: "pending", reference: req.reference };
  },
};

export function getPaymentProvider(): PaymentProvider {
  const provider = process.env.PAYMENT_PROVIDER ?? "demo";
  if (provider === "fedapay" && process.env.FEDAPAY_SECRET_KEY) {
    return fedapayProvider(process.env.FEDAPAY_SECRET_KEY, process.env.FEDAPAY_ENV === "live" ? "live" : "sandbox");
  }
  // CinetPay et PayDunya peuvent être ajoutés ici avec la même interface.
  return demoProvider;
}
