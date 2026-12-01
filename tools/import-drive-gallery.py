#!/usr/bin/env python3
"""Import product photos from a shared Google Drive folder into the storefront.

Drive layout
------------
Share one parent folder as "Anyone with the link" -> Viewer. Inside it, make one
folder per product. The folder name must start with the product ID used by the
site (for example ``stk-01`` or ``kathor-clock``); a friendly suffix is fine.

    Hickey Store Photos/
      stk-01 - 75% Survivor/
        1-sticker.jpg        # flat sticker
        2-product.jpg        # sticker on a product
        3-pack.jpg           # pack of stickers on a product
      stk-02 - Proxy Certified/
        1-sticker.png
        2-product.png
        3-pack.png
      kathor-clock/
        1-sticker.jpg
        2-product.jpg
        3-pack.jpg

Files are copied into ``assets/product-gallery/<product-id>/`` and
``product-gallery.js`` is regenerated from those folders. The live carousel
reads that manifest.

Usage
-----
    python3 tools/import-drive-gallery.py --url "https://drive.google.com/drive/folders/FOLDER_ID"

or, after dropping photos into ``assets/product-gallery/`` yourself:

    python3 tools/import-drive-gallery.py --rebuild

The Drive route needs ``gdown`` (``python3 -m pip install gdown``). Only public
or link-shared folders work; private folders require Google credentials.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
import tempfile
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
OUT_DIR = REPO / "assets" / "product-gallery"
MANIFEST = REPO / "product-gallery.js"
IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif"}
SLIDE_LABELS = {1: "Sticker", 2: "On a product", 3: "In a pack"}
SLIDE_SLUGS = {1: "sticker", 2: "product", 3: "pack"}


def normalize(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")


def load_catalog() -> tuple[set[str], dict[str, str]]:
    """Return product IDs plus normalized display-name aliases."""
    ids: set[str] = {"custom-pack"}
    aliases: dict[str, str] = {
        "custom-pack": "custom-pack",
        "build-your-own-custom-sticker-pack": "custom-pack",
    }
    catalog = REPO / "functions" / "_catalog.js"
    if catalog.exists():
        text = catalog.read_text(encoding="utf-8")
        ids.update(m.group(1) for m in re.finditer(r'^\s*"?([A-Za-z0-9][A-Za-z0-9-]*)"?\s*:\s*\{\s*name:', text, re.M))
        for product_id, name in re.findall(r'\["(stk-\d{2})",\s*"([^"]+)"', text):
            ids.add(product_id)
            aliases[normalize(name)] = product_id
        for product_id, name in re.findall(r'\["(pack-[a-z0-9-]+)",\s*"([^"]+)"', text):
            ids.add(product_id)
            aliases[normalize(name)] = product_id
        for product_id, name in re.findall(r'"([a-z0-9-]+)":\s*\{\s*name:\s*"([^"]+)"', text):
            ids.add(product_id)
            aliases[normalize(name)] = product_id
    stickers = REPO / "stickers-catalog.js"
    if stickers.exists():
        text = stickers.read_text(encoding="utf-8")
        ids.update(re.findall(r'"(stk-\d{2})"', text))
        for product_id, name in re.findall(r'\["(stk-\d{2})",\s*"([^"]+)"', text):
            aliases[normalize(name)] = product_id
    return ids, aliases


def canonical_id(folder_name: str, known: set[str], aliases: dict[str, str] | None = None) -> str | None:
    aliases = aliases or {}
    normalized = normalize(folder_name)
    if not normalized:
        return None
    if normalized in known:
        return normalized
    if normalized in aliases:
        return aliases[normalized]

    # "stk-01 - 75% Survivor" or "75% Survivor (stk-01)"
    for product_id in sorted(known, key=len, reverse=True):
        if (
            normalized.startswith(product_id + "-")
            or normalized.endswith("-" + product_id)
            or ("-" + product_id + "-") in normalized
        ):
            return product_id

    # "Kathor Clock" -> normalized display name
    for alias, product_id in sorted(aliases.items(), key=lambda item: len(item[0]), reverse=True):
        if normalized.startswith(alias + "-") or normalized == alias:
            return product_id
    return None


def slide_rank(path: Path) -> tuple[int, str]:
    name = path.stem.lower()
    match = re.match(r"^\s*(\d+)", name)
    if match:
        return (int(match.group(1)), name)
    if any(key in name for key in ("sticker", "flat", "design", "artwork", "art")):
        return (1, name)
    if any(key in name for key in ("product", "lifestyle", "mockup", "on-hand", "onhand", "applied")):
        return (2, name)
    if any(key in name for key in ("pack", "bundle", "set", "sheet", "collection")):
        return (3, name)
    return (10, name)


def label_for(path: Path, rank: int) -> str:
    if rank in SLIDE_LABELS:
        return SLIDE_LABELS[rank]
    words = re.sub(r"^\d+[-_ ]*", "", path.stem).replace("-", " ").replace("_", " ").strip()
    return words.title() or "Photo"


def collect_product_folders(root: Path, known: set[str], aliases: dict[str, str] | None = None) -> dict[str, list[Path]]:
    found: dict[str, list[Path]] = {}
    for directory in [root, *[p for p in root.rglob("*") if p.is_dir()]]:
        images = [
            item for item in directory.iterdir()
            if item.is_file() and item.suffix.lower() in IMAGE_EXTS and not item.name.startswith(".")
        ]
        if not images:
            continue
        product_id = canonical_id(directory.name, known, aliases)
        if not product_id:
            continue
        found.setdefault(product_id, []).extend(images)
    return found


def import_drive(url: str) -> None:
    try:
        import gdown
    except ImportError:
        sys.exit("gdown is missing. Run: python3 -m pip install gdown")

    with tempfile.TemporaryDirectory(prefix="hickey-drive-") as temporary:
        download_dir = Path(temporary)
        print("Downloading shared Drive folder…")
        gdown.download_folder(url=url, output=str(download_dir), quiet=False, use_cookies=False, retries=3)
        known, aliases = load_catalog()
        found = collect_product_folders(download_dir, known, aliases)

        if not found:
            sys.exit(
                "No product folders found. Name each folder with its product ID, "
                "for example 'stk-01' or 'kathor-clock', and put the three photos inside."
            )

        OUT_DIR.mkdir(parents=True, exist_ok=True)
        for product_id, images in sorted(found.items()):
            target = OUT_DIR / product_id
            target.mkdir(parents=True, exist_ok=True)
            for old in target.iterdir():
                if old.is_file() and re.match(r"^\d+-", old.name):
                    old.unlink()

            ordered = sorted(images, key=slide_rank)
            used_ranks: dict[int, int] = {}
            for image in ordered:
                rank, _ = slide_rank(image)
                used_ranks[rank] = used_ranks.get(rank, 0) + 1
                suffix = "" if used_ranks[rank] == 1 else f"-{used_ranks[rank]}"
                slug = SLIDE_SLUGS.get(rank) or normalize(label_for(image, rank))
                destination = target / f"{rank}-{slug}{suffix}{image.suffix.lower()}"
                shutil.copy2(image, destination)
            print(f"  {product_id}: {len(ordered)} photo(s)")

    rebuild_manifest()


def rebuild_manifest() -> None:
    galleries: dict[str, list[dict[str, str]]] = {}
    if OUT_DIR.exists():
        for product_dir in sorted(p for p in OUT_DIR.iterdir() if p.is_dir()):
            images = sorted(
                (p for p in product_dir.iterdir() if p.is_file() and p.suffix.lower() in IMAGE_EXTS),
                key=slide_rank,
            )
            if not images:
                continue
            galleries[product_dir.name] = [
                {
                    "src": image.relative_to(REPO).as_posix(),
                    "label": label_for(image, slide_rank(image)[0]),
                }
                for image in images
            ]

    lines = [
        "/*",
        " * Product photo galleries.",
        " *",
        " * Generated by tools/import-drive-gallery.py, but safe to edit by hand.",
        " * Each key is a product ID from the storefront catalog. Each value is an",
        " * ordered list of photos shown in the product carousel.",
        " *",
        ' *   window.HICKEY_GALLERIES = {',
        ' *     "stk-01": [',
        ' *       { src: "assets/product-gallery/stk-01/1-sticker.png", label: "Sticker" },',
        ' *       { src: "assets/product-gallery/stk-01/2-product.png", label: "On a product" },',
        ' *       { src: "assets/product-gallery/stk-01/3-pack.png", label: "In a pack" }',
        " *     ]",
        " *   };",
        " *",
        " * Products without a gallery entry still get the standard three views for",
        " * stickers (flat sticker, on a laptop, in a pack) rendered by script.js.",
        " * Adding an entry here overrides those generated views with your own photos.",
        " */",
        "window.HICKEY_GALLERIES = {",
    ]
    for product_id, entries in galleries.items():
        lines.append(f"  {json.dumps(product_id)}: [")
        for entry in entries:
            lines.append(
                "    { src: " + json.dumps(entry["src"]) +
                ", label: " + json.dumps(entry["label"]) + " },"
            )
        lines.append("  ],")
    lines.append("};")
    MANIFEST.write_text("\n".join(lines) + "\n", encoding="utf-8")

    if galleries:
        print(f"Wrote {MANIFEST.relative_to(REPO)} for {len(galleries)} product(s).")
    else:
        print(f"Wrote an empty {MANIFEST.relative_to(REPO)}.")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--url", help="Public Google Drive folder URL")
    parser.add_argument("--rebuild", action="store_true", help="Rebuild product-gallery.js from assets/product-gallery")
    args = parser.parse_args()

    if args.url:
        import_drive(args.url)
    elif args.rebuild:
        rebuild_manifest()
    else:
        parser.print_help()
        sys.exit(1)


if __name__ == "__main__":
    main()
