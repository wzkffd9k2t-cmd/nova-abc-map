"""Build public/bank-branches/data.json from the raw FDIC files that fetch.py saved.

Usage: python3 build.py RAW_DIR COUNTY_ZIP OUT_JSON
  COUNTY_ZIP: Census cb_2023_us_county_500k.zip (used to check that pins fall in the right county)

Rules
- Scope follows the FDIC Summary of Deposits (SOD): service types 24 to 28 and 99 are not surveyed, so
  they are left out of openings, closings and the current count. Credit unions are left out.
- A branch is one FDIC UNINUM. It keeps that number through mergers and relocations.
- Openings and closings are FDIC history codes 711 and 721. An office opened and closed within 10 days is a
  charter or event formality and is dropped. An "opening" of an office already in an earlier SOD is dropped.
- Pins: FDIC coordinates marked EXACT first, then the Census geocoder, then older FDIC coordinates.
"""
import csv, io, json, math, pathlib, re, sys, urllib.request, uuid
from collections import Counter, defaultdict
from datetime import date

import shapefile
from shapely.geometry import Point, shape

RAW, COUNTY_ZIP, OUT = pathlib.Path(sys.argv[1]), sys.argv[2], pathlib.Path(sys.argv[3])
NAMES = {"51013": "Arlington", "51059": "Fairfax County", "51107": "Loudoun", "51153": "Prince William",
         "51179": "Stafford", "51510": "Alexandria", "51600": "Fairfax City", "51610": "Falls Church",
         "51683": "Manassas", "51685": "Manassas Park", "11001": "Washington, DC", "24031": "Montgomery",
         "24033": "Prince George's", "24027": "Howard", "24003": "Anne Arundel", "24005": "Baltimore County",
         "24510": "Baltimore City"}
CODES = list(NAMES)
Y0, Y1 = 2017, 2026
OUT_OF_SCOPE = {24, 25, 26, 27, 28, 99}
TYPES = {11: "Full service", 12: "Full service, retail (in-store)", 13: "Full service, home banking",
         21: "Limited service, administrative", 22: "Limited service, military", 23: "Drive-through or detached",
         29: "Mobile or seasonal", 30: "Trust office"}


def load(kind):
    rows, stamp = [], ""
    for c in CODES:
        d = json.loads((RAW / f"{kind}_{c}.json").read_text())
        stamp = max(stamp, d["index"]["createTimestamp"][:10])
        rows += [dict(r, _c=c) for r in d["rows"]]
    return rows, stamp


def tidy_bank(n):
    n = re.sub(r",? (National Association|N\.?A\.?)$", "", n.strip(), flags=re.I)
    n = re.sub(r"^E\*trade", "E*TRADE", n, flags=re.I)
    n = re.sub(r"^Branch Banking and Trust Company$", "BB&T", n, flags=re.I)
    return n.replace(" Dba Severn Bank", "").replace(" DBA SEVERN BANK", "").replace(", Fsb", ", FSB")


def tidy(a):
    a = re.sub(r"\s+", " ", (a or "").strip())
    if a.isupper():
        a = a.title()
    a = re.sub(r"'S\b", "'s", a)
    a = re.sub(r"(\d)(St|Nd|Rd|Th)\b", lambda m: m[1] + m[2].lower(), a)
    a = re.sub(r"\bMc([a-z])", lambda m: "Mc" + m[1].upper(), a)
    return re.sub(r"\b(Nw|Ne|Sw|Se|N\.w\.|N\.e\.|S\.w\.|S\.e\.)(?=$|[ ,])", lambda m: m[1].upper(), a)


# Pins the FDIC file and the Census geocoder both miss, placed from OpenStreetMap (Nominatim) by street address.
OSM_PINS = {240522: (-77.15444, 38.76552), 255472: (-77.40152, 38.85585), 284073: (-76.56351, 39.39675),
            284090: (-76.55500, 39.08680), 423412: (-76.84885, 38.90470), 430913: (-77.36857, 38.96582),
            493318: (-77.52182, 38.35968), 493362: (-76.66735, 39.41855), 521531: (-76.56059, 39.35363),
            531139: (-77.22640, 38.91407), 563316: (-77.11754, 38.89849), 595743: (-76.62141, 39.32067)}
