# ESSAI (porteur, 25/12/2026, D27 v2), lecture seule : photos a revoir, et images libres de rechange dans Commons.
import base64, io, json, re, time, urllib.parse, urllib.request
from PIL import Image, ImageDraw
UA = {"user-agent": "Repere/1.0 (application civique ; donnees publiques ; https://repereapp.netlify.app)"}
B = "https://repereapp.netlify.app/data/"
def brut(u, n=4):
    for i in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read()
        except Exception as e:
            if i == n - 1: print("ECHEC", u[:150], e); return b"{}"
            time.sleep(3 * 3 ** i)
lire = lambda u: json.loads(brut(u))
def planche(nom, T, W, H, C):
    im = Image.new("RGB", (W * C, H * ((len(T) + C - 1) // C)), "white"); dr = ImageDraw.Draw(im)
    for j, (t, o) in enumerate(T):
        x, y = j % C * W, j // C * H; dr.text((x + 3, y + 1), t.encode("latin-1", "replace").decode("latin-1")[:W // 6], fill="black")
        try: a = Image.open(io.BytesIO(o)).convert("RGB"); a.thumbnail((W - 6, H - 18)); im.paste(a, (x + 3, y + 14))
        except Exception as e: dr.text((x + 3, y + 40), "illisible", fill="red")
    b = io.BytesIO(); im.save(b, "JPEG", quality=74); t = base64.b32encode(b.getvalue()).decode()
    for q in range(0, len(t), 4000): print("IMG", nom, t[q:q + 4000])
# 25/12/2026 : les six cas laisses au porteur ; l'image actuelle (A) puis toutes celles que Commons porte a ce nom.
API = "https://commons.wikimedia.org/w/api.php?format=json&action=query&"
Q = urllib.parse.quote
CAS = {"DRA": ("Nicolas Dragon", "Nicolas Dragon (cropped).jpg"), "DAV": ("Hendrik Davi", None), "DEL": ("Sébastien Delogu", "Sébastien Delogu (cropped).jpg"),
       "OZI": ("Nathalie Oziol", "Nathalie Oziol 2024.jpg"), "BON": ("Nicolas Bonnet", "Nicolas Bonnet Portrait 2024-06-15 TW.jpg"), "BEN": ("Guy Benarroche", "JDE2024 8056 cropped Guy Benarroche.jpg")}
for code, (nom, actuel) in CAS.items():
    noms = ["File:" + actuel] if actuel else []
    r = lire(API + "list=search&srnamespace=6&srlimit=40&srsearch=" + Q('"%s"' % nom)); noms += [x["title"] for x in r.get("query", {}).get("search", [])]
    for c in (nom, nom + " (politician)", nom + " (homme politique)"):
        r = lire(API + "list=categorymembers&cmtype=file&cmlimit=60&cmtitle=" + Q("Category:" + c)); noms += [x["title"] for x in r.get("query", {}).get("categorymembers", [])]
    noms = [n for i, n in enumerate(noms) if n not in noms[:i] and re.search(r"\.(jpe?g|png)$", n, re.I)][:24]; T = []
    for i in range(0, len(noms), 12):
        r = lire(API + "prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=240&titles=" + Q("|".join(noms[i:i + 12])))
        for pg in r.get("query", {}).get("pages", {}).values():
            ii = (pg.get("imageinfo") or [{}])[0]; m = ii.get("extmetadata", {}); g = lambda k: re.sub("<[^>]+>", "", m.get(k, {}).get("value", "")).strip().replace("\n", " ")[:90]
            if ii.get("thumburl"):
                k = len(T) + 1; T.append((f"{code}{k}", brut(ii["thumburl"]))); time.sleep(.6)
                print("INDEX", f"{code}{k}", "|", pg["title"], "|", g("LicenseShortName"), "|", g("Artist")[:40], "|", g("DateTimeOriginal")[:20], "|", g("ImageDescription"))
    if T: planche(code, T, 200, 250, 5)
