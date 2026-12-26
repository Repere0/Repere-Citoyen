/* PREMIER LANCEMENT (26/12/2026, ADR 0042) : plus rien ne couvre l'accueil. Cette aide ne répond à la question du prénom que si un test l'a
 * ouverte (Réglages, « Personnaliser »), par le bouton de l'application ; sinon elle ne fait rien. */
export async function passerBienvenue(page) {
  if (!(await page.getByTestId("barriere-bienvenue").isVisible().catch(() => false))) return false;
  await page.getByTestId("continuer-1").click();
  await page.getByTestId("barriere-bienvenue").waitFor({ state: "detached", timeout: 10000 });
  await page.waitForLoadState("networkidle").catch(() => {});
  return true;
}
