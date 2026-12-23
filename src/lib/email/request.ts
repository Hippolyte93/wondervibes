import "server-only";
import { requestSummary, type RequestKind } from "@/lib/requests";
import { emailConfig, sendEmails } from "./send";
import { render } from "./template";

type QuoteRequest = {
  reference: string;
  kind: RequestKind;
  name: string;
  phone: string;
  email: string;
  message: string;
  details: Record<string, string | number>;
};

/** Prévient l'agence d'une nouvelle demande de devis. Ne lève jamais d'erreur : la demande est déjà enregistrée. */
export async function sendRequestEmail(r: QuoteRequest, origin: string) {
  try {
    const config = emailConfig();
    if (!config) return;
    const fields = Object.fromEntries(Object.entries(r.details).map(([k, v]) => [k, String(v)]));
    // Le résumé commence par une phrase adressée à l'agence, suivie d'une ligne « Libellé : valeur » par champ.
    const summary = requestSummary(r.kind, { ...fields, name: r.name, message: r.message }, r.reference);
    await sendEmails(config, [
      {
        to: config.agency,
        replyTo: r.email || undefined,
        subject: `Nouvelle demande de devis : ${r.name}, ${r.reference}`,
        ...render({
          title: r.kind === "sur-mesure" ? "Nouvelle demande de voyage sur mesure" : "Nouvelle demande entreprise ou école",
          intro: summary,
          rows: [
            ["Téléphone", r.phone],
            ["E-mail", r.email || "non renseigné"],
          ],
          outro: "",
          links: [{ label: "Voir les demandes", url: `${origin}/admin/demandes` }],
        }),
      },
    ]);
  } catch (e) {
    console.error("E-mail de demande de devis", r.reference, e);
  }
}
