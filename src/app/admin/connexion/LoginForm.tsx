"use client";

import { keepValues } from "../_components/keepValues";
import { useActionState } from "react";
import { login } from "../actions";
import { btnPrimary, inputClass } from "../_components/ui";

export function LoginForm() {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} onSubmit={keepValues(action)} className="mt-6 space-y-4">
      <label className="block text-sm font-semibold">
        E-mail
        <input name="email" type="email" autoComplete="username" required className={inputClass} />
      </label>
      <label className="block text-sm font-semibold">
        Mot de passe
        <input name="password" type="password" autoComplete="current-password" required className={inputClass} />
      </label>
      {state?.error && (
        <p role="alert" className="text-sm font-medium text-[#b42318]">
          {state.error}
        </p>
      )}
      <button disabled={pending} className={`${btnPrimary} w-full`}>
        {pending ? "Connexion…" : "Se connecter"}
      </button>
    </form>
  );
}
