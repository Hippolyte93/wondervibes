import "server-only";
import { site } from "@/lib/site";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export type Content = { title: string; intro: string; rows: [string, string][]; outro: string; links: { label: string; url: string }[] };

/** Met en page un e-mail, en version texte et en version HTML. Les textes sont échappés ici. */
export function render({ title, intro, rows, outro, links }: Content) {
  const text = [
    title,
    intro,
    rows.map(([k, v]) => `${k} : ${v}`).join("\n"),
    outro,
    links.map((l) => `${l.label} : ${l.url}`).join("\n"),
    `${site.name}\n${site.city}\n${site.phone}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  const cells = rows
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 12px 6px 0;color:#5b6878">${escapeHtml(k)}</td><td style="padding:6px 0;text-align:right;font-weight:bold">${escapeHtml(v)}</td></tr>`,
    )
    .join("");
  const buttons = links
    .map(
      (l, i) =>
        `<a href="${escapeHtml(l.url)}" style="display:inline-block;margin:0 8px 8px 0;padding:12px 20px;border-radius:24px;background:${i ? "#10263f" : "#c94a00"};color:#ffffff;font-weight:bold;text-decoration:none">${escapeHtml(l.label)}</a>`,
    )
    .join("");
  const html = `<!doctype html>
<html lang="fr">
<body style="margin:0;padding:24px 12px;background:#fdf7e7;color:#10263f;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px"><tr><td style="padding:28px 24px">
<p style="margin:0 0 16px;color:#1767b5;font-weight:bold">${escapeHtml(site.name)}</p>
<h1 style="margin:0 0 16px;font-size:26px;line-height:1.2">${escapeHtml(title)}</h1>
<p style="margin:0 0 20px;white-space:pre-line">${escapeHtml(intro)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border-top:1px solid #f4e7c5;border-bottom:1px solid #f4e7c5">${cells}</table>
${outro ? `<p style="margin:0 0 20px">${escapeHtml(outro)}</p>` : ""}
<p style="margin:0 0 12px">${buttons}</p>
<p style="margin:0;color:#5b6878;font-size:14px">${escapeHtml(site.city)}, ${escapeHtml(site.phone)}</p>
</td></tr></table>
</td></tr></table>
</body>
</html>`;
  return { text, html };
}
