import "server-only";
import type { PaymentProvider, PaymentRequest, PaymentResult } from "./types";

// Intégration FedaPay (paiement hébergé : Mobile Money et carte), gardée comme alternative à CinetPay.
// Docs : https://docs.fedapay.com/api-reference/transactions/create
// Nécessite FEDAPAY_SECRET_KEY et FEDAPAY_ENV=sandbox|live. Non testé avec de vraies clés.

export function fedapayProvider(secretKey: string, env: "sandbox" | "live"): PaymentProvider {
  const base = env === "live" ? "https://api.fedapay.com/v1" : "https://sandbox-api.fedapay.com/v1";
  const headers = { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" };
  // L'API renvoie la transaction soit à la racine, soit sous la clé "v1/transaction".
  const unwrap = (json: Record<string, unknown>) => (json["v1/transaction"] ?? json) as Record<string, unknown>;

  return {
    name: "fedapay",
    methods: ["mobile_money", "card"],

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
          custom_metadata: { transaction_id: req.transactionId, method: req.method },
          customer: {
            firstname: req.customer.firstName,
            lastname: req.customer.lastName,
            email: req.customer.email,
            phone_number: { number: localNumber, country: "tg" },
          },
        }),
      });
      if (!res.ok) throw new Error(`FedaPay: création de transaction refusée (${res.status})`);
      const id = String(unwrap(await res.json()).id);

      const tokenRes = await fetch(`${base}/transactions/${id}/token`, { method: "POST", headers });
      if (!tokenRes.ok) throw new Error(`FedaPay: lien de paiement indisponible (${tokenRes.status})`);
      const token = await tokenRes.json();

      return { mode: env, status: "redirect", providerId: id, paymentUrl: token.url };
    },

    async checkPayment({ providerId }) {
      if (!providerId) return { status: "pending", detail: "transaction FedaPay inconnue" };
      const res = await fetch(`${base}/transactions/${providerId}`, { headers, cache: "no-store" });
      if (!res.ok) return { status: "pending", detail: `FedaPay ${res.status}` };
      const tx = unwrap(await res.json());
      const status = String(tx.status ?? "");
      if (status === "approved" || status === "transferred") return { status: "paid", amount: Number(tx.amount), detail: status };
      if (["declined", "canceled", "refunded", "expired"].includes(status)) return { status: "failed", detail: status };
      return { status: "pending", detail: status };
    },
  };
}
