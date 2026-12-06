#!/usr/bin/env python3
"""Sync sticker categories, Packs, designs, and product photos from Google Drive.

Expected Google Drive folder structure (shared as Anyone with the link -> Viewer):

    Parent Folder/
      Packs/                        <- maps to the Packs tab (featuredPacks)
        Pack Name 1/
          1.png
          2.jpg
      Category A/                   <- maps to a Sticker category tab
        Design Name 1/
          1.png
          2.jpg
        Design Name 2 [39]/         <- optional price override in INR
          photo.png
      Category B/
        ...

Running this script downloads the folder tree, optimizes images into
`assets/stickers/<category-slug>/<design-slug>/`, and regenerates:
  - stickers-catalog.js
  - product-gallery.js
  - functions/_catalog.js (preserving KEYCHAIN_CATALOG)
  - index.html cache-busting query versions
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
import tempfile
import time
from pathlib import Path

from PIL import Image, ImageOps

REPO = Path(__file__).resolve().parent.parent
OUT_DIR = REPO / "assets" / "stickers"
STICKERS_CATALOG_PATH = REPO / "stickers-catalog.js"
GALLERY_PATH = REPO / "product-gallery.js"
SERVER_CATALOG_PATH = REPO / "functions" / "_catalog.js"
INDEX_HTML_PATH = REPO / "index.html"

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif"}
MAX_EDGE_PX = 1600
WEBP_QUALITY = 84


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug or "item"


def natural_sort_key(path: Path) -> list:
    parts = re.split(r"(\d+)", path.name.lower())
    return [int(p) if p.isdigit() else p for p in parts]


def parse_name_and_price(folder_name: str, default_price: int) -> tuple[str, int]:
    """Allow optional price suffix like 'Design Name [39]' or 'Design Name (₹39)'."""
    clean = folder_name.strip()
    match = re.search(r"(?:\s*[\[\(]\s*(?:₹|rs\.?\s*|inr\s*)?(\d+)\s*[\]\)]\s*)$", clean, re.IGNORECASE)
    if match:
        price = max(1, int(match.group(1)))
        name = clean[: match.start()].strip()
        if name:
            return name, price
    return clean, default_price


def extract_folder_id(url_or_id: str) -> str:
    text = url_or_id.strip()
    m = re.search(r"/folders/([a-zA-Z0-9_-]+)", text)
    if m:
        return m.group(1)
    m = re.search(r"[?&]id=([a-zA-Z0-9_-]+)", text)
    if m:
        return m.group(1)
    return text


FOLDER_MIME = "application/vnd.google-apps.folder"


def _list_public_drive_folder(folder_id: str) -> list[tuple[str, str, str]]:
    """Return [(id, name, mime_type), ...] for a publicly shared Google Drive folder."""
    import urllib.request

    url = f"https://drive.google.com/drive/folders/{folder_id}"
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"},
    )
    html = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", errors="ignore")
    # Match window['_DRIVE_ivd'] = '...'; handling escaped single quotes inside the string
    m = re.search(r"window\['_DRIVE_ivd'\]\s*=\s*'((?:\\.|[^'\\])*)';", html)
    if not m:
        print(f"  [debug] _DRIVE_ivd not found for folder {folder_id}")
        return []
    raw = re.sub(r"\\x([0-9a-fA-F]{2})", lambda x: chr(int(x.group(1), 16)), m.group(1))
    raw = raw.replace("\\/", "/").replace("\\'", "'")
    try:
        data = json.loads(raw)
    except Exception as exc:
        print(f"  [debug] JSON parse error for folder {folder_id}: {exc}")
        return []
    entries = data[0] if isinstance(data, list) and data and isinstance(data[0], list) else []
    items: list[tuple[str, str, str]] = []
    for entry in entries:
        if isinstance(entry, list) and len(entry) >= 4:
            fid, name, mime = entry[0], entry[2], entry[3]
            if isinstance(fid, str) and isinstance(name, str) and isinstance(mime, str):
                items.append((fid, name, mime))
    return items


def _safe_dirname(name: str) -> str:
    return re.sub(r'[\\/:*?"<>|]+', " - ", name).strip() or "item"


def download_drive_folder(url_or_id: str, dest: Path) -> Path:
    import gdown

    root_id = extract_folder_id(url_or_id)
    print(f"Scanning Google Drive root folder: {root_id}")
    cat_entries = [e for e in _list_public_drive_folder(root_id) if e[2] == FOLDER_MIME]

    if not cat_entries:
        # Fallback to gdown folder download if Drive HTML format changes
        drive_url = f"https://drive.google.com/drive/folders/{root_id}"
        gdown.download_folder(url=drive_url, output=str(dest), quiet=False, use_cookies=False, remaining_ok=True)
        return dest

    # Preserve exact original category/design names (including slashes like "TV Shows/Movies")
    # by writing a small .display_name marker inside each sanitized directory.
    for cat_id, cat_name, _ in cat_entries:
        cat_dir = dest / _safe_dirname(cat_name)
        cat_dir.mkdir(parents=True, exist_ok=True)
        (cat_dir / ".display_name").write_text(cat_name.strip(), encoding="utf-8")

        design_entries = [e for e in _list_public_drive_folder(cat_id) if e[2] == FOLDER_MIME]
        print(f"  Category '{cat_name}': {len(design_entries)} design folder(s)")
        for design_id, design_name, _ in design_entries:
            design_dir = cat_dir / _safe_dirname(design_name)
            design_dir.mkdir(parents=True, exist_ok=True)
            (design_dir / ".display_name").write_text(design_name.strip(), encoding="utf-8")

            file_entries = [e for e in _list_public_drive_folder(design_id) if e[2] != FOLDER_MIME]
            for file_id, file_name, _ in file_entries:
                ext = Path(file_name).suffix.lower()
                if ext not in IMAGE_EXTS:
                    continue
                out_path = design_dir / _safe_dirname(file_name)
                try:
                    gdown.download(id=file_id, output=str(out_path), quiet=True)
                except Exception as exc:
                    print(f"    Warning: failed to download {cat_name}/{design_name}/{file_name}: {exc}")
    return dest


def pad_to_square_seamless(img: Image.Image) -> Image.Image:
    """Pad non-square images to 1:1 by extending edge strips seamlessly without cropping."""
    w, h = img.size
    side = max(w, h)
    if side == 0 or abs(w - h) / side <= 0.02:
        return img

    # If image has transparent corners, pad with full transparency
    if img.mode == "RGBA":
        alpha = img.getchannel("A")
        corners = [
            alpha.getpixel((0, 0)),
            alpha.getpixel((w - 1, 0)),
            alpha.getpixel((0, h - 1)),
            alpha.getpixel((w - 1, h - 1)),
        ]
        if max(corners) < 16:
            canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
            canvas.paste(img, ((side - w) // 2, (side - h) // 2))
            return canvas

    canvas = Image.new(img.mode, (side, side))
    if w > h:
        top_pad = (side - h) // 2
        bottom_pad = side - h - top_pad
        strip_h = min(2, h)
        if top_pad > 0:
            top_strip = img.crop((0, 0, w, strip_h)).resize((w, top_pad), Image.Resampling.BILINEAR)
            canvas.paste(top_strip, (0, 0))
        if bottom_pad > 0:
            bottom_strip = img.crop((0, h - strip_h, w, h)).resize((w, bottom_pad), Image.Resampling.BILINEAR)
            canvas.paste(bottom_strip, (0, top_pad + h))
        canvas.paste(img, (0, top_pad))
    else:
        left_pad = (side - w) // 2
        right_pad = side - w - left_pad
        strip_w = min(2, w)
        if left_pad > 0:
            left_strip = img.crop((0, 0, strip_w, h)).resize((left_pad, h), Image.Resampling.BILINEAR)
            canvas.paste(left_strip, (0, 0))
        if right_pad > 0:
            right_strip = img.crop((w - strip_w, 0, w, h)).resize((right_pad, h), Image.Resampling.BILINEAR)
            canvas.paste(right_strip, (left_pad + w, 0))
        canvas.paste(img, (left_pad, 0))
    return canvas


def optimize_image(src: Path, dest_without_ext: Path) -> Path:
    """Pad non-square mockups seamlessly to 1:1 and convert to lightweight WebP."""
    with Image.open(src) as img:
        img = ImageOps.exif_transpose(img)
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGBA" if "A" in img.getbands() else "RGB")
        img = pad_to_square_seamless(img)
        if max(img.size) > MAX_EDGE_PX:
            img.thumbnail((MAX_EDGE_PX, MAX_EDGE_PX), Image.Resampling.LANCZOS)
        out_path = dest_without_ext.with_suffix(".webp")
        out_path.parent.mkdir(parents=True, exist_ok=True)
        img.save(out_path, format="WEBP", quality=WEBP_QUALITY, method=6)
        return out_path


def list_images(folder: Path) -> list[Path]:
    files = [
        p
        for p in folder.iterdir()
        if p.is_file() and not p.name.startswith(".") and p.suffix.lower() in IMAGE_EXTS
    ]
    return sorted(files, key=natural_sort_key)


def label_for_slide(index: int, is_pack: bool) -> str:
    if is_pack:
        return ["Pack preview", "Close-up", "On a product"][index] if index < 3 else f"View {index + 1}"
    return ["Sticker", "On a product", "In a pack"][index] if index < 3 else f"View {index + 1}"


def unique_id(base: str, used: set[str]) -> str:
    candidate = base
    n = 2
    while candidate in used:
        candidate = f"{base}-{n}"
        n += 1
    used.add(candidate)
    return candidate


def extract_keychain_block(server_catalog_text: str) -> str:
    match = re.search(r"(export const KEYCHAIN_CATALOG = \{[\s\S]*?\};)", server_catalog_text)
    if not match:
        raise RuntimeError("Could not find KEYCHAIN_CATALOG in functions/_catalog.js")
    return match.group(1)


def build_catalogs(root_dir: Path, sticker_price: int, pack_price: int) -> None:
    category_dirs = sorted(
        [p for p in root_dir.iterdir() if p.is_dir() and not p.name.startswith(".")],
        key=natural_sort_key,
    )
    if not category_dirs:
        raise RuntimeError(f"No category folders found inside {root_dir}")

    # Rebuild assets/stickers cleanly so removed Drive items don't linger
    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    used_ids: set[str] = {"custom-pack"}
    sticker_categories: list[str] = []
    sticker_items: list[dict] = []
    featured_packs: list[dict] = []
    galleries: dict[str, list[dict]] = {}

    for cat_dir in category_dirs:
        cat_name = (cat_dir / ".display_name").read_text(encoding="utf-8").strip() if (cat_dir / ".display_name").exists() else cat_dir.name.strip()
        is_packs_folder = cat_name.lower() in {"packs", "pack", "sticker packs"}
        cat_slug = slugify(cat_name)

        design_dirs = sorted(
            [p for p in cat_dir.iterdir() if p.is_dir() and not p.name.startswith(".")],
            key=natural_sort_key,
        )
        if not design_dirs:
            print(f"Skipping empty category folder: {cat_name}")
            continue

        if not is_packs_folder:
            sticker_categories.append(cat_name)

        for design_dir in design_dirs:
            images = list_images(design_dir)
            if not images:
                print(f"Skipping design folder with no images: {cat_name}/{design_dir.name}")
                continue

            raw_name = (design_dir / ".display_name").read_text(encoding="utf-8").strip() if (design_dir / ".display_name").exists() else design_dir.name.strip()
            default_p = pack_price if is_packs_folder else sticker_price
            title, price = parse_name_and_price(raw_name, default_p)
            design_slug = slugify(title)

            if is_packs_folder:
                item_id = unique_id(f"pack-{design_slug}", used_ids)
            else:
                item_id = unique_id(f"stk-{cat_slug}-{design_slug}", used_ids)

            saved_slides: list[dict] = []
            for idx, img_path in enumerate(images):
                out_file = optimize_image(
                    img_path,
                    OUT_DIR / cat_slug / design_slug / f"{idx + 1:02d}-{slugify(img_path.stem)}",
                )
                rel_src = out_file.relative_to(REPO).as_posix()
                saved_slides.append({"src": rel_src, "label": label_for_slide(idx, is_packs_folder)})

            primary_image = saved_slides[0]["src"]
            galleries[item_id] = saved_slides

            if is_packs_folder:
                featured_packs.append(
                    {
                        "id": item_id,
                        "title": title,
                        "name": title if "pack" in title.lower() else f"{title} Pack",
                        "price": price,
                        "pack": "Packs",
                        "description": "Curated waterproof matte vinyl sticker pack by Hickey.",
                        "stickerIds": [],
                        "badge": "PACK",
                        "category": "sticker-pack",
                        "image": primary_image,
                        "specs": [
                            {"label": "Finish", "value": "Waterproof matte vinyl"},
                            {"label": "Collection", "value": "Hickey Packs"},
                        ],
                    }
                )
            else:
                sticker_items.append(
                    {
                        "id": item_id,
                        "title": title,
                        "name": f"{title} Sticker",
                        "price": price,
                        "pack": cat_name,
                        "description": "Die-cut waterproof matte vinyl sticker.",
                        "badge": "",
                        "category": "sticker",
                        "image": primary_image,
                        "specs": [
                            {"label": "Material", "value": "Waterproof matte vinyl"},
                            {"label": "Category", "value": cat_name},
                        ],
                    }
                )

    if not sticker_items and not featured_packs:
        raise RuntimeError("No sticker or pack images were found in the Google Drive folder.")

    # 1. Write stickers-catalog.js
    packs_list = ["All", *sticker_categories]
    custom_pack_image = (
        featured_packs[0]["image"]
        if featured_packs
        else (sticker_items[0]["image"] if sticker_items else "")
    )
    custom_pack = {
        "id": "custom-pack",
        "title": "Build Your Own",
        "name": "Build Your Own Custom Sticker Pack",
        "price": pack_price,
        "pack": "Your Mix",
        "description": "Pick exactly 5 different designs from the sticker drops and we'll bundle them into one custom pack.",
        "stickerIds": [],
        "badge": "CUSTOM",
        "category": "sticker-pack",
        "image": custom_pack_image,
        "specs": [
            {"label": "Contents", "value": "5 different die-cut stickers"},
            {"label": "Material", "value": "Waterproof matte vinyl"},
        ],
    }

    stickers_catalog_js = (
        "/* Auto-generated by tools/sync-drive-stickers.py from Google Drive. */\n"
        "(() => {\n"
        f"  const STICKERS = {json.dumps(sticker_items, ensure_ascii=False, indent=2)};\n\n"
        f"  const FEATURED_PACKS = {json.dumps(featured_packs, ensure_ascii=False, indent=2)};\n\n"
        f"  const CUSTOM_PACK = {json.dumps(custom_pack, ensure_ascii=False, indent=2)};\n\n"
        "  window.HickeyStickers = {\n"
        "    items: STICKERS,\n"
        f"    packs: {json.dumps(packs_list, ensure_ascii=False)},\n"
        "    featuredPacks: FEATURED_PACKS,\n"
        "    customPack: CUSTOM_PACK,\n"
        "    customPackSize: 5\n"
        "  };\n"
        "})();\n"
    )
    STICKERS_CATALOG_PATH.write_text(stickers_catalog_js, encoding="utf-8")

    # 2. Write product-gallery.js
    gallery_js = (
        "/* Auto-generated by tools/sync-drive-stickers.py from Google Drive. */\n"
        f"window.HICKEY_GALLERIES = {json.dumps(galleries, ensure_ascii=False, indent=2)};\n"
    )
    GALLERY_PATH.write_text(gallery_js, encoding="utf-8")

    # 3. Write functions/_catalog.js (preserving KEYCHAIN_CATALOG)
    keychain_block = extract_keychain_block(SERVER_CATALOG_PATH.read_text(encoding="utf-8"))
    sticker_entries = [[s["id"], s["title"], s["price"]] for s in sticker_items]
    pack_entries = [[p["id"], p["name"], p["price"], p["stickerIds"]] for p in featured_packs]

    server_catalog_js = (
        f"{keychain_block}\n\n"
        f"export const STICKER_ENTRIES = {json.dumps(sticker_entries, ensure_ascii=False, indent=2)};\n\n"
        "export const STICKER_CATALOG = Object.fromEntries(\n"
        "  STICKER_ENTRIES.map(([id, name, price]) => [id, { name: `${name} Sticker`, price, category: \"sticker\" }])\n"
        ");\n\n"
        f"export const FEATURED_PACK_ENTRIES = {json.dumps(pack_entries, ensure_ascii=False, indent=2)};\n\n"
        "export const FEATURED_PACK_DESIGNS = Object.fromEntries(\n"
        "  FEATURED_PACK_ENTRIES.map(([id, , , designs]) => [id, designs])\n"
        ");\n\n"
        "export const FEATURED_PACK_CATALOG = Object.fromEntries(\n"
        "  FEATURED_PACK_ENTRIES.map(([id, name, price]) => [id, { name, price, category: \"sticker-pack\" }])\n"
        ");\n\n"
        "export const CUSTOM_PACK_ID = \"custom-pack\";\n\n"
        "export const CUSTOM_PACK_CATALOG = {\n"
        f"  [CUSTOM_PACK_ID]: {{ name: \"Build Your Own Custom Sticker Pack\", price: {pack_price}, category: \"sticker-pack\" }}\n"
        "};\n\n"
        "export const CATALOG = {\n"
        "  ...KEYCHAIN_CATALOG,\n"
        "  ...STICKER_CATALOG,\n"
        "  ...FEATURED_PACK_CATALOG,\n"
        "  ...CUSTOM_PACK_CATALOG\n"
        "};\n"
    )
    SERVER_CATALOG_PATH.write_text(server_catalog_js, encoding="utf-8")

    # 4. Bump cache-busting query versions in index.html
    if INDEX_HTML_PATH.exists():
        version = str(int(time.time()))
        html = INDEX_HTML_PATH.read_text(encoding="utf-8")
        for asset in ("stickers-catalog.js", "product-gallery.js"):
            html = re.sub(
                rf'({re.escape(asset)})(?:\?v=\d+)?',
                rf"\1?v={version}",
                html,
            )
        INDEX_HTML_PATH.write_text(html, encoding="utf-8")

    print(
        f"Synced {len(sticker_items)} stickers across {len(sticker_categories)} categories "
        f"and {len(featured_packs)} packs ({sum(len(v) for v in galleries.values())} images)."
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Sync sticker catalog from Google Drive.")
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--url", help="Shared Google Drive parent folder URL or ID")
    group.add_argument("--local-dir", help="Test/sync from a local folder matching the Drive layout")
    parser.add_argument("--sticker-price", type=int, default=29, help="Default single sticker price in INR")
    parser.add_argument("--pack-price", type=int, default=129, help="Default pack price in INR")
    args = parser.parse_args()

    if args.local_dir:
        build_catalogs(Path(args.local_dir), args.sticker_price, args.pack_price)
        return

    with tempfile.TemporaryDirectory(prefix="hickey-drive-") as tmp:
        root = download_drive_folder(args.url, Path(tmp))
        build_catalogs(root, args.sticker_price, args.pack_price)


if __name__ == "__main__":
    main()
