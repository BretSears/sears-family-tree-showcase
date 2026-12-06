#!/usr/bin/env python3
# Showcase copy of the live site's gazetteer-to-map pipeline.
# Family place names, street names, and real coordinates have been replaced
# with a tiny fictional gazetteer (data/sample_gazetteer.csv).
"""Build map features from a places gazetteer CSV."""
from __future__ import annotations
import csv, re, html
from collections import OrderedDict
from pathlib import Path

ROOT = Path(__file__).resolve().parent
GAZ = ROOT / "data" / "sample_gazetteer.csv"
OUT_CHECK = ROOT / "data" / "sample_places-check.csv"

# Sample-only: a row that should be listed in the check file and never pinned.
OMIT = {
    "Dropped Place": "Example of a gazetteer row omitted from the map.",
}

# Sample-only aliases: one map feature, all rows in the popup.
MERGE_GROUPS = [
    ["Sample Harbour", "Alias Harbour"],
]

# Representative radii in metres for shaded / general-area marks.
RADIUS = {
    "farm": 2000,
    "townland": 2500,
    "village": 4000,
    "parish": 8000,
    "district": 14000,
    "county": 32000,
    "region": 60000,
    "country": 160000,
}

# Sample-only override so a county-scale row gets a wider ring.
RADIUS_OVERRIDE = {
    "Old County": 40000,
}


def _f(s):
    s = (s or "").strip()
    return float(s) if s else None


def _slots(text):
    ids = []
    for m in re.finditer(r"slots?\s+(\d+)(?:\s*[-–]\s*(\d+))?", text or "", re.I):
        a = int(m.group(1))
        b = int(m.group(2)) if m.group(2) else a
        if b < a:
            a, b = b, a
        # Cap runaway ranges from messy notes.
        if b - a > 20:
            b = a
        ids.extend(range(a, b + 1))
    return sorted(set(ids))


def _region(lat, lon, rec, modern, note):
    """Classify a point into a coarse region.

    The live site uses this to drive the map's region filters (for example
    Scotland, Ireland, Nova Scotia). This showcase copy keeps the same idea
    with a generic 'sample' bucket plus a couple of well-known country
    bounding boxes, and does not encode family-specific places.
    """
    if lat is None or lon is None:
        return "other"
    if 51.0 <= lat <= 55.6 and -11.2 <= lon <= -5.2:
        return "ireland"
    if lat >= 54.6 and -8.7 <= lon <= -1.0:
        return "scotland"
    if 43.4 <= lat <= 47.6 and -66.8 <= lon <= -59.3:
        return "novascotia"
    return "sample"


def _is_vague(row):
    note = (row["note"] or "")
    rec = row["place_as_recorded"]
    level = row["level"]
    low = " ".join([
        note.lower(),
        (row["modern_name_or_identification"] or "").lower(),
        rec.lower(),
    ])
    if "unplaced" in low or "exact place unknown" in low or "site not located" in low:
        return True
    if "county unknown" in low or "dashed ring" in low:
        return True
    if "general" in low and ("area" in low or "point" in low or "pin" in low):
        return True
    if level in ("county", "country", "region"):
        return True
    if level == "district":
        return True
    return False


def _kind(row):
    if _is_vague(row):
        return "general"
    if row["level"] in ("county", "country", "region", "district"):
        return "area"
    return "pin"


def _label(row):
    rec = row["place_as_recorded"]
    short = rec.split(",")[0].strip()
    short = re.sub(r"\s*\(.*\)\s*$", "", short).strip()
    return short


def _priority(row):
    # Sample-only: the harbour is the one to label first at low zoom.
    high = {
        "Sample Harbour": 100,
        "Sample Parish": 80,
        "Old County": 40,
        "Alias Harbour": 0,
    }
    return high.get(row["place_as_recorded"], 20)


def _label_dir(row):
    dirs = {
        "Sample Harbour": "left",
        "Sample Parish": "right",
        "Old County": "bottom",
    }
    return dirs.get(row["place_as_recorded"], "right")


def _radius(row):
    rec = row["place_as_recorded"]
    if rec in RADIUS_OVERRIDE:
        return RADIUS_OVERRIDE[rec]
    return RADIUS.get(row["level"], 8000)


def _conf_rank(c):
    return {"confirmed": 3, "probable": 2, "tradition-only": 1}.get(c, 0)


def load_rows():
    rows = list(csv.DictReader(GAZ.open(encoding="utf-8")))
    for r in rows:
        r["lat_n"] = _f(r["lat"])
        r["lon_n"] = _f(r["lon"])
        r["slots"] = _slots(r["people_and_events"])
    return rows


CATS = ["origin", "birth", "marriage", "residence", "death", "other"]
CAT_LABEL = {
    "origin": "Origins",
    "birth": "Births",
    "marriage": "Marriages",
    "residence": "Homes",
    "death": "Deaths",
    "other": "Other",
}


def _categories(row):
    text = row.get("people_and_events") or ""
    note = row.get("note") or ""
    blob = f"{text} {note}".lower()
    c = set()
    if re.search(r"\bborn\b|\bbirth\b|baptis", blob):
        c.add("birth")
    if re.search(r"\bmarri|\bwedding\b|\bmarried\b", blob):
        c.add("marriage")
    if re.search(r"\bdied\b|\bdeath\b|\bburied\b|\bburial\b|\bcemetery\b|\bfuneral\b|\bheadstone\b", blob):
        c.add("death")
    if re.search(r"\borigin\b|\bemigrat|\bancestr|\bhome country\b|\bnative of\b|\bcame from\b|\bcame to\b|\bsailed from\b", blob):
        c.add("origin")
    if re.search(r"\blived\b|\bresidence|\bhousehold\b|\bcensus\b|\bsettled\b|\bfarm at\b|bought a house|\bhome on\b|\bworked at\b", blob):
        c.add("residence")
    return [k for k in CATS if k in c] or ["other"]


