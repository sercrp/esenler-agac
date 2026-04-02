"""Esenler - mahalle başına kanopi metriklerini hesapla"""
import json, glob, os
import geopandas as gpd
import rasterio
from rasterstats import zonal_stats
from shapely.geometry import box
import numpy as np

BASE = os.path.dirname(__file__)
TILES_DIR  = os.path.join(BASE, "tiles")
NEIGH_PATH = os.path.join(BASE, "esenler_mahalleler_raw.geojson")
OUT_PATH   = os.path.join(BASE, "esenler_dashboard_data.geojson")

print("Mahalle GeoJSON yükleniyor...")
gdf = gpd.read_file(NEIGH_PATH)
if gdf.crs is None:
    gdf = gdf.set_crs(epsg=4326)
gdf = gdf.to_crs(epsg=4326)

# Metrik CRS (UTM Zone 36N - Istanbul için uygun)
gdf_metric = gdf.to_crs(epsg=32636)
gdf["AREA_M2"] = gdf_metric.geometry.area.round(2)

# Metrikleri sıfırla
for col in ["FULL_TREES", "FULL_HEIGHT_SUM", "FULL_AVG_HEIGHT",
            "FULL_TREES_PER_M2", "FULL_HEIGHT_PER_M2"]:
    gdf[col] = 0.0

tif_files = glob.glob(os.path.join(TILES_DIR, "*.tif"))
print(f"{len(tif_files)} tile bulundu: {[os.path.basename(t) for t in tif_files]}")

for tif_path in tif_files:
    print(f"\nİşleniyor: {os.path.basename(tif_path)}")
    with rasterio.open(tif_path) as src:
        tile_bounds = box(*src.bounds)
        # Tile'ı EPSG:4326'ya dönüştür
        from rasterio.warp import transform_bounds
        bounds_4326 = transform_bounds(src.crs, "EPSG:4326", *src.bounds)
        tile_box_4326 = box(*bounds_4326)

    # Bu tile ile kesişen mahalleler
    intersecting = gdf[gdf.geometry.intersects(tile_box_4326)].copy()
    print(f"  Kesişen mahalle: {len(intersecting)}")
    if len(intersecting) == 0:
        continue

    # Raster CRS'e dönüştür (EPSG:3857)
    intersecting_3857 = intersecting.to_crs(epsg=3857)

    stats = zonal_stats(
        vectors=intersecting_3857.geometry,
        raster=tif_path,
        stats=["count", "sum", "mean"],
        nodata=0,
        all_touched=False,
        geojson_out=False,
    )

    for i, (idx, row) in enumerate(intersecting.iterrows()):
        s = stats[i]
        if s["count"] and s["count"] > 0:
            gdf.at[idx, "FULL_TREES"]      += float(s["count"])
            gdf.at[idx, "FULL_HEIGHT_SUM"] += float(s["sum"] or 0)

print("\nMetrikler hesaplanıyor...")
mask = gdf["FULL_TREES"] > 0
gdf.loc[mask, "FULL_AVG_HEIGHT"]    = (gdf.loc[mask, "FULL_HEIGHT_SUM"] / gdf.loc[mask, "FULL_TREES"]).round(4)
gdf.loc[mask, "FULL_TREES_PER_M2"]  = (gdf.loc[mask, "FULL_TREES"] / gdf.loc[mask, "AREA_M2"]).round(6)
gdf.loc[mask, "FULL_HEIGHT_PER_M2"] = (gdf.loc[mask, "FULL_HEIGHT_SUM"] / gdf.loc[mask, "AREA_M2"]).round(6)

# Gereksiz sütunu kaldır
gdf = gdf.drop(columns=["FULL_HEIGHT_SUM"], errors="ignore")

print("\nSonuçlar:")
print(gdf[["MAHALLEADI", "AREA_M2", "FULL_TREES", "FULL_AVG_HEIGHT", "FULL_TREES_PER_M2"]].to_string())

gdf.to_file(OUT_PATH, driver="GeoJSON")
print(f"\n[OK] Kaydedildi: {OUT_PATH}")
print(f"     {len(gdf)} mahalle, {int(gdf['FULL_TREES'].sum()):,} ağaç pikseli")
