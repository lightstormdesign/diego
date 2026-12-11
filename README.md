# Diego Yirath website: source archive

The masters behind the site on `main`, kept here so the web copies can be
rebuilt at any time and nothing original is lost. Checksums are in
`masters/SHA256SUMS` (verify with `cd masters && sha256sum -c SHA256SUMS`).

| Path | What |
|---|---|
| `masters/assets/video/` | Portal loop and transition flight (MP4 + WebM), the all-intra scrub copy, first/last frames |
| `masters/assets/portal/` | Diego's portal cutout (`diego-portal-cutout.png` is the final one; `Diego real layer v7.png` is the earlier version, archived only) |
| `masters/assets/world/` | The painted world: lossless layer PNGs, the WebP layers, masks, raw generated layers, the landing frame, the tall master, `world-map.json`, `build.py` / `comp.py` |
| `masters/assets/photos/` | Diego's intake photos, as submitted |
| `masters/assets/mobile/` | The phone set (9:16): portal loop, background still and preview with Diego, the 5.04s transition (web copy and the original with audio, kept here only), its first/last frames, and the phone landing frame |
| `masters/prototype/` | Trevor's approved prototype of the Home intro (`python3 -m http.server` in that folder) |
| `masters/brand/` | Diego's intake answers and the intake mapping key |
| `masters/BUILD_PROMPT.md` | The master build brief |
| `masters/MOBILE_ADDENDUM.md`, `masters/MOBILE_TRANSITION.md` | The phone plan and the phone clip's measured timings (they replace the brief's phone section) |

To rebuild every web file on `main` from these:

```bash
python3 tools/build_web_assets.py /path/to/masters/assets
```
