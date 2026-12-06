#!/usr/bin/env python3
# Showcase copy: algorithm unchanged; no family data.
"""NAD83(CSRS) <-> WGS84 pipeline for Nova Scotia deed lots.

Canonical working CRS
    EPSG:2961  NAD83(CSRS) / UTM zone 20N
    This is the native CRS of Nova Scotia's provincial GIS services
    (NSGI "UT83" layers report wkid 2038, latestWkid 2961).

Note on "MTM Zone 4"
    The true Nova Scotia MTM Zone 4 CRS is
    EPSG:8082  NAD83(CSRS)v6 / MTM NS 2010 zone 4
    (Transverse Mercator, lon_0=-61.5, k=0.9999, false easting=24 500 000).
    EPSG:2961 is UTM zone 20N, not MTM. Both share the NAD83(CSRS) datum;
    this module converts between them with no datum shift. New lots should
    be computed in EPSG:2961 (the provincial GIS metre grid) and, if a
    survey/MTM file is needed, also written in EPSG:8082.

Display CRS (Leaflet, Esri and OSM tiles)
    EPSG:4326  WGS 84 geographic   — GeoJSON / Leaflet
    EPSG:3857  WGS 84 Web Mercator — the tile CRS for Esri World Imagery,
                                     Esri World Topo Map, Esri World
                                     Shaded Relief / Hillshade, and OSM.

Datum transform
    NAD83(CSRS) -> WGS 84 uses PROJ's "NAD83(CSRS) to WGS 84 (2)" Helmert
    (EPSG guidance; parameters x=-0.991 m, y=1.9072 m, z=0.5129 m plus
    small rotations). This is the same path the NS ArcGIS REST services
    use when they return outSR=4326 or 3857, so parcel vertices land on
    Esri imagery with no extra datum offset.

Do not use the identity/null NAD83=WGS84 shortcut (PROJ's alternate
operation "NAD83(CSRS) to WGS 84 (1)").
"""
from __future__ import annotations
from pyproj import CRS, Transformer
from pyproj.transformer import TransformerGroup

EPSG_CANON = 2961          # NAD83(CSRS) / UTM zone 20N
EPSG_MTM4 = 8082           # NAD83(CSRS)v6 / MTM NS 2010 zone 4
EPSG_WGS84 = 4326
EPSG_WEBMERC = 3857

def _helmert(src: int, dst: int) -> Transformer:
    """Best-available PROJ transformer (Helmert datum shift when present)."""
    tg = TransformerGroup(src, dst, always_xy=True)
    if not tg.transformers:
        return Transformer.from_crs(src, dst, always_xy=True)
    # Prefer an operation whose description mentions the Helmert / "(2)"
    # NAD83(CSRS) to WGS 84 (2) pipeline; fall back to PROJ's first choice.
    for t in tg.transformers:
        desc = (t.description or "") + " " + str(t)
        if "WGS 84 (2)" in desc or "helmert" in desc.lower():
            return t
    return tg.transformers[0]

# Pre-built transformers (always_xy: easting/longitude first)
TO_WGS84 = _helmert(EPSG_CANON, EPSG_WGS84)
TO_WEBMERC = _helmert(EPSG_CANON, EPSG_WEBMERC)
FROM_WGS84 = _helmert(EPSG_WGS84, EPSG_CANON)
TO_MTM4 = Transformer.from_crs(EPSG_CANON, EPSG_MTM4, always_xy=True)
FROM_MTM4 = Transformer.from_crs(EPSG_MTM4, EPSG_CANON, always_xy=True)

def to_wgs84(e, n):
    """EPSG:2961 metres -> (lon, lat) WGS 84."""
    return TO_WGS84.transform(e, n)

def from_wgs84(lon, lat):
    """(lon, lat) WGS 84 -> EPSG:2961 metres."""
    return FROM_WGS84.transform(lon, lat)

def to_mtm4(e, n):
    return TO_MTM4.transform(e, n)

def ring2961_to_wgs84(ring):
    """[(e,n), ...] in EPSG:2961 -> [(lon,lat), ...] WGS 84, 7 d.p."""
    out = []
    for e, n in ring:
        lon, lat = to_wgs84(e, n)
        out.append((round(lon, 7), round(lat, 7)))
    return out

def ring2961_to_mtm4(ring):
    out = []
    for e, n in ring:
        x, y = to_mtm4(e, n)
        out.append((round(x, 3), round(y, 3)))
    return out

def crs2961_properties():
    c = CRS.from_epsg(EPSG_CANON)
    return {"name": c.name, "epsg": EPSG_CANON}

def pipeline_note() -> str:
    # Touch the transformer so PROJ fills in the description.
    TO_WGS84.transform(500000, 5000000)
    return (
        f"Working CRS: EPSG:{EPSG_CANON} ({CRS.from_epsg(EPSG_CANON).name}). "
        f"Display: EPSG:{EPSG_WGS84} / EPSG:{EPSG_WEBMERC}. "
        f"Transform: {TO_WGS84.description}."
    )
