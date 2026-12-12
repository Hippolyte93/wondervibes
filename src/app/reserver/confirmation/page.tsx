import type { Metadata } from "next";
import { Suspense } from "react";
import { Confirmation } from "@/components/booking/Confirmation";

export const metadata: Metadata = { title: "Réservation enregistrée", robots: { index: false } };

export default function ConfirmationPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 pt-16">
      <Suspense fallback={<p>Chargement…</p>}>
        <Confirmation />
      </Suspense>
    </div>
  );
}
