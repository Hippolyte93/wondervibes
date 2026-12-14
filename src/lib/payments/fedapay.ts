import "server-only";
import type { PaymentProvider, PaymentRequest, PaymentResult } from "./types";

// Intégration FedaPay (paiement hébergé : Mobile Money T-Money / Flooz et carte).
// Docs : https://docs.fedapay.com/api-reference/transactions/create
// Nécessite FEDAPAY_SECRET_KEY et FEDAPAY_ENV=sandbox|live. Non testé avec de vraies clés.

export function fedapayProvider(secretKey: string, env: "sandbox" | "live"): PaymentProvider {
  const base = env === "live" ? "https://api.fedapay.com/v1" : "https://sandbox-api.fedapay.com/v1";
  const headers = { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" };

  return {
    name: "fedapay",
    async createPayment(req: PaymentRequest): Promise<PaymentResult> {
      const localNumber = req.customer.phone.replace(/\D/g, "").replace(/^228/, "");
      const res = await fetch(`${base}/transactions`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          description: req.description,
          amount: req.amount,
          currency: { iso: "XOF" },
          callback_url: req.returnUrl,
          custom_metadata: { reference: req.reference, method: req.method },
          customer: {
            firstname: req.customer.firstName,
            lastname: req.customer.lastName,
            email: req.customer.email,
            phone_number: { number: localNumber, country: "tg" },
          },
        }),
      });
      if (!res.ok) throw new Error(`FedaPay: création de transaction refusée (${res.status})`);
      const json = await res.json();
      // L'API renvoie la transaction soit à la racine, soit sous la clé "v1/transaction".
      const tx = json["v1/transaction"] ?? json;
      const id = String(tx.id);

      const tokenRes = await fetch(`${base}/transactions/${id}/token`, { method: "POST", headers });
      if (!tokenRes.ok) throw new Error(`FedaPay: lien de paiement indisponible (${tokenRes.status})`);
      const token = await tokenRes.json();

      return { mode: env, status: "redirect", reference: req.reference, providerId: id, paymentUrl: token.url };
    },
  };
}
