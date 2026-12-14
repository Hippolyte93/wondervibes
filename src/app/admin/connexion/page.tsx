import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/admin/auth";
import { getSupabaseAdmin } from "@/lib/supabase";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Connexion" };

export default async function LoginPage() {
  if (await getAdmin()) redirect("/admin");
  // Noms des réglages absents (jamais leurs valeurs), pour savoir quoi corriger dans Vercel.
  const missing = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "ADMIN_EMAILS"].filter((name) => !process.env[name]?.trim());
  const configured = missing.length === 0 && Boolean(getSupabaseAdmin());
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
            La connexion n’est pas encore active. Ce déploiement ne voit pas{" "}
            {missing.length === 1 ? "la variable" : "les variables"}{" "}
            {missing.map((m, i) => (
              <span key={m}>
                {i > 0 && ", "}
                <code>{m}</code>
              </span>
            ))}
            . Vérifiez dans Vercel qu’elles sont actives pour l’environnement de ce déploiement (Production ou Preview), puis redéployez.
          </p>
        )}
      </div>
    </div>
  );
}
