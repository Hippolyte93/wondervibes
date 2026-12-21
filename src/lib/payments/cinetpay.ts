import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { PaymentProvider, PaymentRequest, PaymentResult } from "./types";

// Ancienne plateforme CinetPay (API checkout v2, guichet hébergé : Mobile Money et carte).
// Pour la nouvelle plateforme (sandbox / production), voir cinetpay-v1.ts.
// Docs : https://docs.cinetpay.com/api/1.0-en/checkout/initialisation
// Variables : CINETPAY_API_KEY, CINETPAY_SITE_ID, CINETPAY_SECRET_KEY (vérification des notifications).

const API = "https://api-checkout.cinetpay.com/v2";

/** Caractères refusés par CinetPay dans la description. */
const cleanDescription = (s: string) => s.replace(/[#/$_&]/g, " ").replace(/\s+/g, " ").trim().slice(0, 200);

export function cinetpayProvider(apiKey: string, siteId: string): PaymentProvider {
  async function post(path: string, body: Record<string, unknown>) {
    const res = await fetch(`${API}${path}`, {
      method: "POST",
      // CinetPay refuse les requêtes sans user-agent (erreur 1010).
      headers: { "Content-Type": "application/json", "User-Agent": "WonderVibes/1.0" },
      body: JSON.stringify({ apikey: apiKey, site_id: siteId, ...body }),
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({}));
    return { res, json };
  }

  return {
    name: "cinetpay",
    methods: ["mobile_money", "card"],

    async createPayment(req: PaymentRequest): Promise<PaymentResult> {
      const { json } = await post("/payment", {
        transaction_id: req.transactionId,
        amount: req.amount,
        currency: "XOF",
        description: cleanDescription(req.description),
        notify_url: req.notifyUrl,
        return_url: req.returnUrl,
        channels: req.method === "card" ? "CREDIT_CARD" : "MOBILE_MONEY",
        lang: "fr",
        metadata: req.transactionId,
        customer_id: req.transactionId,
        customer_name: req.customer.lastName,
        customer_surname: req.customer.firstName,
        customer_email: req.customer.email,
        customer_phone_number: req.customer.phone.replace(/[^\d+]/g, ""),
        // Champs exigés pour afficher la carte bancaire : le site ne demande pas l'adresse, on met celle de l'agence.
        customer_address: "Lome",
        customer_city: "Lome",
        customer_country: "TG",
        customer_state: "TG",
        customer_zip_code: "00228",
      });
      if (json.code !== "201" || !json.data?.payment_url) {
        throw new Error(`CinetPay: initialisation refusée (${json.code ?? "?"} ${json.message ?? ""} ${json.description ?? ""})`);
      }
      return { mode: "live", status: "redirect", providerId: String(json.data.payment_token ?? ""), paymentUrl: json.data.payment_url };
    },

    async checkPayment({ transactionId }) {
      const { json } = await post("/payment/check", { transaction_id: transactionId });
      const status = String(json.data?.status ?? "");
      const amount = Number(json.data?.amount);
      const detail = [json.code, json.message, status].filter(Boolean).join(" ");
      if (json.code === "00" && status === "ACCEPTED") return { status: "paid", amount: Number.isFinite(amount) ? amount : undefined, detail };
      if (status === "REFUSED" || status === "CANCELED" || status === "CANCELLED") return { status: "failed", detail };
      // WAITING_FOR_CUSTOMER, PENDING ou réponse inattendue : on attend la prochaine notification.
      return { status: "pending", detail };
    },
  };
}

/** Ordre des champs pour le jeton HMAC envoyé par CinetPay dans l'en-tête x-token. */
const HMAC_FIELDS = [
  "cpm_site_id", "cpm_trans_id", "cpm_trans_date", "cpm_amount", "cpm_currency", "signature", "payment_method",
  "cel_phone_num", "cpm_phone_prefixe", "cpm_language", "cpm_version", "cpm_payment_config", "cpm_page_action",
  "cpm_custom", "cpm_designation", "cpm_error_message",
];

/** Vérifie que la notification vient bien de CinetPay. */
export function verifyCinetpayToken(fields: Record<string, string>, token: string | null, secretKey: string) {
  if (!token) return false;
  const data = HMAC_FIELDS.map((k) => fields[k] ?? "").join("");
  const expected = createHmac("sha256", secretKey).update(data).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(token.trim().toLowerCase());
  return a.length === b.length && timingSafeEqual(a, b);
}
