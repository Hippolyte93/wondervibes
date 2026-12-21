import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabase";
import { cleanSettings, DEFAULT_PAYMENT_SETTINGS, type PaymentSettings } from "./pricing";

/** Réglages de paiement enregistrés dans l'admin, ou les valeurs par défaut (acompte 50 %, pas de frais). */
export async function loadPaymentSettings(): Promise<PaymentSettings> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return DEFAULT_PAYMENT_SETTINGS;
  const { data, error } = await supabase.from("settings").select("value").eq("key", "payments").maybeSingle();
  if (error) {
    console.error("Réglages de paiement illisibles, valeurs par défaut utilisées", error.message);
    return DEFAULT_PAYMENT_SETTINGS;
  }
  return cleanSettings(data?.value);
}

export const PAYMENT_SETTINGS_TAG = "payment-settings";

/** Version mise en cache pour les pages publiques ; l'admin l'invalide à chaque enregistrement. */
export async function getPaymentSettings(): Promise<PaymentSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(PAYMENT_SETTINGS_TAG);
  return loadPaymentSettings();
}