# Closings that predate the first survey, where the FDIC history file carries the wrong county for the address.
COUNTY_FIX = {430913: "51059", 563316: "51013"}

ABBR = {"NORTH": "N", "SOUTH": "S", "EAST": "E", "WEST": "W", "ONE": "1", "SAINT": "ST"}


def akey(a):
    """Street number plus first word of the street name: same key, same premises for our purpose."""
    w = [ABBR.get(x, x) for x in re.sub(r"[^A-Z0-9 ]", "", a.upper().replace("-", " ")).split()]
    w = [w[0]] + [x for x in w[1:] if x not in ("N", "S", "E", "W")] if w else [""]
    return " ".join(w[:2])


def km(a, b):
    return 111.2 * math.hypot(a[1] - b[1], (a[0] - b[0]) * math.cos(math.radians(39)))


def census(todo):
    """Census batch geocoder. todo: {id: (street, city, state, zip)} -> {id: (lon, lat)}"""
    buf = io.StringIO()
    w = csv.writer(buf)
    for i, (a, c, s, z) in todo.items():
        w.writerow([i, re.sub(r",? *(suite|ste|unit|floor|fl|#).*$", "", a, flags=re.I), c, s, z])
    b = uuid.uuid4().hex
    parts = f'--{b}\r\nContent-Disposition: form-data; name="benchmark"\r\n\r\nPublic_AR_Current\r\n' \
            f'--{b}\r\nContent-Disposition: form-data; name="addressFile"; filename="a.csv"\r\n' \
            f'Content-Type: text/csv\r\n\r\n{buf.getvalue()}\r\n--{b}--\r\n'
    req = urllib.request.Request("https://geocoding.geo.census.gov/geocoder/locations/addressbatch",
                                 parts.encode(), {"Content-Type": f"multipart/form-data; boundary={b}"})
    out = {}
    for r in csv.reader(io.StringIO(urllib.request.urlopen(req, timeout=300).read().decode())):
        if len(r) > 5 and r[2] == "Match":
            out[r[0]] = tuple(map(float, r[5].split(",")))
    return out


sod, sod_stamp = load("sod")
loc, loc_stamp = load("loc")
hist, hist_stamp = load("hist")
AS_OF = loc_stamp
hist = [r for r in hist if r.get("INSAGENT1") != "NCUA"]
day = lambda r: r["EFFDATE"][:10]
sf = shapefile.Reader(COUNTY_ZIP)
POLY = {r.record["GEOID"]: shape(r.shape.__geo_interface__).buffer(0.004) for r in sf.iterShapeRecords()
        if r.record["GEOID"] in NAMES}

Y = defaultdict(dict)
for r in sod:
    Y[r["UNINUMBR"]][r["YEAR"]] = r
LOC = {r["UNINUM"]: r for r in loc if r["SERVTYPE"] not in OUT_OF_SCOPE}
opened, closed = {}, {}
for r in hist:
    if r["CHANGECODE"] in (711, 721) and day(r) >= f"{Y0}-01-01" and r["OFF_SERVTYPE"] not in OUT_OF_SCOPE:
        (opened if r["CHANGECODE"] == 711 else closed)[r["UNINUM"]] = r
dropped = []
for u in set(opened) & set(closed):
    if u not in Y and (date.fromisoformat(day(closed[u])) - date.fromisoformat(day(opened[u]))).days <= 10:
        dropped.append(u); del opened[u], closed[u]
for u in list(closed):
    if u not in Y and (date.fromisoformat(day(closed[u])) - date.fromisoformat(closed[u]["ESTDATE"][:10])).days <= 10:
        dropped.append(u); del closed[u]
for u in list(opened):
    if u in Y and f"{min(Y[u])}-06-30" < day(opened[u]):
        dropped.append(u); del opened[u]

banks, bidx = [], {}


def bank(n):
    n = tidy_bank(n)
    if n not in bidx:
        bidx[n] = len(banks); banks.append(n)
    return bidx[n]


# Successor bank: a certificate that disappears from this area after its branches were acquired in a merger (code 713).
merged = {(r["UNINUM"], day(r)[:4]) for r in hist if r["CHANGECODE"] == 713}
last_cert, cert_name, moves = {}, {}, defaultdict(Counter)
for r in sorted(sod, key=lambda r: r["YEAR"]):
    last_cert[r["CERT"]] = r["YEAR"]; cert_name[r["CERT"]] = r["NAMEFULL"]
