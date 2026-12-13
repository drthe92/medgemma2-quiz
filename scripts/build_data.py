#!/usr/bin/env python3
"""Build the static quiz data from the frozen Phase 2 artefacts.

Inputs (in ./data):
  phase2_manifest.csv           135-case manifest
  images_manifest.csv           case_id -> filename for the 95 images
  quiz-mini20-selection.json    the 20-case mini test chosen by Muse
  phase2_text_cases.json        30 MCQs + 10 vignettes (Vietnamese + English)
  *_scored.csv                  per-case results for the 9 AI arms

Outputs:
  assets/js/data.js             window.QUIZ_DATA = {...}
  data/quiz-data.json           same object, for inspection
  assets/images/<filename>      95 frozen images (copied byte-for-byte)

Run from the project root:  python3 scripts/build_data.py
"""
from __future__ import annotations

import csv
import hashlib
import json
import random
import shutil
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
OUT_JS = ROOT / "assets" / "js" / "data.js"
OUT_JSON = DATA / "quiz-data.json"
OUT_IMAGES = ROOT / "assets" / "images"

MODELS = [
    {
        "id": "A_E4B",
        "short": "A",
        "name": "MedGemma 2 E4B",
        "desc": "Zero-shot, 4-bit",
        "group": "MedGemma",
        "color": "#1f7a8c",
    },
    {
        "id": "N26B",
        "short": "26B",
        "name": "MedGemma 2 26B",
        "desc": "Zero-shot, Q4_K_M",
        "group": "MedGemma",
        "color": "#2a9d8f",
    },
    {
        "id": "B",
        "short": "B",
        "name": "E4B + MED-RAG",
        "desc": "Truy xuất y khoa",
        "group": "MedGemma",
        "color": "#457b9d",
    },
    {
        "id": "B0",
        "short": "B0",
        "name": "E4B mô tả → chẩn đoán",
        "desc": "Không truy xuất",
        "group": "MedGemma",
        "color": "#6d9dc5",
    },
    {
        "id": "C",
        "short": "C",
        "name": "DeepSeek + MED-RAG",
        "desc": "Truy xuất y khoa",
        "group": "Mô hình đa dụng",
        "color": "#e9c46a",
    },
    {
        "id": "D",
        "short": "D",
        "name": "DeepSeek",
        "desc": "Zero-shot",
        "group": "Mô hình đa dụng",
        "color": "#f4a261",
    },
    {
        "id": "E",
        "short": "E",
        "name": "Gemini 4 Hydrogen",
        "desc": "High",
        "group": "Mô hình đa dụng",
        "color": "#e76f51",
    },
    {
        "id": "F",
        "short": "F",
        "name": "Gemini 4 Neon",
        "desc": "High",
        "group": "Mô hình đa dụng",
        "color": "#b56576",
    },
    {
        "id": "G",
        "short": "G",
        "name": "GPT-6.3 Astra",
        "desc": "Zero-shot",
        "group": "Mô hình đa dụng",
        "color": "#355070",
    },
]

SCORE_FILES = {
    "A_E4B": "medgemma2_e4b_colab_frozen_results_scored.csv",
    "N26B": "medgemma2_26b_phase2_v9_results_scored.csv",
    "B": "medgemma2_armb_step3_b_scored.csv",
    "B0": "medgemma2_armb_step3_b0_scored.csv",
    "C": "medgemma2_medrag_armc_results_scored.csv",
    "D": "medgemma2_medrag_armd_results_scored.csv",
    "E": "medgemma2_medrag_arme_results_scored.csv",
    "F": "medgemma2_medrag_armf_full135_results_scored.csv",
    "G": "astra_arm_g_results_scored.csv",
}

MODALITY_VI = {
    "OCT": "OCT hoàng điểm",
    "Corneal ulcer (slit-lamp)": "Sinh hiển vi giác mạc",
    "Fundus photo": "Ảnh đáy mắt",
    "Visual field (Humphrey)": "Thị trường Humphrey",
    "text MCQ": "Trắc nghiệm",
    "clinical vignette": "Tình huống lâm sàng",
}

