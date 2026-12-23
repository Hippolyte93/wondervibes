import "server-only";
import nodemailer from "nodemailer";
import { site } from "@/lib/site";

// Envoi des e-mails du site par SMTP. Deux adresses séparées, réglées dans Vercel (rien à modifier dans le code) :
// EMAIL_SENDER envoie (avec EMAIL_SENDER_PASSWORD), EMAIL_AGENCY reçoit les avis destinés à l'agence.
// L'adresse de réception n'apparaît jamais dans les e-mails des clients : leurs réponses vont à EMAIL_SENDER.
// Voir docs/emails.md.

/** Serveurs d'envoi connus, d'après la fin de l'adresse. Pour un autre fournisseur : EMAIL_SMTP_HOST et EMAIL_SMTP_PORT. */
const ICLOUD = { host: "smtp.mail.me.com", port: 587 };
const SERVERS: Record<string, { host: string; port: number }> = {
  "icloud.com": ICLOUD,
  "me.com": ICLOUD,
  "mac.com": ICLOUD,
  "gmail.com": { host: "smtp.gmail.com", port: 465 },
};

export type EmailMessage = { to: string; subject: string; text: string; html: string; replyTo?: string };

/** Réglages d'envoi, ou null (avec la raison dans les logs) tant qu'ils ne sont pas dans Vercel. */
export function emailConfig() {
  const address = process.env.EMAIL_SENDER?.trim();
  const password = process.env.EMAIL_SENDER_PASSWORD?.replace(/\s/g, "");
  // Google affiche son mot de passe d'application avec des espaces : retirés ci-dessus.
  if (!address || !password) {
    console.warn("E-mail non envoyé : EMAIL_SENDER ou EMAIL_SENDER_PASSWORD manque dans les variables d'environnement.");
    return null;
  }
  const known = SERVERS[address.split("@")[1]?.toLowerCase() ?? ""];
  const host = process.env.EMAIL_SMTP_HOST?.trim() || known?.host;
  if (!host) {
    console.error("E-mail non envoyé : serveur d'envoi inconnu pour cette adresse, renseignez EMAIL_SMTP_HOST.");
    return null;
  }
  const port = Number(process.env.EMAIL_SMTP_PORT) || known?.port || 587;
  /** Boîte qui reçoit les avis de paiement et les demandes de devis. */
  const agency = process.env.EMAIL_AGENCY?.trim() || address;
  return { address, password, host, port, agency };
}

export type EmailConfig = NonNullable<ReturnType<typeof emailConfig>>;

/** Envoie les messages l'un après l'autre. Un échec est noté dans les logs et n'empêche pas les suivants. */
export async function sendEmails(config: EmailConfig, messages: EmailMessage[]) {
  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    requireTLS: config.port !== 465, // jamais de mot de passe sur une connexion non chiffrée
    auth: { user: config.address, pass: config.password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  for (const { to, ...message } of messages) {
    try {
      await transport.sendMail({
        ...message,
        from: { name: site.name, address: config.address },
        to: { name: "", address: to }, // forme objet : l'adresse saisie par le client n'est jamais lue comme une liste
      });
      console.info("E-mail envoyé :", message.subject);
    } catch (e) {
      const { code, response, message: detail } = e as { code?: string; response?: string; message?: string };
      console.error("E-mail non envoyé :", message.subject, code ?? "", response ?? detail ?? e);
    }
  }
  transport.close();
}
