/* LE SITE OFFICIEL DE LA MAIRIE (D28, ADR 0005) : un lien externe, lu dans l'annuaire DILA
   (data/mairies-idf.json). Sans adresse declaree, pas de ligne : rien n'est devine.
   D84 : pas de ligne quand la commune a des actualites de flux publiees (la carte les
   montre, avec son propre lien vers le site). Le libelle reste celui de l'ADR 0005 : ce
   n'est pas une page d'actualites, rien ne dit qu'elle en a.
   `toujours` (25/12/2026) : la suite d'une absence (délibérations) montre ce lien même quand un flux existe. */
import { useEffect, useState } from "react";
import { actusFlux, chargerActuellesRss, chargerMairies } from "../lib/donnees";
import { ouvrirLien } from "../lib/ouvrir-lien";
import { aujourdhui } from "./cette-semaine-commune";
import { LienFleche } from "./liens-premium";

export function SiteMairie({ insee, toujours = false }: { insee: string; toujours?: boolean }) {
  const [site, setSite] = useState<string | null>(null);
  const [avecFlux, setAvecFlux] = useState(false);
  useEffect(() => {
    let vivant = true;
    chargerMairies().then(r => {
      const c = r.donnees ? (r.donnees as { communes?: Record<string, { site?: string }> }).communes?.[insee] : undefined;
      if (vivant) setSite(c && typeof c.site === "string" && /^https?:\/\//.test(c.site) ? c.site : null);
    }).catch(() => {});
    chargerActuellesRss().then(r => {
      if (vivant) setAvecFlux(actusFlux(r.donnees, insee, aujourdhui()).length > 0);
    }).catch(() => {});
    return () => { vivant = false; };
  }, [insee]);
  if (!site || (avecFlux && !toujours)) return null;
  /* 09/12/2026 (porteur, hotfix premium) : un lien discret avec une flèche, plus un bouton massif. */
  return <LienFleche texte="Site officiel de la mairie" icone="globe-outline" onPress={() => ouvrirLien(site)} />;
}
