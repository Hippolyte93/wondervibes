import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  const configured = Boolean(getSupabaseAdmin()) && Boolean(process.env.ADMIN_EMAILS);
  return (
    <div className="mx-auto max-w-md px-5 pt-16">
      <div className="rounded-3xl border border-ink/10 bg-white p-8 shadow-[0_12px_40px_-20px_rgba(16,38,63,0.35)]">
        <p className="font-script text-2xl text-flame">WonderVibes</p>
        <h1 className="mt-1 text-3xl font-extrabold">Espace admin</h1>
        <p className="mt-2 text-ink/70">Connectez-vous pour gérer les voyages, les dates et les inscrits.</p>
        {configured ? (
          <LoginForm />
        ) : (
          <p className="mt-6 rounded-xl bg-sand/60 p-4 text-sm text-ink/80">
            La connexion n’est pas encore active : il manque les réglages Supabase ou la liste des e-mails admin dans Vercel
            (<code>SUPABASE_URL</code>, <code>SUPABASE_SERVICE_ROLE_KEY</code>, <code>ADMIN_EMAILS</code>).
          </p>
        )}
      </div>
    </div>
  );
}
