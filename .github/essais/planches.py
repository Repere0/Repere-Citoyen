from PIL import Image; import glob, base64, io
def pl(fs, w, nom):
    I = [Image.open(f).convert("RGB") for f in fs]; I = [i.resize((w, i.height * w // i.width)) for i in I]
    for k in range(0, len(I), 6):
        J = I[k:k+6]; o = Image.new("RGB", ((w + 8) * len(J), max(i.height for i in J)), "grey"); x = 0
        for i in J: o.paste(i, (x, 0)); x += w + 8
        b = io.BytesIO(); o.save(b, "JPEG", quality=72); t = base64.b64encode(b.getvalue()).decode()
        for a in range(0, len(t), 4000): print(f"@@{nom}{k//6} {t[a:a+4000]}")
g = lambda p: sorted(glob.glob("/tmp/pw/cap/" + p))
pl(g("carte-*.png"), 330, "cartes"); pl(g("Montreuil-*.png") + g("sans*.png") + g("depute*.png") + g("Paris-argent*"), 330, "ecrans")
