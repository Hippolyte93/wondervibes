import "server-only";
import { cinetpayProvider } from "./cinetpay";
import { fedapayProvider } from "./fedapay";
import type { PaymentProvider } from "./types";

/** Mode démo : aucune transaction réelle, la réservation reste « en attente de paiement ». */
const demoProvider: PaymentProvider = {
  name: "demo",
  async createPayment() {
    return { mode: "demo", status: "pending" };
  },
  async checkPayment() {
    return { status: "pending", detail: "mode démo" };
  },
};

/** Prestataire choisi par PAYMENT_PROVIDER (« cinetpay », « fedapay » ou « demo » par défaut). */
export function getPaymentProvider(): PaymentProvider {
  const provider = process.env.PAYMENT_PROVIDER ?? "demo";
  if (provider === "cinetpay" && process.env.CINETPAY_API_KEY && process.env.CINETPAY_SITE_ID) {
    return cinetpayProvider(process.env.CINETPAY_API_KEY, process.env.CINETPAY_SITE_ID);
  }
  if (provider === "fedapay" && process.env.FEDAPAY_SECRET_KEY) {
    return fedapayProvider(process.env.FEDAPAY_SECRET_KEY, process.env.FEDAPAY_ENV === "live" ? "live" : "sandbox");
  }
  return demoProvider;
}
