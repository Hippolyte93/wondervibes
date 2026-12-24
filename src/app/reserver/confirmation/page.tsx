import type { Metadata } from "next";
import { Suspense } from "react";
import { Confirmation, PaymentStatus } from "@/components/booking/Confirmation";
import { getSupabaseAdmin } from "@/lib/supabase";
import { sessionLabel } from "@/lib/trips";
import { balanceDeadline, settingsForTrip } from "@/lib/payments/pricing";
import { loadPaymentSettings } from "@/lib/payments/settings";
import { getUpcomingTrips, loadTrips } from "@/lib/upcoming";

export const metadata: Metadata = { title: "Réservation enregistrée", robots: { index: false } };

/** État réel de la réservation, lu dans la base (après un paiement en ligne). */
async function BookingResult({ searchParams }: { searchParams: PageProps<"/reserver/confirmation">["searchParams"] }) {
  const params = await searchParams;
  const ref = typeof params.ref === "string" ? params.ref.slice(0, 20).toUpperCase() : "";
  const supabase = getSupabaseAdmin();
  const booking =
    supabase && /^WV-[0-9A-F]{8}$/.test(ref)
      ? (
          await supabase
            .from("bookings")
            .select("reference, trip_slug, session_id, start_date, travelers, amount, paid_amount, status, first_name")
            .eq("reference", ref)
            .maybeSingle()
        ).data
      : null;

  if (!booking || params.demo === "1") {
    // Mode démo (ou base non branchée) : on affiche ce que le formulaire a transmis.
    return <Confirmation trips={await getUpcomingTrips()} />;
  }

  const [trips, settings] = await Promise.all([loadTrips(), loadPaymentSettings()]);
  const trip = trips.find((t) => t.slug === booking.trip_slug);
  const session = trip?.sessions.find((s) => s.id === booking.session_id);
  return (
    <PaymentStatus
      reference={booking.reference}
      firstName={booking.first_name}
      tripTitle={trip?.title ?? booking.trip_slug}
      dateLabel={session ? sessionLabel(session) : null}
      travelers={booking.travelers}
      total={booking.amount}
      paid={booking.paid_amount ?? 0}
      status={booking.status}
      balanceDeadline={session ? balanceDeadline(session.startDate, session.endDate, settingsForTrip(settings, trip).balance) : null}
    />
  );
}

export default function ConfirmationPage({ searchParams }: PageProps<"/reserver/confirmation">) {
  return (
    <div className="mx-auto max-w-2xl px-5 pt-16">
      <Suspense fallback={<p>Chargement…</p>}>
        <BookingResult searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
