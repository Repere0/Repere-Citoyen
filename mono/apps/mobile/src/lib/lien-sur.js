/* LIEN SUR (01/12/2026, mega-patch securite, lot C ; tests/liens.test.mjs). Rend le lien s'il peut etre ouvert,
 * sinon null. Seuls https: (sites officiels) et mailto: (contact) sont permis : jamais javascript:, data:,
 * intent:, file:, http: en clair, ni un schema d'application. Un lien refuse ne s'ouvre pas, sans bruit. */
export function lienSur(url) {
  if (typeof url !== "string") return null;
  const u = url.trim();
  if (!u || /[\u0000-\u001f\u007f\s]/.test(u)) return null;
  let p;
  try { p = new URL(u); } catch { return null; }
  if (p.protocol === "https:") return p.hostname && !p.username && !p.password ? u : null;
  if (p.protocol === "mailto:") return /^mailto:[^@\s]+@[^@\s]+/.test(u) ? u : null;
  return null;
}

/* 28/12/2026 (porteur) : un PDF se dit avant de s'ouvrir. L'adresse seule en décide ; un PDF servi sans « .pdf » n'est pas reconnu. */
export function mentionPdf(url) {
  try { return /\.pdf$/i.test(new URL(String(url)).pathname) ? " (PDF)" : ""; } catch { return ""; }
}
