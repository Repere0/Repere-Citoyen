/* LES PAGES D'ENGAGEMENT, CHARGÉES À LEUR OUVERTURE (28/12/2026). Trois écrans partagent la même page et le même texte : sans ce détour, l'outil de
 * construction les range dans le code que TOUS les écrans chargent (22 Ko, tests/poids-web.mjs). Rien ne change à l'écran. */
import { lazy, Suspense } from "react";
import type { CleTexte } from "../lib/textes-publics";
import { Page } from "./page";
import { SquelettesListe } from "./squelette";

const Corps = lazy(() => import("./engagements").then(m => ({ default: m.PageEngagement })));
export function PageEngagement({ cle }: { cle: CleTexte }) {
  return <Suspense fallback={<Page><SquelettesListe n={4} /></Page>}><Corps cle={cle} /></Suspense>;
}

/* 02/01/2027 : « Avant de commencer » lit les mêmes textes, donc le même paquet. */
const Avant = lazy(() => import("./engagements").then(m => ({ default: m.AvantDeCommencer })));
export function PageAvantDeCommencer() {
  return <Suspense fallback={<Page><SquelettesListe n={4} /></Page>}><Avant /></Suspense>;
}
