import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSupabaseAdmin } from "@/lib/supabase";

const COOKIE = "wv_admin";
const MAX_AGE = 60 * 60 * 24 * 7; // une semaine

/** Adresses autorisées à entrer dans l'admin (variable ADMIN_EMAILS, séparées par des virgules). */
export function adminEmails() {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

function secret() {
  return process.env.ADMIN_SESSION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
}

const enc = new TextEncoder();
const b64url = (bytes: Uint8Array) => Buffer.from(bytes).toString("base64url");

async function sign(payload: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(payload))));
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export type AdminUser = { email: string };

/** Vérifie l'e-mail et le mot de passe auprès de Supabase, puis ouvre une session admin d'une semaine. */
export async function signIn(email: string, password: string): Promise<string | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase || !secret()) return "La base de données n'est pas encore branchée (variables Supabase manquantes).";
  const normalized = email.trim().toLowerCase();
  if (!adminEmails().includes(normalized)) return "E-mail ou mot de passe incorrect.";

  const { data, error } = await supabase.auth.signInWithPassword({ email: normalized, password });
  if (error || !data.user) return "E-mail ou mot de passe incorrect.";

  const payload = b64url(enc.encode(JSON.stringify({ email: normalized, exp: Date.now() + MAX_AGE * 1000 })));
  const token = `${payload}.${await sign(payload)}`;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
  return null;
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}

/** Renvoie l'admin connecté, ou null. */
export async function getAdmin(): Promise<AdminUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !secret()) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig || !safeEqual(sig, await sign(payload))) return null;
  try {
    const { email, exp } = JSON.parse(Buffer.from(payload, "base64url").toString()) as { email: string; exp: number };
    if (exp < Date.now() || !adminEmails().includes(email)) return null;
    return { email };
  } catch {
    return null;
  }
}

/** À appeler en tête de chaque page et action de l'admin. */
export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/connexion");
  return admin;
}