for u, y in Y.items():
    k = sorted(y)
    for a, b in zip(k, k[1:]):
        if y[a]["CERT"] != y[b]["CERT"] and ((u, str(a)) in merged or (u, str(b)) in merged):
            moves[y[a]["CERT"]][y[b]["CERT"]] += 1
succ = {c: t.most_common(1)[0][0] for c, t in moves.items() if last_cert[c] < Y1 and
        t.most_common(1)[0][1] / sum(t.values()) >= 0.8}


def owner(cert):
    seen = set()
    while cert in succ and cert not in seen:
        seen.add(cert); cert = succ[cert]
    return cert


# Address episodes per branch, then one pin per episode
EXACT = {"EXACT", "SUBADDRESS", "STREETADDRESS", "STREETADDRESSEXT"}
branches, need = [], {}
for u in sorted(set(Y) | set(LOC) | set(opened) | set(closed)):
    y, L, o, x = Y.get(u, {}), LOC.get(u), opened.get(u), closed.get(u)
    if not y and not o and not x and (not L or L["ESTYMD"][-4:] < "2017"):
        if not L: continue
    eps = []
    obs = [(f"{t}-06-30", r["ADDRESBR"], r["CITYBR"], r["STALPBR"], r["ZIPBR"], (r["SIMS_LONGITUDE"], r["SIMS_LATITUDE"]),
            str(r["SIMS_PROJECTION"] or "").upper(), r["_c"]) for t, r in sorted(y.items())]
    if L:
        obs.append((AS_OF, L["ADDRESS"], L["CITY"], L["STALP"], L["ZIP"], (L["LONGITUDE"], L["LATITUDE"]), "EXACT", L["_c"]))
    for e in (o, x):
        if e and not obs:
            obs.append((day(e), e["OFF_PADDR"], e["OFF_PCITY"], e["OFF_PSTALP"], e["OFF_PZIP5"],
                        (e["OFF_LONGITUDE"], e["OFF_LATITUDE"]), "", e["_c"]))
    for t, a, c, s, z, ll, q, cn in obs:
        if not eps or akey(a) != eps[-1]["k"]:
            eps.append({"k": akey(a), "from": t, "a": a, "c": c, "s": s, "z": z, "cn": cn, "cand": []})
        eps[-1].update(a=a, c=c, z=z, cn=cn)
        if ll[0]:
            eps[-1]["cand"].append((q in EXACT, t, ll, q))
    for i, e in enumerate(eps):
        good = [c for c in e["cand"] if c[0] and POLY[e["cn"]].contains(Point(c[2]))]
        if good:
            e["ll"], e["src"] = max(good, key=lambda c: c[1])[2], "fdic"
        else:
            need[f"{u}_{i}"] = (e["a"], e["c"], e["s"], e["z"])
    branches.append({"u": u, "eps": eps})

cache = RAW / "census.json"
got = json.loads(cache.read_text()) if cache.exists() else {}
if set(need) - set(got):
    got = {k: None for k in need} | census(need)
    cache.write_text(json.dumps(got))
