"use client";

import { useState, useTransition } from "react";
import { deleteTrip } from "../actions";

/** Supprime définitivement un voyage (et ses dates), après confirmation. */
export function DeleteTripButton({ slug, title }: { slug: string; title: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!confirm(`Supprimer définitivement « ${title} » et toutes ses dates ? Cette action est irréversible.`)) return;
          start(async () => setError((await deleteTrip(slug))?.error));
        }}
        className="rounded-full border-2 border-[#b42318]/30 px-5 py-2 font-semibold text-[#b42318] hover:bg-[#b42318] hover:text-white disabled:opacity-50"
      >
        {pending ? "Suppression…" : "Supprimer ce voyage"}
      </button>
      {error && <p role="alert" className="mt-3 text-sm font-medium text-[#b42318]">{error}</p>}
    </div>
  );
}
