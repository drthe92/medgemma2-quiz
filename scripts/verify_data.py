#!/usr/bin/env python3
"""Sanity checks for the generated quiz data.

Run after scripts/build_data.py:
    python3 scripts/verify_data.py
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / "data" / "quiz-data.json").read_text(encoding="utf-8"))

cases = DATA["cases"]
by_id = {c["id"]: c for c in cases}

assert len(cases) == 135, len(cases)
assert sum(1 for c in cases if c["kind"] == "image") == 95
assert sum(1 for c in cases if c["kind"] != "image") == 40
assert len(DATA["miniIds"]) == 20
assert len(set(DATA["miniIds"])) == 20
assert all(cid in by_id for cid in DATA["miniIds"])

for c in cases:
    keys = [o["key"] for o in c["options"]]
    assert len(keys) == len(set(keys)), c["id"]
    assert c["answer"] in keys, (c["id"], c["answer"], keys)
    assert len(c["options"]) in (3, 4), (c["id"], len(c["options"]))
    if c["kind"] == "image":
        assert c["image"], c["id"]
        assert c["image"].startswith("q-"), (c["id"], c["image"])
        assert c.get("originalImage"), c["id"]
        assert (ROOT / "assets" / "images" / c["image"]).exists(), c["id"]
        assert c["license"] and c["source"], c["id"]
    else:
        assert c["question"] and c["questionEn"], c["id"]
    assert set(c["models"]) == {m["id"] for m in DATA["models"]}, c["id"]

full = DATA["scoreboards"]["full"]["models"]
expected_full = {
    "A_E4B": (29, 38, 67),
    "N26B": (43, 39, 82),
    "B": (21, 39, 60),
    "B0": (30, 38, 68),
    "C": (48, 38, 86),
    "D": (41, 40, 81),
    "E": (84, 40, 124),
    "F": (86, 40, 126),
    "G": (93, 40, 133),
}
for model, (image, text, total) in expected_full.items():
    s = full[model]
    assert (s["image"]["correct"], s["text"]["correct"], s["total"]["correct"]) == (image, text, total), (model, s)

mini = DATA["scoreboards"]["mini"]["models"]
expected_mini = {
    "A_E4B": (4, 4, 8),
    "N26B": (6, 6, 12),
    "B": (3, 6, 9),
    "B0": (4, 4, 8),
    "C": (6, 5, 11),
    "D": (3, 6, 9),
    "E": (14, 6, 20),
    "F": (13, 6, 19),
    "G": (14, 6, 20),
}
for model, (image, text, total) in expected_mini.items():
    s = mini[model]
    assert (s["image"]["correct"], s["text"]["correct"], s["total"]["correct"]) == (image, text, total), (model, s)

assert DATA["study"]["octCases"] == 35
assert len(DATA["licenses"]["riskyCases"]) == 25

import csv
with (ROOT / "data" / "image-map.csv").open(encoding="utf-8") as fh:
    image_map = list(csv.DictReader(fh))
assert len(image_map) == 95, len(image_map)
assert all(row["file"].startswith("q-") for row in image_map)

print("OK: 135 ca, 95 ảnh, 40 text, 20 ca mini, đáp án và điểm AI khớp số công bố.")
