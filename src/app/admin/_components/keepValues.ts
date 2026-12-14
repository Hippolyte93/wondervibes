"use client";

import { startTransition, type FormEvent } from "react";

/**
 * Envoie le formulaire à une action sans le vider : avec `action={...}`, React efface
 * tous les champs après l'envoi, même quand on renvoie une erreur à corriger.
 */
export function keepValues(action: (fd: FormData) => void) {
  return (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };
}
