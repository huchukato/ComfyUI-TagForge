# Changelog

## 2.5.16 — 2026-12-25
- WildcardProcessor: drop stale input/output sockets — widget-converted inputs (e.g. a `text`/`populated_text` STRING socket) and non-standard outputs rode in from old saves or duplicated nodes and rendered as phantom dots; the node declares no socket inputs at all, so every input entry is now swept on load and on connection changes

## 2.5.15 — 2026-12-25
- WildcardProcessor: batch queues in populate mode produce distinct prompts per job again — plain Execute no longer serializes `fixed`, so the backend expands per job (dedup consumed once, exactly as before); RESULT is written back post-execution from `ui.text` with the text the job actually used. Generate/Re-roll still run the shown text verbatim

## 2.5.14 — 2026-12-25
- WildcardProcessor: RESULT always matches what the sampler actually gets — the pre-queue expansion is now serialized as `mode: fixed` so the backend emits `populated_text` verbatim instead of re-expanding (the second expansion diverged under dedup bookkeeping)
- WildcardProcessor gets a Generate action bar: **Generate** expands wildcards, shows the result, then queues the job with exactly that prompt; **Re-roll** re-expands the preview without queueing (the next queue uses it)
- Bundled wildcards resynced from Garage: new `krea2` and `photo` sets, mmh3 gains `action`/`sound`/`voice`, pmp pools updated (`rndm` gains `combo-lb`, `dynmc` merged into `camera`, `lens` moved to `photo` namespace)

## 2.5.9 — 2026-12-23
- Pony negative preset now includes `artist name` alongside `watermark` and `signature` — anti-signature tags complete for style models trained on signed artwork
- Fixed wildcard sub-selection: the options dropdown is no longer replaced by a tag search after inserting a wildcard, and expansion no longer reopens a search dropdown
- WildcardProcessor auto-fit on reload: nodes only keep a custom height if the user resized them (persisted in the workflow), otherwise they fit their content again


## 2.5.8 — 2026-12-23
- Fixed node size still collapsing after page refresh or Settings toggle — the Forge UI auto-resize now applies only the content delta to the current height, so user-resized and workflow-restored sizes are preserved in every case

## 2.5.7 — 2026-12-23
- Fixed WildcardProcessor collapsing to the default size on every page reload — the Forge UI auto-resize now adopts the workflow-saved height on first pass and no longer stomps user-resized nodes

## 2.5.6 — 2026-12-23
- WildcardProcessor gets the Forge look: ForgeHub violet palette (applied on create, load and node recreate), `mode`/`control_after_generate` as segmented pill bars, `seed` as a styled field, rarely-touched knobs in a collapsible Settings section
- Fixed: same-seed wildcard expansion no longer repeats the same picks for every wildcard — the RNG is now keyed on seed + source text, so each `__wildcard__` draws its own stream while staying reproducible per text

## 2.5.5 — 2026-12-23
- WildcardProcessor gets the shared Forge UI look: amber-themed panel with a collapsible Settings section mirroring the `deduplicate`/`downvote_factor`/`base_model` widgets. Bundles the shared `forge_ui.js` + `forge_theme.css` kit

## 2.5.3 — 2026-12-09
- Fixed `__wildcard__` autocomplete showing no wildcards: the wildcards search table could stay empty — the setting's onChange never fires for a never-touched default (now synced to the backend on page setup), the Garage sync repopulated files without reloading the table (now reloads when wildcards are enabled), and the Enable toggle rebuilt the DB without wildcards (now included)
- Fixed `__` term extraction in prose: `@2B __mmh3` joined the preceding text into the search term so nothing matched — an unclosed `__` now starts the term

## 2.5.2 — 2026-12-05
- Removed the hardcoded wildcard fallback list: when the Garage tree API is unreachable the node keeps local wildcards as-is instead of fetching a stale bundled list. Wildcard-only changes on Garage never need a node release again

## 2.5.1 — 2026-12-05
- Bundled wildcards resynced from Garage: per-act expression slots, `eyexprss` pool (char blocks now physical-only), `light` day/night/dusk weights, `ftjb` reframed, `ff/futa` scene fix (`2girls, futa with female`), solo-scene `shot`/`lens` 50/50, `exprss` merged into `nsfw` + new `sfx`, `mth` split into stmltn/fnshng, western char lists purged of minors
- Fallback wildcard list in `__init__.py` updated to current file set (stimulation/finishing/body replace blwjob*)

## 2.5.0 — 2026-12-05
- Pony negative preset: added `signature, loli, child`
- Bundled wildcards resynced from Garage: `blwjob*` replaced by `stimulation`/`finishing` sets, new `prmpt/body` list, `clths` regrouped into types/man/actions/nudity, `light` split into day/dusk/night pools, `act/mf` split into sex/stmltn/fnshng, refreshed char lists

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
