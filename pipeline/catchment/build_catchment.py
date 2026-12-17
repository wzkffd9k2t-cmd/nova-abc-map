"""Store catchment per capita (TEST). Each operating ABC store in an FY gets the residents whose block group
internal point is nearer to it than to any other operating store (straight-line, nearest store), inside the
10 NoVA jurisdictions + Stafford. Sales per resident = store FY gross sales / catchment population.
Population: Census ACS 2020-2024 5-year, table B01003 (total population), block groups. Locations: TIGER/Line 2024
block group internal points. This is an ESTIMATE: shoppers do not always use the nearest store, and residents
outside the territory (DC, Maryland, other Virginia counties) are not counted.
usage: python3 -I build_catchment.py <dir with acsdt5y2024-b01003.dat, tl_2024_51_bg.zip> <data.json> <borders.json> <out.json>"""
import sys, json, math, zipfile, io, os
import shapefile
from shapely.geometry import Point, MultiPoint, shape, mapping, Polygon
from shapely.ops import voronoi_diagram, unary_union
src, dpath, bpath, out = sys.argv[1:5]
FIPS = {'013': 'Arlington County', '059': 'Fairfax County', '107': 'Loudoun County', '153': 'Prince William County', '179': 'Stafford County',
        '510': 'City of Alexandria', '600': 'City of Fairfax', '610': 'City of Falls Church', '683': 'City of Manassas', '685': 'City of Manassas Park'}
pop, cty = {}, {}
for line in open(os.path.join(src, 'b01003.dat')):
    g = line.split('|')
    if g[0].startswith('1500000US51') and g[0][11:14] in FIPS: pop[g[0][9:]] = int(g[1])
    if g[0].startswith('0500000US51') and g[0][11:14] in FIPS: cty[g[0][11:14]] = int(g[1])
z = zipfile.ZipFile(os.path.join(src, 'bg.zip'))
r = shapefile.Reader(shp=io.BytesIO(z.read('tl_2024_51_bg.shp')), dbf=io.BytesIO(z.read('tl_2024_51_bg.dbf')), shx=io.BytesIO(z.read('tl_2024_51_bg.shx')))
F = [f[0] for f in r.fields[1:]]
bgs = []
for rec in r.records():
    d = dict(zip(F, rec))
    if d['COUNTYFP'] not in FIPS: continue
    gid = d['GEOID']
    if gid not in pop: continue
    bgs.append((gid, d['COUNTYFP'], float(d['INTPTLON']), float(d['INTPTLAT']), pop[gid]))
# check: block groups sum to each county's ACS total
chk = {}
for b in bgs: chk[b[1]] = chk.get(b[1], 0) + b[4]
for c in FIPS: assert chk.get(c) == cty[c], (c, chk.get(c), cty[c])
K = math.cos(38.8 * math.pi / 180)
D = json.load(open(dpath))
terr = unary_union([shape(f['geometry']) for f in json.load(open(bpath))['features'] if f['properties']['kind'] == 'unit']).buffer(0)
terrP = Polygon([(x * K, y) for x, y in terr.exterior.coords])
ring = terrP.exterior
years = [y for y in D['meta']['years'] if y >= 2018]
res = {}
for y in years:
    ys = str(y); S = []
    for s in D['stores']:
        t = s['y'].get(ys)
        if not t or not (t[0] or 0) > 0: continue
        L = s['L'].get(ys)
        li = L if L is not None and L >= 0 else (s.get('S', {}).get(ys) or [None, None])[1]
        if li is None: continue
        loc = D['locs'][li]
        if loc.get('lat') is None: continue
        S.append({'k': s['key'], 'id': s['id'], 'a': loc['a'], 'j': loc.get('j') or s.get('juris'), 'lng': loc['lng'], 'lat': loc['lat'], 'g': t[0], 'gal': t[1], 'f': s['F'].get(ys, '')})
    # nearest store per block group (projected, equal to the Voronoi cell)
    P = [(o['lng'] * K, o['lat']) for o in S]
    for o in S: o['pop'] = 0; o['nbg'] = 0
    for b in bgs:
        x, yy = b[2] * K, b[3]
        i = min(range(len(P)), key=lambda i: (P[i][0] - x) ** 2 + (P[i][1] - yy) ** 2)
        S[i]['pop'] += b[4]; S[i]['nbg'] += 1
    vd = voronoi_diagram(MultiPoint(P), envelope=terrP.buffer(1))
    cells = list(vd.geoms)
    for o, p in zip(S, P):
        pt = Point(p)
        c = next(c for c in cells if c.contains(pt))
        cc = c.intersection(terrP)
        o['edge'] = 1 if cc.boundary.intersection(ring.buffer(1e-6)).length > 0.002 else 0
        g = cc.simplify(0.0004)
        def unproj(geom):
            m = mapping(geom)
            def fix(coords): return [[round(x / K, 5), round(yv, 5)] for x, yv in coords]
            if m['type'] == 'Polygon': return {'type': 'Polygon', 'coordinates': [fix(r) for r in m['coordinates']]}
            return {'type': 'MultiPolygon', 'coordinates': [[fix(r) for r in poly] for poly in m['coordinates']]}
        o['geom'] = unproj(g)
        o['v'] = round(o['g'] / o['pop'], 2) if o['pop'] else None
    res[ys] = S
    print(y, len(S), 'stores', sum(o['pop'] for o in S), 'residents')
json.dump({'built': '2026-12-17', 'pop_src': 'U.S. Census Bureau, ACS 2020-2024 5-year, B01003 total population, block groups; TIGER/Line 2024 block group internal points',
           'pop_total': sum(b[4] for b in bgs), 'n_bg': len(bgs), 'county_pop': {FIPS[c]: cty[c] for c in FIPS}, 'years': years, 'fy': res},
          open(out, 'w'), separators=(',', ':'))
