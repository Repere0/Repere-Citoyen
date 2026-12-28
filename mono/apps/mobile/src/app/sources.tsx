/* « D'OÙ VIENNENT CES INFORMATIONS ? » — 30/09/2026.
 *
 * La derniere etape de la progression : « Où est-ce que je peux vérifier ? ».
 * Chaque source, ce que Repere en tire, et DEUX dates distinctes : celle de la
 * source (publiee, ou relevee pour l'Assemblee) et celle ou Repere a traite
 * les fichiers. Ne jamais les confondre. */
import { Text, View } from "react-native";
import { Stack } from "expo-router";
import { dateFr, datePublication, LIBELLES } from "@repere/core";
import { LienSortant } from "../lib/composants";
import { useBureau } from "../lib/bureau";
import { PAS, TYPO } from "../lib/theme";
import { AvecDonnees, Page, Question } from "../ui/page";
import { Volet, Volets } from "../ui/volet";
import { EtatDonnees } from "../ui/etat-donnees";
import { useTheme } from "../lib/themeChoix";

type Ligne = { quoi: string; producteur?: string; licence?: string; maj?: string; releve?: string; url?: string; usage: string; aussi?: { quoi: string; producteur?: string; licence?: string; maj?: string; url?: string }[] };

export default function Sources() {
  /* P0 du 09/12/2026 : l'écran s'abonne au thème ; sans cela, la bascule clair / sombre ne le redessinait pas. */
  useTheme();
  const { bureau } = useBureau();
  return (
    <AvecDonnees rendu={r => {
      const s = (r.index && r.index.sources) || {};
      const d = r.d;
      const lignes: Ligne[] = [
        { quoi: "Les élus", ...pick(s.elus), usage: "Le maire, les adjoints, l'intercommunalité, le département et la région." },
        { quoi: "Les comptes des collectivités", ...pick(s.comptes), usage: "Ce que la commune dépense, encaisse et doit ; Repère en tire des parts « sur 100 € », annoncées comme des calculs.",
          /* 28/12/2026 : deux autres jeux du même producteur, dans la même rubrique (l'écran tient en 1 300 px). */
          aussi: [{ quoi: "Département", ...pick(s.comptes_departement) }, { quoi: "Région", ...pick(s.comptes_region) }].filter(x => x.url) },
        { quoi: "Les projets aidés par l'État", ...pick(d.srcProjets ? { ...d.srcProjets, maj: d.srcProjets.mis_a_jour_le } : s.projets), usage: "L'aide de l'État et le coût annoncé de chaque projet." },
        { quoi: "Les votes de l'Assemblée", ...pick(d.srcScrutins ? { ...d.srcScrutins, releve: d.srcScrutins.releve_le } : null), usage: "La position de votre député et le décompte de chaque vote, tels que l'Assemblée les publie." },
        { quoi: "Les Questions au Gouvernement", ...pick(s.questionsGouvernement), usage: "Les questions posées au Gouvernement et les réponses publiées par l'Assemblée nationale." },
        { quoi: "Les circonscriptions", ...pick(s.circonscriptions), usage: "À quelle circonscription appartient la commune (découpage de 2010)." },
        /* 08/10/2026 (audit) : le nom du depute vient d'un autre fichier que ses votes ; il manquait ici */
        { quoi: "Les noms des députés", ...pick(s.deputes), usage: "Le nom de votre député et sa circonscription, tels que l'Assemblée les publie." },
      ].filter(l => l.producteur);
      const traite = datePublication(r.index);
      return (
        <Page>
          <Stack.Screen options={{ title: LIBELLES.sources }} />
          <Question etiquette="Sources" question="D'où viennent ces informations ?"
            sous={traite ? `Repère a traité ces fichiers le ${dateFr(traite)}. Chaque source a sa propre date, écrite ci-dessous : c'est celle de la donnée.` : undefined} />
          <Volets>
          {lignes.map(l => (
            <Volet carte key={l.quoi} titre={l.quoi} sous={[l.producteur, l.maj ? `Données publiées le ${dateFr(l.maj)}` : l.releve ? `Données relevées le ${dateFr(l.releve)}` : null, l.licence ? `Licence : ${l.licence}` : null].filter(Boolean).join(". ")}>
              {bureau ? <Text style={[TYPO.corps, { fontWeight: "700" }]}>{l.producteur}</Text> : null}
              {bureau && l.maj ? <Text style={TYPO.note}>Données publiées le {dateFr(l.maj)}</Text> : bureau && l.releve ? <Text style={TYPO.note}>Données relevées le {dateFr(l.releve)}</Text> : null}
              {l.maj || l.releve ? null : <Text style={TYPO.note}>Ce fichier ne porte pas de date de publication que Repère puisse afficher.</Text>}
              {bureau && l.licence ? <Text style={TYPO.note}>Licence : {l.licence}</Text> : null}
              <Text style={TYPO.corps}>{l.usage}</Text>
              {l.url ? <View style={{ marginTop: PAS }}><LienSortant url={l.url} texte="Voir la donnée originale" etiquette={`Voir la donnée originale : ${l.quoi}`} /></View> : null}
              {l.aussi?.map(x => <View key={x.quoi} style={{ marginTop: PAS }}>
                <Text style={TYPO.note}>{`${x.quoi} : ${x.producteur}. Données publiées le ${x.maj ? dateFr(x.maj) : "(date non publiée)"}. Licence : ${x.licence}`}</Text>
                <LienSortant url={x.url!} texte={`Voir les comptes : ${x.quoi.toLowerCase()}`} /></View>)}
            </Volet>
          ))}
          </Volets>
          <EtatDonnees />
          <Text style={TYPO.note}>Aucune donnée n'est modifiée. Quand Repère calcule, il le dit, à côté du chiffre.</Text>
        </Page>
      );
    }} />
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function pick(x: any): { producteur?: string; licence?: string; maj?: string; releve?: string; url?: string } {
  if (!x) return {};
  /* la licence n'etait pas reprise (08/10/2026, audit) : invariant 4 */
  return { producteur: x.producteur, licence: x.licence, maj: x.maj, releve: x.releve || x.releve_le, url: x.url };
}
