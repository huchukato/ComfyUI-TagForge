import json
import pathlib
import threading
import urllib.request

from .py import endpoints, wildcard_processor


NODE_CLASS_MAPPINGS = {
    "WildcardProcessor": wildcard_processor.WildcardProcessorNode,
}
NODE_DISPLAY_NAME_MAPPINGS = {
    "WildcardProcessor": "🃏 Wildcard Processor",
}
WEB_DIRECTORY = "./web"


# Garage is the source of truth for the bundled pmp wildcards — sync them on
# every ComfyUI start so prompt updates ship without waiting for a node release.
_GARAGE_WILDCARDS_URL = "https://github.com/huchukato/ComfyUI-Garage/raw/master/wildcards"


_GARAGE_TREE_URL = "https://api.github.com/repos/huchukato/ComfyUI-Garage/git/trees/master?recursive=1"
_WILDCARD_EXTS = {".yaml", ".yml", ".txt"}


def _garage_wildcard_list():
    """List every wildcard file under wildcards/ in the Garage repo.
    Returns None if the GitHub API is unreachable — local files stay as-is."""
    try:
        req = urllib.request.Request(
            _GARAGE_TREE_URL, headers={"User-Agent": "ComfyUI-TagForge"})
        tree = json.loads(urllib.request.urlopen(req, timeout=10).read())
        paths = [
            blob["path"][len("wildcards/"):]
            for blob in tree.get("tree", [])
            if blob.get("type") == "blob"
            and blob["path"].startswith("wildcards/")
            and pathlib.PurePosixPath(blob["path"]).suffix.lower() in _WILDCARD_EXTS
        ]
        if paths:
            return paths
    except Exception as exc:
        print(f"[TagForge] Garage wildcard listing failed: {exc}")
    return None


def _sync_garage_wildcards():
    root = pathlib.Path(__file__).resolve().parent / "wildcards"
    manifest = root / ".garage-manifest"
    upstream = _garage_wildcard_list()
    if upstream is None:
        print("[TagForge] wildcard sync skipped: could not list Garage wildcards")
        return
    updated = False
    try:
        prev = set(manifest.read_text().splitlines()) if manifest.exists() else set()
    except Exception:
        prev = set()
    managed = {rel.split("/")[0] for rel in upstream}
    managed |= {rel.split("/")[0] for rel in prev} | {"vid"}
    try:
        local = {p.relative_to(root).as_posix() for p in root.rglob("*")
                 if p.is_file() and p.name not in (".garage-manifest", ".gitkeep")}
    except Exception:
        local = set()
    stale = (prev | {rel for rel in local if rel.split("/")[0] in managed}) - set(upstream)
    for rel in stale:
        target = root / rel
        try:
            if target.is_file():
                target.unlink()
                updated = True
                print(f"[TagForge] wildcard removed (gone from Garage): {rel}")
        except Exception as exc:
            print(f"[TagForge] wildcard removal failed {rel}: {exc}")
    for rel in upstream:
        try:
            data = urllib.request.urlopen(f"{_GARAGE_WILDCARDS_URL}/{rel}", timeout=10).read()
            dest = root / rel
            if dest.exists() and dest.read_bytes() == data:
                continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(data)
            updated = True
            print(f"[TagForge] wildcard updated from Garage: {rel}")
        except Exception as exc:
            print(f"[TagForge] wildcard sync skipped {rel}: {exc}")
    try:
        manifest.write_text("\n".join(upstream))
    except Exception:
        pass
    for child in sorted(root.rglob("*"), key=lambda p: -len(p.parts)):
        try:
            if child.is_dir() and not any(child.iterdir()):
                child.rmdir()
        except Exception:
            pass
    if updated:
        try:
            wildcard_processor.WildcardLoader.refresh()
            from .py.tagdata_manager import TagDataManager
            if TagDataManager.enable and TagDataManager.enable_wildcards:
                TagDataManager.load_wildcards(refresh_loader=False)
        except Exception:
            pass


threading.Thread(target=_sync_garage_wildcards, daemon=True).start()

