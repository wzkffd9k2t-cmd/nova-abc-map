"""Build public/bank-branches/geo.json: jurisdiction outlines and main highways, from Census files.

Usage: python3 geo.py COUNTY_ZIP PRIMARY_ROADS_ZIP OUT_JSON
The highways are drawn only when the street basemap cannot load.
"""
import json, sys
import shapefile
from shapely.geometry import box, mapping, shape
from shapely.ops import linemerge, unary_union

CODES = ["51013", "51059", "51107", "51153", "51179", "51510", "51600", "51610", "51683", "51685", "11001",
         "24031", "24033", "24027", "24003", "24005", "24510"]


def slim(g, tol):
    return json.loads(json.dumps(mapping(g.simplify(tol))), parse_float=lambda x: round(float(x), 4))


feats, area = [], []
for r in shapefile.Reader(sys.argv[1]).iterShapeRecords():
    if r.record["GEOID"] in CODES:
        g = shape(r.shape.__geo_interface__)
        area.append(g)
        p = max(g.geoms, key=lambda x: x.area) if g.geom_type == "MultiPolygon" else g
        c = p.representative_point()
        feats.append({"type": "Feature", "id": CODES.index(r.record["GEOID"]),
                      "properties": {"k": "cty", "j": CODES.index(r.record["GEOID"]), "c": [round(c.x, 4), round(c.y, 4)]},
                      "geometry": slim(g, 0.0006)})
clip = unary_union(area).buffer(0.05)
frame = box(*clip.bounds)
roads = {}
for r in shapefile.Reader(sys.argv[2]).iterShapeRecords():
    b = r.shape.bbox
    if b[2] < frame.bounds[0] or b[0] > frame.bounds[2] or b[3] < frame.bounds[1] or b[1] > frame.bounds[3]:
        continue
    g = shape(r.shape.__geo_interface__).intersection(clip)
    if not g.is_empty:
        roads.setdefault(r.record["RTTYP"], []).append(g)
lines = unary_union([g for v in roads.values() for g in v])
lines = linemerge(lines) if lines.geom_type == "MultiLineString" else lines
feats.append({"type": "Feature", "properties": {"k": "road"}, "geometry": slim(lines, 0.001)})
feats.append({"type": "Feature", "properties": {"k": "out"},
              "geometry": slim(unary_union([a.buffer(0.0005) for a in area]).boundary, 0.0006)})
json.dump({"type": "FeatureCollection", "features": feats}, open(sys.argv[3], "w"), separators=(",", ":"))
