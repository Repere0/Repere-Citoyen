"""IMAGE DE PARTAGE (porteur, 09/12/2026) : 1200 x 630, fond sombre de l'application, le logo (proportions de
mono/apps/mobile/src/ui/logo.tsx), « Repère » et « La vie publique, près de chez vous. » en blanc, police Inter.
Usage : python3 outils/og_image.py mono/apps/mobile/public/og-image.jpg"""
import sys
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

if __name__ == "__main__":
    main(sys.argv[1])
