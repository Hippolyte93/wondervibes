import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog";
import { confirmPayment, siteOrigin } from "@/lib/payments/service";
import { getSupabaseAdmin } from "@/lib/supabase";

// Retour du client après la page de paiement. CinetPay y revient parfois en POST, d'où ce point d'entrée
// qui accepte GET et POST, vérifie la transaction (au cas où la notification serait en retard)
// puis redirige vers la page de confirmation.
async function handle(request: Request) {
  const url = new URL(request.url);
  const ref = (url.searchParams.get("ref") ?? "").slice(0, 20);
  const tx = (url.searchParams.get("tx") ?? "").slice(0, 40);
  const supabase = getSupabaseAdmin();
  if (supabase && tx) {
    try {
      const payment = await confirmPayment(supabase, { transactionId: tx });
      if (payment?.status === "paid") revalidateTag(CATALOG_TAG, "max");
    } catch (e) {
      console.error("Vérification au retour du paiement", e);
    }
  }
  return NextResponse.redirect(`${siteOrigin(request)}/reserver/confirmation?ref=${encodeURIComponent(ref)}`, 303);
}

export const GET = handle;
export const POST = handle;
