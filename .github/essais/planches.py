# ESSAI (porteur, 25/12/2026, D27 v2), lecture seule : planches des photos DEJA PUBLIEES, pour relire logos et scenes de campagne.
import base64, io, json, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw
B = "https://repereapp.netlify.app/data/"
def lire(f):
    try: return json.load(urllib.request.urlopen(urllib.request.Request(B + f, headers={"user-agent": "repere-citoyen (essai)"}), timeout=40))
    except Exception as e: print("ECHEC", f, e); return {}
dep = lire("deputes.json")["deputes"]; noms = {d["acteurRef"]: d["nom"] for d in dep.values()}
T = []
deps = sorted({k.rsplit("-", 1)[0] for k in dep})
with ThreadPoolExecutor(8) as ex:
    for d, r in zip(deps, ex.map(lambda d: lire(f"photos-elus/{d}.json"), deps)):
        T += [(k, noms.get(k, k), p) for k, p in sorted((r.get("photos") or {}).items())]
    m = lire("senat/photos/index.json").get("matricules", []); sen = {s["id"].upper(): s["nom"] for s in lire("senateurs.json").get("senateurs", [])}
    T += [("S:" + x, sen.get(x, x), r["photo"]) for x, r in zip(m, ex.map(lambda x: lire(f"senat/photos/{x}.json"), m)) if r.get("photo")]
print("TOTAL", len(T))
for i, (k, n, p) in enumerate(T): print("INDEX", i, k, n, "|", p.get("page"))
W, H, C, L = 170, 215, 8, 5
for s in range(0, len(T), C * L):
    im = Image.new("RGB", (W * C, H * L), "white"); dr = ImageDraw.Draw(im)
    for j, (k, n, p) in enumerate(T[s:s + C * L]):
        x, y = j % C * W, j // C * H
        try: a = Image.open(io.BytesIO(base64.b64decode(p["data"].split(",", 1)[1]))).convert("RGB"); a.thumbnail((W - 6, H - 18)); im.paste(a, (x + 3, y + 14))
        except Exception as e: dr.text((x + 3, y + 40), "illisible", fill="red")
        dr.text((x + 3, y + 1), f"{s + j} {n[:20]}", fill="black")
    b = io.BytesIO(); im.save(b, "JPEG", quality=72); t = base64.b64encode(b.getvalue()).decode()
    for q in range(0, len(t), 4000): print("IMG", s // (C * L), t[q:q + 4000])
