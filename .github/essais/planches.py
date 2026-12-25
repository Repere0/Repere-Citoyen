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
T = []
for k, p in sorted((lire(B + "photos-elus/46.json").get("photos") or {}).items()) + [("S:" + x, lire(B + f"senat/photos/{x}.json").get("photo")) for x in ("04008A", "14255U")]:
    if p: print("INDEX", 0, k, "x |", p["page"]); T.append((k, base64.b64decode(p["data"].split(",", 1)[1])))
planche("Z", T, 170, 215, 4)
