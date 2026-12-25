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
dep = lire(B + "deputes.json")["deputes"]; noms = {d["acteurRef"]: d["nom"] for d in dep.values()}; ou = {d["acteurRef"]: k.rsplit("-", 1)[0] for k, d in dep.items()}
sen = {s["id"].upper(): s["nom"] for s in lire(B + "senateurs.json").get("senateurs", [])}
# 1. Les planches abimees du premier essai.
def paquet(d): return sorted((lire(B + f"photos-elus/{d}.json").get("photos") or {}).items())
import sys
L = json.load(open(".github/essais/liste.json"))
def pub(k):
    if k.startswith("S:"): return lire(B + f"senat/photos/{k[2:]}.json").get("photo")
    d = k[1:3] if k.startswith("M") else ou[k]
    return dict(paquet_cache.setdefault(d, paquet(d))).get(k)
paquet_cache = {}
T = [(f"{k} {noms.get(k) or sen.get(k[2:]) or ''}", base64.b64decode(pub(k)["data"].split(",", 1)[1])) for k in L["relire"] if pub(k)]
for s in range(0, len(T), 40): planche(f"R{s//40}", T[s:s + 40], 170, 215, 8)
# 2. Les douteuses en grand, et les rechanges.
C = "https://commons.wikimedia.org/w/api.php?format=json&action=query&"
def titre(p): return urllib.parse.unquote(p["page"].split("/wiki/", 1)[1]).replace("_", " ")
def infos(ts, w):
    r = lire(C + f"prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth={w}&titles=" + urllib.parse.quote("|".join(ts)))
    return [x for x in r.get("query", {}).get("pages", {}).values() if x.get("imageinfo")]
g = []
for k in L["douteuses"]:
    p = pub(k)
    for x in infos([titre(p)], 330) if p else []: g.append((f"{k} {noms.get(k) or sen.get(k[2:])}", brut(x["imageinfo"][0]["thumburl"])))
for s in range(0, len(g), 12): planche(f"G{s//12}", g[s:s + 12], 330, 400, 4)
SP = "https://query.wikidata.org/sparql?format=json&query="
def sparql(q): return lire(SP + urllib.parse.quote(q)).get("results", {}).get("bindings", [])
cible = L["retirer"] + L["douteuses"]
vd = " ".join(f'"{k[2:]}"' for k in cible if k.startswith("PA"))
cat = {"PA" + b["id"]["value"]: b["c"]["value"] for b in sparql(f"SELECT ?id ?c WHERE {{ VALUES ?id {{ {vd} }} ?p wdt:P4123 ?id ; wdt:P373 ?c . }}")}
for b in sparql('SELECT ?id ?c WHERE { ?p wdt:P1808 ?id ; wdt:P373 ?c . FILTER(STRSTARTS(STR(?id), "senateur/")) }'):
    m = re.search(r"(\d{5}[a-z])$", b["id"]["value"], re.I)
    if m and "S:" + m[1].upper() in cible: cat["S:" + m[1].upper()] = b["c"]["value"]
A = []; n = 0
for k in cible:
    if k not in cat: print("SANSCAT", k, noms.get(k) or sen.get(k[2:])); continue
    r = lire(C + "list=categorymembers&cmtype=file&cmlimit=40&cmtitle=" + urllib.parse.quote("Category:" + cat[k]))
    ts = [m["title"] for m in r.get("query", {}).get("categorymembers", []) if re.search(r"\.jpe?g$|\.png$|\.webp$", m["title"], re.I) and not re.search(r"signature|logo", m["title"], re.I)][:12]
    actuelle = titre(pub(k)) if pub(k) else ""
    for x in infos(ts, 160) if ts else []:
        md = x["imageinfo"][0].get("extmetadata", {}); lic = md.get("LicenseShortName", {}).get("value", "")
        if x["title"] == actuelle: continue
        print("ALT", n, k, noms.get(k) or sen.get(k[2:]), "|", lic, "|", x["title"]); A.append((f"{n} {k} {(noms.get(k) or sen.get(k[2:]))}", brut(x["imageinfo"][0]["thumburl"], 2))); n += 1
        time.sleep(.15)
for s in range(0, len(A), 40): planche(f"A{s//40}", A[s:s + 40], 170, 215, 8)
