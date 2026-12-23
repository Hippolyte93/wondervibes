import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";
import { verifyCinetpayToken } from "@/lib/payments/cinetpay";
import { confirmPayment, siteOrigin } from "@/lib/payments/service";
import { getSupabaseAdmin } from "@/lib/supabase";

// Notifications de paiement (CinetPay, ancienne ou nouvelle plateforme, ou FedaPay).
// Le contenu de la notification ne fait jamais foi : on relit toujours la transaction chez le prestataire
// avant de marquer une réservation comme payée.

/** CinetPay vérifie que l'adresse répond avant d'envoyer les notifications. */
export async function GET() {
  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ error: "base non configurée" }, { status: 503 });

  const type = request.headers.get("content-type") ?? "";
  let find: { transactionId?: string; providerId?: string } = {};

  if (type.includes("application/json")) {
    const event = await request.json().catch(() => null);
    if (typeof event?.merchant_transaction_id === "string") {
      // Nouvelle plateforme CinetPay : { notify_token, merchant_transaction_id, transaction_id, user }
      find = { transactionId: event.merchant_transaction_id.slice(0, 40) };
    } else if (event?.entity?.id != null) {
      // FedaPay : { name: "transaction.approved", entity: { id, ... } }
      find = { providerId: String(event.entity.id) };
    }
  } else {
    // CinetPay : formulaire avec cpm_trans_id, et un jeton HMAC dans l'en-tête x-token.
    const form = await request.formData().catch(() => null);
    const fields: Record<string, string> = {};
    form?.forEach((v, k) => (fields[k] = String(v)));
    const secret = process.env.CINETPAY_SECRET_KEY;
    if (secret && !verifyCinetpayToken(fields, request.headers.get("x-token"), secret)) {
      console.warn("Notification CinetPay refusée : jeton x-token invalide", fields.cpm_trans_id);
      return NextResponse.json({ error: "jeton invalide" }, { status: 401 });
    }
    if (fields.cpm_trans_id) find = { transactionId: fields.cpm_trans_id };
  }

  if (!find.transactionId && !find.providerId) return NextResponse.json({ received: true });
  try {
    const payment = await confirmPayment(supabase, find, siteOrigin(request));
    if (payment?.status === "paid") revalidateTag(CATALOG_TAG, "max");
    return NextResponse.json({ received: true, status: payment?.status ?? "unknown" });
  } catch (e) {
    console.error("Webhook de paiement", e);
    // 500 : le prestataire renverra la notification plus tard.
    return NextResponse.json({ error: "erreur temporaire" }, { status: 500 });
  }
}
