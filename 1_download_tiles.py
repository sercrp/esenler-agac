"""Esenler, Istanbul - Canopy Height tile indirici"""
import os, requests
from tqdm import tqdm

TILES = ['120323222', '120323223']
BASE_URL = "https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/alsgedi_global_v6_float/chm"
OUT_DIR  = os.path.join(os.path.dirname(__file__), "tiles")
os.makedirs(OUT_DIR, exist_ok=True)

for tile in TILES:
    path = os.path.join(OUT_DIR, f"{tile}.tif")
    if os.path.exists(path):
        print(f"[OK] {tile}.tif zaten mevcut ({os.path.getsize(path)/1e6:.0f} MB)")
        continue
    url = f"{BASE_URL}/{tile}.tif"
    print(f"[>>] İndiriliyor: {tile}.tif ...")
    r = requests.get(url, stream=True, timeout=300)
    r.raise_for_status()
    total = int(r.headers.get("content-length", 0))
    with open(path, "wb") as f, tqdm(total=total, unit="B", unit_scale=True, desc=tile) as bar:
        for chunk in r.iter_content(65536):
            f.write(chunk)
            bar.update(len(chunk))
    print(f"[OK] {tile}.tif indirildi ({os.path.getsize(path)/1e6:.0f} MB)")

print("\nTüm tile'lar hazır!")