MODALITY_SHORT = {
    "OCT": "OCT",
    "Corneal ulcer (slit-lamp)": "Giác mạc",
    "Fundus photo": "Đáy mắt",
    "Visual field (Humphrey)": "Thị trường",
    "text MCQ": "MCQ",
    "clinical vignette": "Vignette",
}

DISEASE_VI = {
    "AMD": "AMD — thoái hóa hoàng điểm tuổi già",
    "Normal": "Bình thường",
    "DME": "DME — phù hoàng điểm đái tháo đường",
    "ERM": "ERM — màng trước võng mạc",
    "RVO": "RVO — tắc tĩnh mạch võng mạc",
    "Fungal": "Nấm — viêm giác mạc do nấm",
    "Bacterial": "Vi khuẩn — viêm giác mạc do vi khuẩn",
    "Herpes": "Herpes — viêm giác mạc do Herpes simplex",
    "Diabetic retinopathy": "Bệnh võng mạc đái tháo đường",
    "Glaucoma": "Glaucoma — bệnh lý đĩa thị",
    "Glaucoma arcuate": "Glaucoma — ám điểm hình cung",
    "Hemianopia": "Bán manh (hemianopia)",
}


def read_csv(path: Path) -> list[dict]:
    with path.open(newline="", encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def seeded_rng(*parts: str) -> random.Random:
    digest = hashlib.sha256("|".join(parts).encode("utf-8")).hexdigest()
    return random.Random(int(digest[:16], 16))


def build_image_options(case_id: str, modality: str, correct_class: str, classes: list[str]) -> list[dict]:
    """Four options, drawn from the disease classes of the same modality.

    VF has only three classes in the frozen manifest, so it keeps three.
    OCT has five; each case shows the correct class plus three deterministic
    distractors, which keeps every option set at four.
    """
    pool = [c for c in classes if c != correct_class]
    wanted = 3 if len(classes) >= 4 else len(classes) - 1
    rng = seeded_rng("options", case_id)
    distractors = rng.sample(pool, wanted)
    labels = [correct_class] + distractors
    rng.shuffle(labels)
    keys = "ABCD"
    return [
        {"key": keys[i], "text": DISEASE_VI.get(label, label), "en": label}
        for i, label in enumerate(labels)
    ]


def main() -> None:
    manifest = read_csv(DATA / "phase2_manifest.csv")
    images = {row["case_id"]: row for row in read_csv(DATA / "images_manifest.csv")}
    mini_selection = json.loads((DATA / "quiz-mini20-selection.json").read_text(encoding="utf-8"))
    text_cases = {row["case_id"]: row for row in json.loads((DATA / "phase2_text_cases.json").read_text(encoding="utf-8"))}

    scores: dict[str, dict[str, bool | None]] = {}
    for arm, filename in SCORE_FILES.items():
        rows = read_csv(DATA / filename)
        scores[arm] = {
            row["case_id"]: (row["scored_correct"] == "True")
            for row in rows
        }

    classes_by_modality: dict[str, list[str]] = {}
    for row in manifest:
        bucket = classes_by_modality.setdefault(row["modality"], [])
        if row["disease_class"] not in bucket:
            bucket.append(row["disease_class"])
    for modality, classes in classes_by_modality.items():
        # Stable, clinically sensible order rather than first-seen order.
        preferred = [
            "AMD", "Normal", "DME", "ERM", "RVO",
            "Fungal", "Bacterial", "Herpes",
            "Diabetic retinopathy", "Glaucoma",
            "Glaucoma arcuate", "Hemianopia",
        ]
        classes_by_modality[modality] = sorted(classes, key=lambda c: preferred.index(c) if c in preferred else 99)

    cases: list[dict] = []
    missing_images: list[str] = []
    image_counter = 0
    image_map: list[dict] = []
    for row in manifest:
        case_id = row["case_id"]
        modality = row["modality"]
        case: dict = {
            "id": case_id,
            "modality": modality,
            "modalityVi": MODALITY_VI.get(modality, modality),
            "modalityShort": MODALITY_SHORT.get(modality, modality),
            "diseaseClass": row["disease_class"],
            "diseaseClassVi": DISEASE_VI.get(row["disease_class"], row["disease_class"]),
            "truth": row["ground_truth"],
            "source": row["source_citation"],
            "sourceUrl": row["source_url"],
            "license": row["license"],
            "pilot": row["pilot_included"] == "True",
            "models": {},
            "modelsRan": 0,
            "modelsCorrect": 0,
        }

        if modality in ("text MCQ", "clinical vignette"):
            meta = text_cases.get(case_id)
            if meta is None:
                raise SystemExit(f"Missing text case definition for {case_id}")
            case.update({
                "kind": meta["type"],
                "topicVi": meta["topic_vi"],
                "question": meta["q_vi"],
                "questionEn": meta["q_en"],
                "options": [
                    {"key": opt["key"], "text": opt["vi"], "en": opt.get("en")}
                    for opt in meta["options"]
                ],
                "answer": meta["answer"],
                "image": None,
            })
        else:
            image_meta = images.get(case_id)
            if image_meta is None:
                raise SystemExit(f"Missing image manifest row for {case_id}")
            filename = image_meta["filename"]
            local_image = DATA / "images" / "images" / filename
            if not local_image.exists():
                missing_images.append(case_id)
            image_counter += 1
            # Neutral web filename: the URL must not reveal the diagnosis
            # (e.g. oct_amd_02.jpg would spoil the answer in devtools).
            neutral_name = f"q-{image_counter:03d}{Path(filename).suffix.lower()}"
            options = build_image_options(
                case_id, modality, row["disease_class"], classes_by_modality[modality]
            )
            case.update({
                "kind": "image",
                "topicVi": DISEASE_VI.get(row["disease_class"], row["disease_class"]),
                "question": "Chẩn đoán nào phù hợp nhất với hình ảnh này?",
                "questionEn": "Which diagnosis is most consistent with this image?",
                "options": options,
                "answer": next(o["key"] for o in options if o["en"] == row["disease_class"]),
                "image": neutral_name,
                "originalImage": filename,
                "imageWidth": image_meta.get("width"),
                "imageHeight": image_meta.get("height"),
            })
            image_map.append({
                "file": neutral_name,
                "case_id": case_id,
                "original_file": filename,
                "source": row["source_citation"],
                "license": row["license"],
                "source_url": row["source_url"],
            })

        for model in MODELS:
            arm = model["id"]
            value = scores[arm].get(case_id)
            if value is None:
                value = None  # only if a score file lacks the case
            case["models"][arm] = value
            if value is not None:
                case["modelsRan"] += 1
                if value:
                    case["modelsCorrect"] += 1

        cases.append(case)

    if missing_images:
        raise SystemExit(f"Missing {len(missing_images)} images: {missing_images[:10]}")

    by_id = {case["id"]: case for case in cases}
    mini_ids = [row["case_id"] for row in mini_selection]
    if len(mini_ids) != 20:
        raise SystemExit(f"Mini test must have 20 cases, found {len(mini_ids)}")
    unknown = [cid for cid in mini_ids if cid not in by_id]
    if unknown:
        raise SystemExit(f"Unknown mini case ids: {unknown}")

    # Scoreboards are derived from the same per-case data the app shows,
    # so the numbers can never drift from the review screen.
    def aggregate(ids: list[str]) -> dict:
        selected = [by_id[cid] for cid in ids]
        image_ids = [c["id"] for c in selected if c["kind"] == "image"]
        text_ids = [c["id"] for c in selected if c["kind"] != "image"]
        oct_ids = [c["id"] for c in selected if c["modality"] == "OCT"]
        out = {
            "n": len(selected),
            "nImage": len(image_ids),
            "nText": len(text_ids),
            "nOct": len(oct_ids),
            "models": {},
        }
        for model in MODELS:
            arm = model["id"]
            def count(subset: list[str]) -> dict:
                ran = [cid for cid in subset if by_id[cid]["models"][arm] is not None]
                right = [cid for cid in ran if by_id[cid]["models"][arm]]
                return {"correct": len(right), "ran": len(ran)}
            out["models"][arm] = {
                "image": count(image_ids),
                "text": count(text_ids),
                "oct": count(oct_ids),
                "total": count(ids),
            }
        return out

    scoreboards = {"mini": aggregate(mini_ids), "full": aggregate([c["id"] for c in cases])}

    licenses = Counter(case["license"] for case in cases if case["kind"] == "image")
    risky_license_markers = ("Unknown", "Unconfirmed", "NC", "ND")
    risky_cases = [
        {
            "id": case["id"],
            "license": case["license"],
            "source": case["source"],
            "sourceUrl": case["sourceUrl"],
        }
        for case in cases
        if case["kind"] == "image" and any(marker in case["license"] for marker in risky_license_markers)
    ]

    payload = {
        "generatedAt": "2026-12-11",
        "study": {
            "title": "Đấu với AI — MedGemma 2 nhãn khoa",
            "totalCases": len(cases),
            "imageCases": sum(1 for c in cases if c["kind"] == "image"),
            "textCases": sum(1 for c in cases if c["kind"] != "image"),
            "miniCases": len(mini_ids),
            "octCases": sum(1 for c in cases if c["modality"] == "OCT"),
            "version": "MedGemma 2 — bản thảo v1 (11/12/2026)",
        },
        "models": MODELS,
        "cases": cases,
        "miniIds": mini_ids,
        "fullIds": [case["id"] for case in cases],
        "scoreboards": scoreboards,
        "licenses": {
            "counts": dict(sorted(licenses.items())),
            "riskyCases": risky_cases,
        },
    }

    OUT_JSON.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    OUT_JS.parent.mkdir(parents=True, exist_ok=True)
    OUT_JS.write_text(
        "/* Generated by scripts/build_data.py — do not edit by hand. */\n"
        "window.QUIZ_DATA = "
        + json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        + ";\n",
        encoding="utf-8",
    )

    OUT_IMAGES.mkdir(parents=True, exist_ok=True)
    copied = 0
    expected_names = set()
    for case in cases:
        if not case["image"]:
            continue
        expected_names.add(case["image"])
        src = DATA / "images" / "images" / case["originalImage"]
        dst = OUT_IMAGES / case["image"]
        if not dst.exists() or dst.stat().st_size != src.stat().st_size:
            shutil.copy2(src, dst)
            copied += 1
    # Remove stale generated files from an older build (descriptive names).
    for stale in OUT_IMAGES.iterdir():
        if stale.is_file() and stale.name not in expected_names:
            stale.unlink()
    with (DATA / "image-map.csv").open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=["file", "case_id", "original_file", "source", "license", "source_url"])
        writer.writeheader()
        writer.writerows(image_map)

    print(f"Wrote {OUT_JS.relative_to(ROOT)}")
    print(f"Wrote {OUT_JSON.relative_to(ROOT)}")
    print(f"Images: {len(list(OUT_IMAGES.iterdir()))} in {OUT_IMAGES.relative_to(ROOT)} ({copied} copied now)")
    print(f"Image map: {(DATA / 'image-map.csv').relative_to(ROOT)}")
    print(f"Cases: {len(cases)} | mini: {len(mini_ids)} | images: {payload['study']['imageCases']} | text: {payload['study']['textCases']}")
    print("Mini scoreboard:")
    for model in MODELS:
        s = scoreboards["mini"]["models"][model["id"]]
        total = s["total"]
        print(f"  {model['short']:>3}  image {s['image']['correct']}/{s['image']['ran']}  text {s['text']['correct']}/{s['text']['ran']}  total {total['correct']}/{total['ran']}")
    print("Full scoreboard:")
    for model in MODELS:
        s = scoreboards["full"]["models"][model["id"]]
        total = s["total"]
        print(f"  {model['short']:>3}  image {s['image']['correct']}/{s['image']['ran']}  text {s['text']['correct']}/{s['text']['ran']}  total {total['correct']}/{total['ran']}")
    print(f"Licences needing review before public redistribution: {len(risky_cases)}")


if __name__ == "__main__":
    main()
