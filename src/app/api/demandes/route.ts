import { NextResponse, after } from "next/server";
import { sendRequestEmail } from "@/lib/email/request";
import { siteOrigin } from "@/lib/payments/service";
import { getSupabaseAdmin } from "@/lib/supabase";
import {
  PRO_GROUP_MAX,
  SMALL_GROUP_MAX,
  budgetRanges,
  durations,
  groupTypes,
  guideOptions,
  orgTypes,
  proActivities,
  type RequestKind,
} from "@/lib/requests";

function str(v: unknown, max = 120) {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}

const isIn = (options: { value: string }[], v: string) => options.some((o) => o.value === v);

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requête invalide." }, { status: 400 });
  }

  const kind = str(body.kind) as RequestKind;
  if (kind !== "sur-mesure" && kind !== "entreprise-ecole") {
    return NextResponse.json({ error: "Type de demande inconnu." }, { status: 400 });
  }

  const name = str(body.name);
  const phone = str(body.phone, 30);
  const email = str(body.email, 200);
  const people = Number(body.people);
  const period = str(body.period);
  const duration = str(body.duration);
  const destinations = str(body.destinations, 500);
  const message = str(body.message, 2000);

  const errors: Record<string, string> = {};
  if (!name) errors.name = "Indiquez votre nom.";
  if (phone.replace(/\D/g, "").length < 8) errors.phone = "Indiquez un numéro de téléphone ou WhatsApp valide.";
  if (email && !/^\S+@\S+\.\S+$/.test(email)) errors.email = "Cette adresse e-mail n'est pas valide.";
  if (duration && !isIn(durations, duration)) errors.duration = "Choisissez une durée dans la liste.";

  let details: Record<string, string | number> = { people, period, duration, destinations };

  if (kind === "sur-mesure") {
    const groupType = str(body.groupType);
    const guide = str(body.guide);
    const budget = str(body.budget);
    if (!isIn(groupTypes, groupType)) errors.groupType = "Dites-nous avec qui vous voyagez.";
    if (!Number.isInteger(people) || people < 1 || people > SMALL_GROUP_MAX)
      errors.people = `Indiquez entre 1 et ${SMALL_GROUP_MAX} voyageurs. Au-delà, écrivez-nous sur WhatsApp.`;
    if (!isIn(guideOptions, guide)) errors.guide = "Choisissez une formule.";
    if (budget && !isIn(budgetRanges, budget)) errors.budget = "Choisissez un budget dans la liste.";
    details = { ...details, groupType, guide, budget };
  } else {
    const orgType = str(body.orgType);
    const orgName = str(body.orgName, 200);
    const role = str(body.role);
    const activity = str(body.activity);
    if (!isIn(orgTypes, orgType)) errors.orgType = "Précisez s'il s'agit d'une entreprise ou d'une école.";
    if (!orgName) errors.orgName = "Indiquez le nom de votre structure.";
    if (!isIn(proActivities[orgType] ?? [], activity)) errors.activity = "Choisissez le type de sortie.";
    if (!Number.isInteger(people) || people < 1 || people > PRO_GROUP_MAX)
      errors.people = "Indiquez le nombre approximatif de participants.";
    details = { ...details, orgType, orgName, role, activity };
  }

  if (Object.keys(errors).length) return NextResponse.json({ errors }, { status: 422 });

  const reference = `${kind === "sur-mesure" ? "SM" : "PRO"}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;

  // Sans Supabase configuré, la demande n'est pas enregistrée : le formulaire
  // invite alors le client à l'envoyer sur WhatsApp pour qu'elle ne se perde pas.
  const supabase = getSupabaseAdmin();
  if (!supabase) return NextResponse.json({ reference, stored: false });

  const { error } = await supabase.from("requests").insert({
    reference,
    kind,
    name,
    phone,
    email: email || null,
    message,
    details,
  });
  if (error) {
    console.error("Supabase insert failed", error.message);
    return NextResponse.json({ reference, stored: false });
  }
  const origin = siteOrigin(request);
  after(() => sendRequestEmail({ reference, kind, name, phone, email, message, details }, origin));
  return NextResponse.json({ reference, stored: true });
}
