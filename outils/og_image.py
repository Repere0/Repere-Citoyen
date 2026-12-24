"""IMAGE DE PARTAGE (porteur, 09/12/2026) : 1200 x 630, fond sombre de l'application, le logo (proportions de
mono/apps/mobile/src/ui/logo.tsx), « Repère » et « La vie publique, près de chez vous. » en blanc, police Inter.
Usage : python3 outils/og_image.py mono/apps/mobile/public/og-image.jpg
Images par écran (24/12/2026) : python3 outils/og_image.py --ecrans. Titre et pied lus dans scripts/seo.mjs (PAGES) ; la liste des textes
dessinés est écrite dans public/og/textes.json, qu'un test compare à PAGES : un titre changé sans refaire l'image fait échouer la CI."""
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

FOND, ENCRE = (9, 9, 11), (255, 255, 255)  # palette.ts : sol sombre, encre sombre
POLICES = "mono/apps/mobile/node_modules/@expo-google-fonts/inter/"
K = 3  # dessin trois fois plus grand, puis réduit : bords lisses

def logo(d, cx, cy, taille):
    def anneau(diametre, epaisseur, couleur):
        r = diametre / 2
        d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=couleur, width=round(epaisseur))
    anneau(taille, taille * 0.11, ENCRE)
    gris = tuple(round(0.7 * e + 0.3 * f) for e, f in zip(ENCRE, FOND))  # opacité 0,7 du logo
    anneau(taille * 0.56, max(1, taille * 0.08), gris)
    p = taille * 0.26 / 2
    d.ellipse([cx - p, cy - p, cx + p, cy + p], fill=ENCRE)

def main(sortie):
    W, H = 1200 * K, 630 * K
    img = Image.new("RGB", (W, H), FOND)
    d = ImageDraw.Draw(img)
    marge = 96 * K
    taille = 132 * K
    logo(d, marge + taille / 2, 170 * K, taille)
    titre = ImageFont.truetype(POLICES + "700Bold/Inter_700Bold.ttf", 96 * K)
    d.text((marge + taille + 40 * K, 170 * K), "Repère", font=titre, fill=ENCRE, anchor="lm")
    slogan = ImageFont.truetype(POLICES + "600SemiBold/Inter_600SemiBold.ttf", 68 * K)
    d.text((marge, 360 * K), "La vie publique,", font=slogan, fill=ENCRE, anchor="ls")
    d.text((marge, 450 * K), "près de chez vous.", font=slogan, fill=ENCRE, anchor="ls")
    img.resize((1200, 630), Image.LANCZOS).save(sortie, "JPEG", quality=90, optimize=True, progressive=False)

def lignes(d, texte, police, largeur):
    out = [""]
    for mot in texte.split():
        essai = (out[-1] + " " + mot).strip()
        if d.textlength(essai, font=police) <= largeur: out[-1] = essai
        else: out.append(mot)
    return [l for l in out if l]

def ecran(sortie, titre, pied):
    """Le titre entier, jamais coupé : la taille baisse jusqu'à tenir en trois lignes."""
    W, H, M = 1200 * K, 630 * K, 80 * K
    img = Image.new("RGB", (W, H), FOND); d = ImageDraw.Draw(img)
    logo(d, M + 32 * K, 112 * K, 64 * K)
    d.text((M + 84 * K, 112 * K), "Repère", font=ImageFont.truetype(POLICES + "700Bold/Inter_700Bold.ttf", 44 * K), fill=ENCRE, anchor="lm")
    for taille in (96, 84, 72):
        f = ImageFont.truetype(POLICES + "700Bold/Inter_700Bold.ttf", taille * K); ls = lignes(d, titre, f, W - 2 * M)
        if len(ls) <= 3: break
    assert len(ls) <= 3, titre
    y = 330 * K - (len(ls) - 1) * taille * K * 0.56
    for l in ls: d.text((M, y), l, font=f, fill=ENCRE, anchor="lm"); y += taille * K * 1.12
    p = ImageFont.truetype(POLICES + "500Medium/Inter_500Medium.ttf", 30 * K)
    assert d.textlength(pied, font=p) <= W - 2 * M, pied
    d.line([M, 520 * K, W - M, 520 * K], fill=(63, 63, 70), width=2 * K)
    d.text((M, 562 * K), pied, font=p, fill=(161, 161, 170), anchor="lm")
    img.resize((1200, 630), Image.LANCZOS).save(sortie, "JPEG", quality=88, optimize=True)

def ecrans():
    pages = json.loads(subprocess.check_output(["node", "--input-type=module", "-e",
        "import { PAGES } from './mono/apps/mobile/scripts/seo.mjs'; console.log(JSON.stringify(PAGES))"]))
    d = "mono/apps/mobile/public/og"; os.makedirs(d, exist_ok=True)
    for p in pages: ecran(f"{d}/{p['chemin']}.jpg", p["titre"], p["pied"])
    with open(f"{d}/textes.json", "w") as f: json.dump({p["chemin"]: [p["titre"], p["pied"]] for p in pages}, f, ensure_ascii=False, indent=1)

if __name__ == "__main__":
    ecrans() if sys.argv[1] == "--ecrans" else main(sys.argv[1])
