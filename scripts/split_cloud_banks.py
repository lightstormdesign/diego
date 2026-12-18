# Bakes the phone world's two long cloud banks into left and right halves with
# the soft cut in their alpha (PhoneWorldV2.jsx draws them as two halves that
# part to their own sides). Replaces a CSS mask: masks cost graphics memory on
# Android. The split is the middle of the view at the opening (splitAt in
# PhoneWorldV2.jsx: (540 - hero.x) / (w * hero.s)), feathered 9% of the bank's
# width each side. Run after process_mobile_world_v2.py:
#   python3 -I scripts/split_cloud_banks.py frontend/public/world-m2
import sys
import numpy as np
from PIL import Image

D = sys.argv[1]
BANKS = {"cloud-bank-2": (540 + 200) / (1120 * 1.3659), "cloud-bank-1": (540 + 260) / (1269 * 1.2206)}
F = 0.09
for k, m in BANKS.items():
    for size in (1080, 750):
        a = np.asarray(Image.open(f"{D}/{k}-{size}.webp").convert("RGBA")).astype(np.float32)
        x = (np.arange(a.shape[1]) + 0.5) / a.shape[1]
        ramp = np.clip((x - (m - F)) / (2 * F), 0, 1)
        for half, g in (("L", 1 - ramp), ("R", ramp)):
            b = a.copy()
            b[..., 3] *= g[None, :]
            Image.fromarray(b.round().astype(np.uint8), "RGBA").save(f"{D}/{k}{half}-{size}.webp", quality=88, method=6)
        print(k, size, round(m, 4))
