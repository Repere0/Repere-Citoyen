import { Pressable, Text, Platform } from "react-native";
import { enfonce } from "./mouvement";

type Props = {
  csv: string;
  nomFichier: string;
  libelle?: string;
  desactive?: boolean;
};

/** Petit bouton autonome pour télécharger un CSV sur le web; prêt à être placé dans les écrans.
 * La création du Blob n'a lieu qu'au clic. Ce composant n'ajoute aucun élément à la mise en page. */
export function BoutonExport({ csv, nomFichier, libelle = "Exporter en CSV", desactive = false }: Props) {
  const telecharger = () => {
    if (Platform.OS !== "web" || desactive) return;
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const lien = document.createElement("a");
    lien.href = url;
    lien.download = nomFichier.toLowerCase().endsWith(".csv") ? nomFichier : `${nomFichier}.csv`;
    lien.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={libelle}
      disabled={desactive || Platform.OS !== "web"}
      onPress={telecharger}
      style={({ pressed }) => enfonce(pressed)}
    >
      <Text>{libelle}</Text>
    </Pressable>
  );
}
