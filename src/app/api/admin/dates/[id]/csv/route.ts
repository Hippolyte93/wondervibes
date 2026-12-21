import { getAdmin } from "@/lib/admin/auth";
import { getSessionDetail } from "@/lib/admin/data";
import { cashedAmount } from "@/lib/payments/pricing";

const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

const STATUS: Record<string, string> = { pending_payment: "En attente", deposit_paid: "Acompte payé", paid: "Payé", cancelled: "Annulé", refunded: "Remboursé" };

/** Liste des inscrits d'une date, au format CSV (s'ouvre dans Excel ou Google Sheets). */
export async function GET(_: Request, ctx: RouteContext<"/api/admin/dates/[id]/csv">) {
  if (!(await getAdmin())) return new Response("Non autorisé", { status: 401 });
  const { id } = await ctx.params;
  const detail = await getSessionDetail(decodeURIComponent(id));
  if (!detail) return new Response("Date introuvable", { status: 404 });

  const rows = [
    ["Référence", "Prénom", "Nom", "Téléphone", "E-mail", "Voyageurs", "Montant (FCFA)", "Payé (FCFA)", "Reste (FCFA)", "Paiement", "Statut", "Note", "Inscrit le"],
    ...detail.bookings.map((b) => [b.reference, b.first_name, b.last_name, b.phone, b.email, b.travelers, b.amount, cashedAmount(b), Math.max(0, b.amount - cashedAmount(b)), b.payment_method, STATUS[b.status] ?? b.status, b.notes, b.created_at.slice(0, 10)]),
  ];
  // Séparateur « ; » et BOM UTF-8 : Excel en français l'ouvre directement avec les accents.
  const csv = "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
  const name = `inscrits-${detail.session.trip_slug}-${detail.session.start_date}.csv`;
  return new Response(csv, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${name}"`, "cache-control": "no-store" },
  });
}