def _primary(cats):
    for k in CATS:
        if k in cats:
            return k
    return "other"


def _group_map():
    m = {}
    for group in MERGE_GROUPS:
        key = group[0]
        for name in group:
            m[name] = key
    return m


def build():
    rows = load_rows()
    alias = _group_map()
    features = OrderedDict()
    check = []

    for r in rows:
        rec = r["place_as_recorded"]
        if rec in OMIT:
            check.append({
                "place_as_recorded": rec,
                "modern_name_or_identification": r["modern_name_or_identification"],
                "level": r["level"],
                "confidence": r["confidence"],
                "lat": r["lat"],
                "lon": r["lon"],
                "on_map": "no",
                "representation": "omitted",
                "feature_id": "",
                "categories": "",
                "reason": OMIT[rec],
            })
            continue
        if r["lat_n"] is None or r["lon_n"] is None:
            check.append({
                "place_as_recorded": rec,
                "modern_name_or_identification": r["modern_name_or_identification"],
                "level": r["level"],
                "confidence": r["confidence"],
                "lat": r["lat"],
                "lon": r["lon"],
                "on_map": "no",
                "representation": "omitted",
                "feature_id": "",
                "categories": "",
                "reason": "No coordinates in the gazetteer.",
            })
            continue

        lead = alias.get(rec, rec)
        fid = re.sub(r"[^a-z0-9]+", "-", lead.lower()).strip("-")
        kind = _kind(r)
        if lead not in features:
            features[lead] = {
                "id": fid,
                "name": r["modern_name_or_identification"],
                "short": _label(r),
                "recorded": rec,
                "level": r["level"],
                "kind": kind,
                "lat": r["lat_n"],
                "lon": r["lon_n"],
                "confidence": r["confidence"],
                "region": _region(r["lat_n"], r["lon_n"], rec, r["modern_name_or_identification"], r["note"]),
                "radius": _radius(r),
                "priority": _priority(r),
                "labelDir": _label_dir(r),
                "categories": [],
                "category": "other",
                "rows": [],
                "slots": [],
            }
        feat = features[lead]
        feat["rows"].append({
            "recorded": rec,
            "modern": r["modern_name_or_identification"],
            "level": r["level"],
            "confidence": r["confidence"],
            "events": r["people_and_events"],
            "note": r["note"],
            "slots": r["slots"],
        })
        feat["slots"] = sorted(set(feat["slots"]) | set(r["slots"]))
        feat["categories"] = [k for k in CATS if k in set(feat["categories"]) | set(_categories(r))]
        feat["category"] = _primary(feat["categories"])
        if _conf_rank(r["confidence"]) > _conf_rank(feat["confidence"]):
            feat["confidence"] = r["confidence"]
        if kind == "pin" and feat["kind"] != "pin":
            feat["kind"] = "pin"
            feat["lat"] = r["lat_n"]
            feat["lon"] = r["lon_n"]
        if _priority(r) > feat["priority"]:
            feat["priority"] = _priority(r)
            feat["short"] = _label(r)
            feat["labelDir"] = _label_dir(r)
        if _radius(r) > feat["radius"]:
            feat["radius"] = _radius(r)

        check.append({
            "place_as_recorded": rec,
            "modern_name_or_identification": r["modern_name_or_identification"],
            "level": r["level"],
            "confidence": r["confidence"],
            "lat": r["lat"],
            "lon": r["lon"],
            "on_map": "yes",
            "representation": "pin" if features[lead]["kind"] == "pin" else "general-area",
            "feature_id": fid,
            "categories": "",
            "reason": f"On the map as a {'pin' if features[lead]['kind']=='pin' else 'shaded or dashed general area'}.",
        })

    by_rec = {c["place_as_recorded"]: c for c in check}
    for lead, feat in features.items():
        for member in feat["rows"]:
            rec = member["recorded"]
            if rec in by_rec and by_rec[rec]["on_map"] == "yes":
                by_rec[rec]["representation"] = "pin" if feat["kind"] == "pin" else "general-area"
                by_rec[rec]["feature_id"] = feat["id"]
                by_rec[rec]["categories"] = "|".join(feat["categories"])

    with OUT_CHECK.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=[
            "place_as_recorded", "modern_name_or_identification", "level",
            "confidence", "lat", "lon", "on_map", "representation",
            "feature_id", "categories", "reason",
        ])
        w.writeheader()
        w.writerows(check)

    places = list(features.values())
    stats = {
        "gazetteer_rows": len(rows),
        "on_map": sum(1 for c in check if c["on_map"] == "yes"),
        "omitted": sum(1 for c in check if c["on_map"] == "no"),
        "features": len(places),
        "pins": sum(1 for p in places if p["kind"] == "pin"),
        "areas": sum(1 for p in places if p["kind"] != "pin"),
        "by_region": {},
        "omitted_names": [c["place_as_recorded"] for c in check if c["on_map"] == "no"],
    }
    for p in places:
        stats["by_region"][p["region"]] = stats["by_region"].get(p["region"], 0) + 1
    return places, check, stats


if __name__ == "__main__":
    places, check, stats = build()
    print(stats)
