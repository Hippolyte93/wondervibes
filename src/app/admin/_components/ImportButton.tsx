"use client";

import { useActionState } from "react";
import { importStaticTrips } from "../actions";
import { btnPrimary } from "./ui";

export function ImportButton() {
  const [state, action, pending] = useActionState(importStaticTrips, undefined);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <button disabled={pending} className={btnPrimary}>
        {pending ? "Import en cours…" : "Importer les voyages du site"}
      </button>
      {state?.ok && <p className="text-sm font-medium text-[#1d6b36]">{state.ok}</p>}
      {state?.error && <p className="text-sm font-medium text-[#b42318]">{state.error}</p>}
    </form>
  );
}