stats = Counter()
out = []
for b in branches:
    u, eps = b["u"], b["eps"]
    for i, e in enumerate(eps):
        if "ll" in e: stats["pin FDIC exact"] += 1; continue
        g = got.get(f"{u}_{i}")
        if g and POLY[e["cn"]].contains(Point(g)):
            e["ll"], e["src"] = g, "census"; stats["pin Census geocoder"] += 1; continue
        inside = [c for c in e["cand"] if POLY[e["cn"]].contains(Point(c[2]))]
        rough = lambda c: "ZIP" in c[3] or "POSTAL" in c[3]
        inside.sort(key=lambda c: (not rough(c), c[1]))
        if inside:
            e["ll"], e["src"] = inside[-1][2], "approx" if rough(inside[-1]) else "fdic-old"
        else:
            p = POLY[e["cn"]].representative_point(); e["ll"], e["src"] = (p.x, p.y), "none"
        stats["pin " + e["src"]] += 1
    # Join episodes that are the same premises written differently
    joined = [eps[0]]
    for e in eps[1:]:
        if km(e["ll"], joined[-1]["ll"]) < 0.08:
            keep = joined[-1]["from"]; e = dict(e, **{"from": keep}); joined[-1] = e
        else:
            joined.append(e)
    y, L, o, x = Y.get(u, {}), LOC.get(u), opened.get(u), closed.get(u)
    lastr = y[max(y)] if y else None
    cur = joined[-1]
    if u in OSM_PINS:
        cur["ll"], cur["src"] = OSM_PINS[u], "osm"; stats["pin OpenStreetMap"] += 1
    if u in COUNTY_FIX and not y:
        cur["cn"] = COUNTY_FIX[u]
    name = (lastr or {}).get("NAMEBR") or (L or {}).get("OFFNAME") or (x or o or {}).get("OFF_NAME") or ""
    est = (L or {}).get("ESTYMD") or (lastr or {}).get("SIMS_ESTABLISHED_DATE")
    if est:
        m, d, yy = est.split("/"); est = f"{yy}-{int(m):02}-{int(d):02}"
    elif x or o:
        est = (x or o)["ESTDATE"][:10]
    if o: est = day(o)
    typ = (L or {}).get("SERVTYPE") or (lastr or {}).get("BRSERTYP") or (x or o)["OFF_SERVTYPE"]
    lastcert = lastr["CERT"] if lastr else int(L["CERT"]) if L else (x or o)["CERT"]
    yrs = range(Y0, Y1 + 1)
    j = CODES.index(cur["cn"])
    rec = {"id": u, "n": tidy(name), "a": tidy(cur["a"]), "c": tidy(cur["c"]), "s": cur["s"], "z": cur["z"], "j": j, "t": typ,
           "ll": [round(v, 5) for v in cur["ll"]], "e": est,
           "d": [y[t]["DEPSUMBR"] if t in y else None for t in yrs],
           "b": [bank(y[t]["NAMEFULL"]) if t in y else None for t in yrs]}
    if cur["src"] in ("approx", "none"): rec["ap"] = 1
    jj = {t - Y0: CODES.index(y[t]["_c"]) for t in y if CODES.index(y[t]["_c"]) != j}
    if jj: rec["jy"] = jj
    if len(joined) > 1:
        rec["mv"] = [{"a": tidy(p["a"]), "c": tidy(p["c"]), "ll": [round(v, 5) for v in p["ll"]], "to": n["from"]}
                     for p, n in zip(joined, joined[1:])]
    if o: rec["o"], rec["ob"] = day(o), bank(o["INSTNAME"])
    if x: rec["x"], rec["xb"] = day(x), bank(x["INSTNAME"])
    if L: rec["now"] = bank(L["NAME"])
    oc = owner(lastcert)
    rec["w"] = tidy_bank(cert_name.get(oc) or (L or x or o).get("NAME") or (x or o)["INSTNAME"])
    out.append(rec)

owners = sorted({r["w"] for r in out})
for r in out: r["w"] = owners.index(r["w"])
meta = {"asOf": AS_OF, "sodIndex": sod_stamp, "histIndex": hist_stamp, "years": [Y0, Y1],
        "juris": [{"id": c, "n": NAMES[c]} for c in CODES], "types": TYPES,
        "merged": sorted([tidy_bank(cert_name[a]), tidy_bank(cert_name[b])] for a, b in succ.items()),
        "droppedFormalities": len(dropped)}
OUT.parent.mkdir(parents=True, exist_ok=True)
head = json.dumps({"meta": meta, "banks": banks, "owners": owners}, separators=(",", ":"))
OUT.write_text(head[:-1] + ',"branches":[\n' + ",\n".join(json.dumps(r, separators=(",", ":")) for r in out) + "\n]}\n")

for t in range(Y0, Y1 + 1):
    a = [r for r in sod if r["YEAR"] == t]
    n = [r for r in out if r["d"][t - Y0] is not None]
    assert len(a) == len(n) and sum(r["DEPSUMBR"] for r in a) == sum(r["d"][t - Y0] for r in n), t
print(len(out), "branches", dict(stats), "moved", sum("mv" in r for r in out), "dropped", len(dropped))
print("opened", len(opened), "closed", len(closed), "current", len(LOC), "size", OUT.stat().st_size, meta["merged"])
