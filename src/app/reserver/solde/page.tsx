import type { Metadata } from "next";
import { Suspense } from "react";
import { BalanceForm } from "@/components/booking/BalanceForm";

export const metadata: Metadata = { title: "Payer le solde de ma réservation", robots: { index: false } };

export default function SoldePage() {
  return (
    <div className="mx-auto max-w-2xl px-5 pt-16">
      <h1 className="text-4xl font-extrabold md:text-5xl">Payer ma réservation</h1>
      <p className="mt-4 text-lg text-ink/75">
        Indiquez votre référence (elle commence par WV-) et le numéro de téléphone donné lors de la réservation.
      </p>
      <div className="mt-10">
        <Suspense fallback={<p>Chargement…</p>}>
          <BalanceForm />
        </Suspense>
      </div>
    </div>
  );
}
