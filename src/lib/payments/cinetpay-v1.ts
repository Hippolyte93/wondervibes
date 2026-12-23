import "server-only";
import { fetch as proxiedFetch, ProxyAgent } from "undici";
import type { PaymentProvider, PaymentRequest, PaymentResult } from "./types";

// Nouvelle plateforme CinetPay (API v1) : sandbox et production.
// Référence : SDK officiel https://www.npmjs.com/package/cinetpay-js
// Identifiants du pays du compte (Togo) : CINETPAY_API_KEY (sk_test_… ou sk_live_…) et CINETPAY_API_PASSWORD.
// La nouvelle plateforme n'encaisse que le Mobile Money via son API : la carte bancaire n'est pas proposée.
//
// CinetPay n'accepte que les serveurs dont l'IP est sur sa liste blanche, et Vercel n'a pas d'IP fixe.
// Si CINETPAY_PROXY_URL (ou FIXIE_URL, posée par l'intégration Fixie) est défini, les appels à CinetPay,
// et seulement eux, passent par ce relais à IP fixe. Il suffit alors de déclarer ses IP chez CinetPay.

const SANDBOX = "https://api.cinetpay.net";
const PRODUCTION = "https://api.cinetpay.co";
/** Plafond d'un paiement (règle de l'API). */
export const CINETPAY_V1_MAX = 2_500_000;
/** Codes de réponse considérés comme un succès d'appel (ok, succès, initié, en attente). */
const OK_CODES = new Set([200, 100, 2001, 2002]);
const TOKEN_ERRORS = new Set([1002, 1003]);
const FAILED = new Set(["FAILED", "EXPIRED", "INSUFFICIENT_BALANCE", "USER_IS_BLOCKED", "USER_NOT_FOUND", "OTP_EXPIRED"]);

const proxyUrl = () => process.env.CINETPAY_PROXY_URL || process.env.FIXIE_URL || "";
let proxyAgent: { url: string; agent: ProxyAgent } | null = null;

/** fetch direct, ou à travers le relais à IP fixe s'il est configuré. */
async function send(url: string, init: { method: string; headers: Record<string, string>; body?: string }) {
  const proxy = proxyUrl();
  if (!proxy) return fetch(url, { ...init, cache: "no-store" });
  if (proxyAgent?.url !== proxy) proxyAgent = { url: proxy, agent: new ProxyAgent(proxy) };
  return proxiedFetch(url, { ...init, dispatcher: proxyAgent.agent });
}

/** Jeton JWT gardé en mémoire (23 h) pour ne pas se reconnecter à chaque paiement. */
let cachedToken: { key: string; token: string; expires: number } | null = null;

const atLeast2 = (s: string) => (s.trim().length >= 2 ? s.trim() : `${s.trim()}.`.padEnd(2, ".")).slice(0, 255);
/** Numéro au format international +228…, ou rien s'il n'est pas exploitable (le client le saisira chez CinetPay). */
function intlPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const full = phone.trim().startsWith("+") || digits.length > 8 ? digits : `228${digits}`;
  return /^\d{8,15}$/.test(full) ? `+${full}` : undefined;
}

export function cinetpayV1Provider(apiKey: string, apiPassword: string): PaymentProvider {
  const base = process.env.CINETPAY_BASE_URL ?? (apiKey.startsWith("sk_live_") ? PRODUCTION : SANDBOX);
  const mode = base === PRODUCTION ? "live" : "sandbox";

  async function call(method: "GET" | "POST", path: string, body?: unknown, token?: string) {
    const res = await send(`${base}${path}`, {
      method,
      headers: { Accept: "application/json", "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { http: res.status, json, code: Number(json.code) };
  }

  async function token(force = false) {
    if (!force && cachedToken && cachedToken.key === apiKey && cachedToken.expires > Date.now()) return cachedToken.token;
    const { json } = await call("POST", "/v1/oauth/login", { api_key: apiKey, api_password: apiPassword });
    if (typeof json.access_token !== "string") {
      const hint = Number(json.code) === 2011 ? (proxyUrl() ? " : ajoutez les IP du relais à la liste blanche CinetPay" : " : IP du serveur hors liste blanche, configurez CINETPAY_PROXY_URL") : "";
      throw new Error(`CinetPay: connexion refusée (${json.code ?? "?"} ${json.status ?? ""})${hint}`);
    }
    cachedToken = { key: apiKey, token: json.access_token, expires: Date.now() + 23 * 3600_000 };
    return json.access_token;
  }

  /** Appel authentifié, avec une nouvelle connexion si le jeton a expiré. */
  async function authed(method: "GET" | "POST", path: string, body?: unknown) {
    let r = await call(method, path, body, await token());
    if (TOKEN_ERRORS.has(r.code)) r = await call(method, path, body, await token(true));
    return r;
  }

  return {
    name: "cinetpay",
    methods: ["mobile_money"],
    maxAmount: CINETPAY_V1_MAX,

    async createPayment(req: PaymentRequest): Promise<PaymentResult> {
      const { http, json, code } = await authed("POST", "/v1/payment", {
        currency: "XOF",
        merchant_transaction_id: req.transactionId,
        amount: req.amount,
        lang: "fr",
        designation: req.description.slice(0, 255),
        client_email: req.customer.email,
        client_first_name: atLeast2(req.customer.firstName),
        client_last_name: atLeast2(req.customer.lastName),
        client_phone_number: intlPhone(req.customer.phone),
        success_url: req.returnUrl,
        failed_url: req.returnUrl,
        notify_url: req.notifyUrl,
        channel: "PUSH",
      });
      if (http >= 400 || !OK_CODES.has(code) || typeof json.payment_url !== "string") {
        throw new Error(`CinetPay: initialisation refusée (${json.code ?? http} ${json.status ?? ""} ${json.description ?? json.message ?? ""})`);
      }
      return { mode, status: "redirect", providerId: String(json.transaction_id ?? json.payment_token ?? ""), paymentUrl: json.payment_url };
    },

    async checkPayment({ transactionId }) {
      const { json } = await authed("GET", `/v1/payment/${encodeURIComponent(transactionId)}`);
      const status = String(json.status ?? "");
      const amount = Number(json.amount);
      const detail = [json.code, status].filter(Boolean).join(" ");
      if (status === "SUCCESS") return { status: "paid", amount: Number.isFinite(amount) && amount > 0 ? amount : undefined, detail };
      if (FAILED.has(status)) return { status: "failed", detail };
      return { status: "pending", detail };
    },
  };
}
