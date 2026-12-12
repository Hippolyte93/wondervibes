import { NextResponse } from "next/server";

// Point d'entrée des notifications de paiement (webhook FedaPay / CinetPay / PayDunya).
// À faire avant la mise en production :
//  1. vérifier la signature (en-tête X-FEDAPAY-SIGNATURE avec FEDAPAY_WEBHOOK_SECRET) ;
//  2. relire la transaction auprès du fournisseur ;
//  3. passer la réservation à "paid" dans Supabase et envoyer la confirmation.
export async function POST(request: Request) {
  const event = await request.json().catch(() => null);
  console.info("Payment webhook received", event?.name ?? "unknown");
  return NextResponse.json({ received: true });
}
