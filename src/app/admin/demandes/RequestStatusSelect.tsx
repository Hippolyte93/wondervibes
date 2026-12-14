"use client";

import { useTransition } from "react";
import { setRequestStatus } from "../actions";

const LABELS: Record<string, string> = {
  new: "Nouvelle",
  contacted: "Contacté",
  quoted: "Devis envoyé",
  won: "Gagnée",
  lost: "Perdue",
};

export function RequestStatusSelect({ id, status }: { id: string; status: string }) {
  const [pending, start] = useTransition();
  return (
    <select
      aria-label="Statut de la demande"
      defaultValue={status}
      disabled={pending}
      onChange={(e) => {
        const v = e.target.value;
        start(() => setRequestStatus(id, v));
      }}
      className={`rounded-lg border px-2 py-1.5 text-sm font-semibold ${status === "new" ? "border-flame/40 bg-flame/10 text-[#a33a00]" : "border-ink/15 bg-white"}`}
    >
      {Object.entries(LABELS).map(([v, l]) => (
        <option key={v} value={v}>
          {l}
        </option>
      ))}
    </select>
  );
}
