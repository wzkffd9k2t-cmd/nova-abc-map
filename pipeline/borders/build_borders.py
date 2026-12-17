"""Build borders.json for the ABC explorer from counties.json.
Small independent cities are drawn as part of the county around them (map display only; store
jurisdiction data is unchanged): Fairfax City and Falls Church -> Fairfax County; Manassas and
Manassas Park -> Prince William. Output: 6 'unit' polygons (fill + labels), one 'outer' line
around the whole territory, 'inner' lines between units."""
import json, sys
from shapely.geometry import shape, mapping
from shapely.ops import unary_union, linemerge
src, out = sys.argv[1], sys.argv[2]
fc = json.load(open(src))
G = {f['properties']['name']: shape(f['geometry']).buffer(0) for f in fc['features']}
MERGE = {'Fairfax County': ['Fairfax County', 'Fairfax City', 'Falls Church'],
         'Prince William': ['Prince William', 'Manassas', 'Manassas Park'],
         'Arlington': ['Arlington'], 'Alexandria': ['Alexandria'], 'Loudoun': ['Loudoun'], 'Stafford': ['Stafford']}
E = 0.0004  # ~40 m: closes slivers between source polygons
units = {k: unary_union([G[n].buffer(E) for n in v]).buffer(-E) for k, v in MERGE.items()}
for k, u in units.items():
    if u.geom_type == 'MultiPolygon': units[k] = max(u.geoms, key=lambda g: g.area)
    from shapely.geometry import Polygon
    units[k] = Polygon(units[k].exterior)  # drop enclave holes
whole = unary_union([u.buffer(E) for u in units.values()]).buffer(-E)
if whole.geom_type == 'MultiPolygon': whole = max(whole.geoms, key=lambda g: g.area)
from shapely.geometry import LineString
outer = LineString(whole.exterior.coords).simplify(0.0001)
inner = unary_union([u.exterior for u in units.values()]).difference(whole.exterior.buffer(0.0015))
inner = linemerge(inner) if inner.geom_type == 'MultiLineString' else inner
inner = inner.simplify(0.0001)
r = lambda g: json.loads(json.dumps(mapping(g)), parse_float=lambda x: round(float(x), 5))
feats = [{'type': 'Feature', 'properties': {'kind': 'unit', 'name': k}, 'geometry': r(u.simplify(0.0001))} for k, u in units.items()]
feats.append({'type': 'Feature', 'properties': {'kind': 'outer'}, 'geometry': r(outer)})
feats.append({'type': 'Feature', 'properties': {'kind': 'inner'}, 'geometry': r(inner)})
json.dump({'type': 'FeatureCollection', 'features': feats}, open(out, 'w'), separators=(',', ':'))
print('units', {k: u.geom_type for k, u in units.items()}, 'inner', inner.geom_type, 'len', round(inner.length, 3))
