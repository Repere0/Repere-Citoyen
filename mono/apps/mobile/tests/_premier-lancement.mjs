/* PREMIER LANCEMENT (13/11/2026, ADR 0009 ; 02/12/2026, onboarding en 3 étapes) : à la première ouverture, l'étape 1
 * (le logo, la promesse, le prénom facultatif) couvre l'accueil. Un test qui part de l'accueil comme un lecteur répond
 * donc d'abord « Commencer », comme lui, sans prénom. Aucune clé n'est écrite ici à la main : c'est le bouton de
 * l'application qui garde la réponse. Ouverte à la demande (Réglages, « Personnaliser »), la même aide répond aussi. */
export async function passerBienvenue(page) {
  await page.getByTestId("barriere-bienvenue").waitFor({ state: "visible", timeout: 2500 }).catch(() => {});
  if (!(await page.getByTestId("barriere-bienvenue").isVisible().catch(() => false))) return false;
  /* 10/12/2026 (porteur) : sur ordinateur, une introduction (promesse + 3 points) précède la question du prénom. */
  if (await page.getByTestId("intro-commencer").isVisible().catch(() => false)) await page.getByTestId("intro-commencer").click();
  await page.getByTestId("continuer-1").click();
  await page.getByTestId("barriere-bienvenue").waitFor({ state: "detached", timeout: 10000 });
  await page.waitForLoadState("networkidle").catch(() => {});
  return true;
}
