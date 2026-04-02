"""Esenler mahalleleri - OpenStreetMap Overpass API'den çek"""
import json, requests, os

OUT = os.path.join(os.path.dirname(__file__), "esenler_mahalleler_raw.geojson")

QUERY = """
[out:json][timeout:60];
area["name"="Esenler"]["admin_level"="6"]["boundary"="administrative"]->.district;
(
  relation["admin_level"="8"]["boundary"="administrative"](area.district);
);
out geom;
"""

print("OSM'den Esenler mahalle sınırları çekiliyor...")
r = requests.post("https://overpass-api.de/api/interpreter", data={"data": QUERY}, timeout=90)
r.raise_for_status()
data = r.json()

features = []
for el in data.get("elements", []):
    if el["type"] != "relation":
        continue
    tags = el.get("tags", {})
    name = tags.get("name:tr") or tags.get("name") or "Bilinmiyor"

    # Outer members'dan polygon oluştur
    outer_ways = [m for m in el.get("members", []) if m["role"] == "outer" and m["type"] == "way"]
    if not outer_ways:
        continue

    rings = []
    for way in outer_ways:
        coords = [[g["lon"], g["lat"]] for g in way.get("geometry", [])]
        if len(coords) >= 4:
            rings.append(coords)

    if not rings:
        continue

    # En uzun ring'i al (ana polygon)
    ring = max(rings, key=len)
    if ring[0] != ring[-1]:
        ring.append(ring[0])

    features.append({
        "type": "Feature",
        "properties": {
            "MAHALLEADI": name.upper(),
            "ILCEADI": "ESENLER",
            "OSM_ID": el["id"],
        },
        "geometry": {
            "type": "Polygon",
            "coordinates": [ring]
        }
    })

geojson = {"type": "FeatureCollection", "features": features}
with open(OUT, "w", encoding="utf-8") as f:
    json.dump(geojson, f, ensure_ascii=False, indent=2)

print(f"[OK] {len(features)} mahalle bulundu -> {OUT}")
for f in features:
    print(f"  - {f['properties']['MAHALLEADI']}")
