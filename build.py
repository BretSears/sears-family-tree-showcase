#!/usr/bin/env python3
# Showcase copy of the site build.
# The live build also encrypts family photographs, compiles a gazetteer of
# real places, and injects a full research dataset. This script does the
# same injection step with the fictional sample files in data/, so the
# template and renderers can be inspected without any family information.
"""Inject sample data into template.html and write dist/index.html."""
from __future__ import annotations
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
LEAFLET_CSS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
LEAFLET_JS = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"


def load_json(name):
    return json.loads((ROOT / "data" / name).read_text(encoding="utf-8"))


def js(value):
    """JSON for a <script> context (no HTML escaping of quotes)."""
    return json.dumps(value, ensure_ascii=False)


def main():
    people = load_json("sample_people.json")
    quarters = load_json("sample_quarters.json")
    game = load_json("sample_game.json")
    deeds = load_json("sample_deeds.json")

    # Optional: run the sample gazetteer so its shape is visible.
    import gazetteer_map as GM
    places, _check, stats = GM.build()

    template = (ROOT / "template.html").read_text(encoding="utf-8")
    deeds_css = (ROOT / "deeds_layer.css").read_text(encoding="utf-8")
    deeds_js = (ROOT / "deeds_layer.js").read_text(encoding="utf-8")
    wheel_js = (ROOT / "wheel_overlay.js").read_text(encoding="utf-8")

    deeds_js = deeds_js.replace("__DEEDS_GEOM__", js(deeds))

    empty = []
    replacements = {
        "__LEAFLET_CSS__": f'<link rel="stylesheet" href="{LEAFLET_CSS}">',
        "__LEAFLET_JS__": f'<script src="{LEAFLET_JS}"></script>',
        "__DEEDS_CSS__": f"<style>\n{deeds_css}\n</style>",
        "__DEEDS_LAYER__": deeds_js,
        "__WHEEL_OVERLAY__": wheel_js,
        "__DATA__": js(people),
        "__QUARTERS__": js(quarters),
        "__GAME__": js(game),
        "__COLLAPSE__": js({}),
        "__DEEP__": js([]),
        "__ACTS__": js([]),
        "__INTRO__": js(""),
        "__IMAGES__": js([]),
        "__PINS__": js([]),
        "__PLACES__": js(places),
        "__LINES__": js([]),
        "__VOYAGE__": js([]),
        "__TIMELINE__": js([]),
        "__GEN__": js({}),
        "__KEY__": js(""),
        "__FILM_STEM__": "",
    }

    html = template
    # Longest placeholders first so e.g. __DEEDS_LAYER__ is not eaten by a shorter key.
    for key, val in sorted(replacements.items(), key=lambda kv: -len(kv[0])):
        if key not in html:
            raise SystemExit(f"placeholder {key} not found in template.html")
        html = html.replace(key, val)

    leftover = sorted(set(re.findall(r"__[A-Z0-9_]+__", html)))
    if leftover:
        raise SystemExit(f"unreplaced placeholders: {leftover}")

    DIST.mkdir(exist_ok=True)
    out = DIST / "index.html"
    out.write_text(html, encoding="utf-8")
    print(f"Wrote {out} ({out.stat().st_size} bytes). Gazetteer: {stats}")


if __name__ == "__main__":
    main()
