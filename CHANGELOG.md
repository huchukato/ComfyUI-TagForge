# Changelog

## 2.4.0 — 2026-12-05
- Bundled wildcards resynced from Garage: new `rndm/` hub (char/act/scene recipe wildcards), `blwjobclean/` set, `ltx/` + `qwen21/` folders, `camera/` + `artstyle/` + `eyes/` lists; dropped `imgcmp` and `styles` mixed lists

## 2.3.3 — 2026-10-15
- Dropped bundled `pmp/prmpt.yaml` and its fallback-list entry: `rndm_ponyxl` was unused and carried a broken wildcard reference. Deployed copies self-clean via the Garage boot-sync (stale-file removal).

## 2.3.2 — 2026-10-09
- Fix settings panel on new ComfyUI frontend

## 2.3.1 — 2026-10-09
- Mirror-sync Garage wildcards at every ComfyUI boot (adds, updates, deletes)
- Bundle mmh3 wildcard set

## 2.3.0 — 2026-10-07
- Slim quality presets, opt-in dynamic wildcards
