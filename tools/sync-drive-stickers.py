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

Features:
  - Detects images by MIME type OR file extension (supports PNG, JPG, JPEG, WEBP,
    AVIF, GIF, BMP, TIFF, JFIF, HEIC/HEIF, and even extensionless renamed Drive files)
  - Never overwrites duplicate filenames inside the same Drive folder (uses Drive file ID)
  - Retries transient Drive throttling with backoff + direct usercontent fallback
  - Supports optional GOOGLE_DRIVE_API_KEY env var for >50 designs inside one category
  - Pads non-square mockups seamlessly to 1:1 without cropping and converts to WebP
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image, ImageOps

try:
    import pillow_heif  # type: ignore

    pillow_heif.register_heif_opener()
except Exception:
    pass

REPO = Path(__file__).resolve().parent.parent
OUT_DIR = REPO / "assets" / "stickers"
STICKERS_CATALOG_PATH = REPO / "stickers-catalog.js"
GALLERY_PATH = REPO / "product-gallery.js"
SERVER_CATALOG_PATH = REPO / "functions" / "_catalog.js"
INDEX_HTML_PATH = REPO / "index.html"

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".jfif", ".webp", ".avif", ".gif", ".bmp", ".tif", ".tiff", ".heic", ".heif"}
MIME_TO_EXT = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "image/avif": ".avif",
    "image/bmp": ".bmp",
    "image/tiff": ".tiff",
    "image/heic": ".heic",
    "image/heif": ".heif",
}
FOLDER_MIME = "application/vnd.google-apps.folder"
MAX_EDGE_PX = 1600
WEBP_QUALITY = 84
USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"

# Pre-made packs are priced by how many stickers they contain.
PRE_MADE_PACK_COUNTS = {
    "anime pack": (6, 69),
    "assorted brands pack": (9, 99),
    "baddie pack": (6, 69),
    "brands pack": (6, 69),
    "cartoon pack": (6, 69),
    "characters pack": (6, 69),
    "daredevil pack": (6, 69),
    "for fun's sake pack": (6, 69),
    "friends pack": (9, 99),
    "game of thrones pack": (6, 69),
    "girly pack": (6, 69),
    "girly pop pack": (6, 69),
    "large brands pack": (9, 99),
    "marvel meme pack": (6, 69),
    "meme pack": (6, 69),
    "shinchan pack": (7, 79),
    "spider pack": (6, 69),
    "superheroes pack": (6, 69),
    "we bare bears pack": (7, 79),
}


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug or "item"


def natural_sort_key(path: Path) -> list:
    parts = re.split(r"(\d+)", path.name.lower())
    return [int(p) if p.isdigit() else p for p in parts]


def natural_name_key(name: str) -> list:
    parts = re.split(r"(\d+)", name.lower())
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


def _list_drive_folder_api(folder_id: str, api_key: str) -> list[tuple[str, str, str]]:
    """List ALL children of a public Drive folder with full pagination via Drive API v3."""
    items: list[tuple[str, str, str]] = []
    page_token = ""
    while True:
        params = {
            "q": f"'{folder_id}' in parents and trashed = false",
            "fields": "nextPageToken,files(id,name,mimeType)",
            "pageSize": "1000",
            "key": api_key,
            "supportsAllDrives": "true",
            "includeItemsFromAllDrives": "true",
        }
        if page_token:
            params["pageToken"] = page_token
        url = "https://www.googleapis.com/drive/v3/files?" + urllib.parse.urlencode(params)
        req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
        data = json.loads(urllib.request.urlopen(req, timeout=30).read().decode("utf-8"))
        for f in data.get("files", []):
            fid, name, mime = f.get("id"), f.get("name"), f.get("mimeType")
            if isinstance(fid, str) and isinstance(name, str) and isinstance(mime, str):
                items.append((fid, name, mime))
        page_token = data.get("nextPageToken") or ""
        if not page_token:
            break
    return items


def _list_public_drive_folder(folder_id: str) -> list[tuple[str, str, str]]:
    """Return [(id, name, mime_type), ...] for a publicly shared Google Drive folder with retries."""
    api_key = os.environ.get("GOOGLE_DRIVE_API_KEY", "").strip()
    if api_key:
        for attempt in range(3):
            try:
                return _list_drive_folder_api(folder_id, api_key)
            except Exception as exc:
                if attempt == 2:
                    print(f"  [warn] Drive API failed for {folder_id} ({exc}); falling back to public HTML parser.")
                else:
                    time.sleep(1.0 * (attempt + 1))

    url = f"https://drive.google.com/drive/folders/{folder_id}"
    last_err: Exception | None = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            html = urllib.request.urlopen(req, timeout=30).read().decode("utf-8", errors="ignore")
            m = re.search(r"window\['_DRIVE_ivd'\]\s*=\s*'((?:\\.|[^'\\])*)';", html)
            if not m:
                if attempt < 2:
                    time.sleep(1.0 * (attempt + 1))
                    continue
                print(f"  [warn] _DRIVE_ivd not found for folder {folder_id}")
                return []
            raw = re.sub(r"\\x([0-9a-fA-F]{2})", lambda x: chr(int(x.group(1), 16)), m.group(1))
            raw = raw.replace("\\/", "/").replace("\\'", "'")
            data = json.loads(raw)
            entries = data[0] if isinstance(data, list) and data and isinstance(data[0], list) else []
            items: list[tuple[str, str, str]] = []
            for entry in entries:
                if isinstance(entry, list) and len(entry) >= 4:
                    fid, name, mime = entry[0], entry[2], entry[3]
                    if isinstance(fid, str) and isinstance(name, str) and isinstance(mime, str):
                        items.append((fid, name, mime))
            if len(items) >= 50:
                print(
                    f"  [notice] Folder {folder_id} returned {len(items)} items via public HTML (Drive caps HTML at 50/folder). "
                    "Add GOOGLE_DRIVE_API_KEY repo secret if this folder has >50 items."
                )
            return items
        except Exception as exc:
            last_err = exc
            time.sleep(1.2 * (attempt + 1))
    print(f"  [warn] Could not list folder {folder_id}: {last_err}")
    return []


def _safe_dirname(name: str) -> str:
    return re.sub(r'[\\/:*?"<>|]+', " - ", name).strip() or "item"


def _is_valid_image_file(path: Path) -> bool:
    if not path.exists() or path.stat().st_size < 64:
        return False
    try:
        with Image.open(path) as im:
            im.verify()
        return True
    except Exception:
        return False


def _download_single_file(file_id: str, out_path: Path) -> bool:
    """Download a public Drive file with retries and direct usercontent fallback."""
    import gdown

    direct_urls = [
        f"https://drive.usercontent.google.com/download?id={file_id}&export=download&confirm=t",
        f"https://drive.google.com/uc?export=download&id={file_id}",
    ]

    for attempt in range(3):
        # 1. Try direct HTTP download first (fast, avoids gdown rate-limit quirks)
        for dl_url in direct_urls:
            try:
                req = urllib.request.Request(dl_url, headers={"User-Agent": USER_AGENT})
                with urllib.request.urlopen(req, timeout=30) as resp:
                    ctype = (resp.headers.get("Content-Type") or "").lower()
                    if "text/html" not in ctype:
                        out_path.write_bytes(resp.read())
                        if _is_valid_image_file(out_path):
                            return True
            except Exception:
                pass

        # 2. Fallback to gdown
        try:
            if out_path.exists():
                out_path.unlink()
            gdown.download(id=file_id, output=str(out_path), quiet=True)
            if _is_valid_image_file(out_path):
                return True
        except Exception:
            pass

        if attempt < 2:
            time.sleep(1.2 * (attempt + 1))

    if out_path.exists():
        out_path.unlink()
    return False


def _is_image_entry(file_name: str, mime: str) -> bool:
    ext = Path(file_name).suffix.lower()
    if ext in IMAGE_EXTS:
        return True
    if mime.lower().startswith("image/"):
        return True
    return False


def _ensure_image_ext(file_name: str, mime: str) -> str:
    safe = _safe_dirname(file_name)
    ext = Path(safe).suffix.lower()
    if ext in IMAGE_EXTS:
        return safe
    inferred = MIME_TO_EXT.get(mime.lower(), ".png")
    return safe + inferred


def download_drive_folder(url_or_id: str, dest: Path) -> Path:
    root_id = extract_folder_id(url_or_id)
    print(f"Scanning Google Drive root folder: {root_id}")
    cat_entries = [e for e in _list_public_drive_folder(root_id) if e[2] == FOLDER_MIME]

    if not cat_entries:
        raise RuntimeError(f"No category folders found inside Google Drive folder {root_id}")

    failed_downloads: list[str] = []

    for cat_id, cat_name, _ in sorted(cat_entries, key=lambda x: natural_name_key(x[1])):
        cat_dir = dest / _safe_dirname(cat_name)
        cat_dir.mkdir(parents=True, exist_ok=True)
        (cat_dir / ".display_name").write_text(cat_name.strip(), encoding="utf-8")

        children = _list_public_drive_folder(cat_id)
        design_entries = [e for e in children if e[2] == FOLDER_MIME]
        loose_images = [e for e in children if e[2] != FOLDER_MIME and _is_image_entry(e[1], e[2])]
        print(f"  Category '{cat_name}': {len(design_entries)} design folder(s)" + (f", {len(loose_images)} loose image(s)" if loose_images else ""))

        # Handle normal design subfolders
        for design_id, design_name, _ in sorted(design_entries, key=lambda x: natural_name_key(x[1])):
            design_dir = cat_dir / _safe_dirname(design_name)
            design_dir.mkdir(parents=True, exist_ok=True)
            (design_dir / ".display_name").write_text(design_name.strip(), encoding="utf-8")

            raw_files = [e for e in _list_public_drive_folder(design_id) if e[2] != FOLDER_MIME]
            img_files = [e for e in raw_files if _is_image_entry(e[1], e[2])]
            skipped_non_img = [e[1] for e in raw_files if not _is_image_entry(e[1], e[2])]
            if skipped_non_img:
                print(f"    [skip non-image] {cat_name}/{design_name}: {skipped_non_img}")

            for idx, (file_id, file_name, mime) in enumerate(sorted(img_files, key=lambda x: natural_name_key(x[1])), start=1):
                safe_file = _ensure_image_ext(file_name, mime)
                # Prefix with index + short Drive ID so duplicate filenames in Drive NEVER overwrite each other
                out_path = design_dir / f"{idx:02d}-{file_id[:6]}-{safe_file}"
                if not _download_single_file(file_id, out_path):
                    msg = f"{cat_name}/{design_name}/{file_name} (id={file_id})"
                    failed_downloads.append(msg)
                    print(f"    [FAILED] {msg}")

        # Also handle any loose image dropped directly into a category folder as its own design
        for file_id, file_name, mime in sorted(loose_images, key=lambda x: natural_name_key(x[1])):
            design_title = Path(file_name).stem.strip() or file_name
            design_dir = cat_dir / _safe_dirname(design_title)
            design_dir.mkdir(parents=True, exist_ok=True)
            if not (design_dir / ".display_name").exists():
                (design_dir / ".display_name").write_text(design_title, encoding="utf-8")
            safe_file = _ensure_image_ext(file_name, mime)
            out_path = design_dir / f"01-{file_id[:6]}-{safe_file}"
            if not _download_single_file(file_id, out_path):
                msg = f"{cat_name}/{file_name} (id={file_id})"
                failed_downloads.append(msg)
                print(f"    [FAILED] {msg}")

    if failed_downloads:
        print(f"\n[SUMMARY] {len(failed_downloads)} image(s) failed to download after 3 retries:")
        for item in failed_downloads:
            print("  -", item)

    return dest


def pad_to_square_seamless(img: Image.Image) -> Image.Image:
    """Pad non-square images to 1:1 by extending edge strips seamlessly without cropping."""
    w, h = img.size
    side = max(w, h)
    if side == 0 or abs(w - h) / side <= 0.02:
        return img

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

    if OUT_DIR.exists():
        shutil.rmtree(OUT_DIR)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    used_ids: set[str] = set()
    sticker_categories: list[str] = []
    sticker_items: list[dict] = []
    featured_packs: list[dict] = []
    galleries: dict[str, list[dict]] = {}

    for cat_dir in category_dirs:
        cat_name = (cat_dir / ".display_name").read_text(encoding="utf-8").strip() if (cat_dir / ".display_name").exists() else cat_dir.name.strip()
        normalized_cat = cat_name.lower()
        is_packs_folder = normalized_cat in {"packs", "pack", "sticker packs"}
        is_pre_made_folder = normalized_cat in {"pre-made packs", "premade packs", "pre made packs"}
        if is_pre_made_folder:
            continue
        if normalized_cat == "music" and design_dirs:
            design_dirs = [d for d in design_dirs if d.name.strip().lower() != "ac-dc"]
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
            default_p = pack_price if (is_packs_folder or is_pre_made_folder) else sticker_price
            title, price = parse_name_and_price(raw_name, default_p)
            design_slug = slugify(title)

            if is_packs_folder:
                item_id = unique_id(f"pack-{design_slug}", used_ids)
            else:
                item_id = unique_id(f"stk-{cat_slug}-{design_slug}", used_ids)

            saved_slides: list[dict] = []
            for idx, img_path in enumerate(images):
                try:
                    out_file = optimize_image(
                        img_path,
                        OUT_DIR / cat_slug / design_slug / f"{idx + 1:02d}-{slugify(img_path.stem)}",
                    )
                    rel_src = out_file.relative_to(REPO).as_posix()
                    saved_slides.append({"src": rel_src, "label": label_for_slide(len(saved_slides), is_packs_folder or is_pre_made_folder)})
                except Exception as exc:
                    print(f"    [warn] Could not optimize {cat_name}/{raw_name}/{img_path.name}: {exc}")

            if not saved_slides:
                continue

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
            elif is_pre_made_folder:
                pack_title = title if title.lower().endswith("pack") else f"{title} Pack"
                pack_count, count_price = PRE_MADE_PACK_COUNTS.get(pack_title.lower(), (5, price))
                count_word = {6: "Six", 9: "Nine"}.get(pack_count, str(pack_count))
                sticker_items.append(
                    {
                        "id": item_id,
                        "title": pack_title,
                        "name": pack_title,
                        "price": count_price,
                        "pack": cat_name,
                        "description": f"{count_word} hand-picked waterproof vinyl stickers, bundled by Hickey.",
                        "stickerIds": [],
                        "designCount": pack_count,
                        "badge": "PACK",
                        "category": "sticker-pack",
                        "image": primary_image,
                        "specs": [
                            {"label": "Contents", "value": f"{pack_count} die-cut stickers"},
                            {"label": "Material", "value": "Waterproof matte vinyl"},
                            {"label": "Category", "value": cat_name},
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

    packs_list = ["All", *sticker_categories]

    stickers_catalog_js = (
        "/* Auto-generated by tools/sync-drive-stickers.py from Google Drive. */\n"
        "(() => {\n"
        f"  const STICKERS = {json.dumps(sticker_items, ensure_ascii=False, indent=2)};\n\n"
        f"  const FEATURED_PACKS = {json.dumps(featured_packs, ensure_ascii=False, indent=2)};\n\n"
        "  window.HickeyStickers = {\n"
        "    items: STICKERS,\n"
        f"    packs: {json.dumps(packs_list, ensure_ascii=False)},\n"
        "    featuredPacks: FEATURED_PACKS\n"
        "  };\n"
        "})();\n"
    )
    STICKERS_CATALOG_PATH.write_text(stickers_catalog_js, encoding="utf-8")

    gallery_js = (
        "/* Auto-generated by tools/sync-drive-stickers.py from Google Drive. */\n"
        f"window.HICKEY_GALLERIES = {json.dumps(galleries, ensure_ascii=False, indent=2)};\n"
    )
    GALLERY_PATH.write_text(gallery_js, encoding="utf-8")

    keychain_block = extract_keychain_block(SERVER_CATALOG_PATH.read_text(encoding="utf-8"))
    single_sticker_items = [s for s in sticker_items if s.get("category") != "sticker-pack"]
    pre_made_pack_items = [s for s in sticker_items if s.get("category") == "sticker-pack"]
    sticker_entries = [[s["id"], s["title"], s["price"]] for s in single_sticker_items]
    pre_made_pack_entries = [[s["id"], s["name"], s["price"]] for s in pre_made_pack_items]
    pack_entries = [[p["id"], p["name"], p["price"], p["stickerIds"]] for p in featured_packs]

    server_catalog_js = (
        f"{keychain_block}\n\n"
        f"export const PRE_MADE_PACK_ENTRIES = {json.dumps(pre_made_pack_entries, ensure_ascii=False, indent=2)};\n\n"
        "export const PRE_MADE_PACK_CATALOG = Object.fromEntries(\n"
        "  PRE_MADE_PACK_ENTRIES.map(([id, name, price]) => [id, { name, price, category: \"sticker-pack\" }])\n"
        ");\n\n"
        "export const STICKER_PRICE_TIERS = [\n"
        "  { min: 1, max: 4, price: 15 },\n"
        "  { min: 5, max: 9, price: 12 },\n"
        "  { min: 10, max: Infinity, price: 10 }\n"
        "];\n\n"
        "export function stickerUnitPrice(count) {\n"
        "  const qty = Number(count);\n"
        "  if (!Number.isFinite(qty) || qty <= 0) return 0;\n"
        "  const tier = STICKER_PRICE_TIERS.find((entry) => qty >= entry.min && qty <= entry.max);\n"
        "  return tier ? tier.price : STICKER_PRICE_TIERS[STICKER_PRICE_TIERS.length - 1].price;\n"
        "}\n\n"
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
        "export const CUSTOM_STICKER_CATALOG = {\n"
        "  \"custom-sticker-2x2\": { name: \"Custom Sticker 2 × 2 in\", price: 19, category: \"custom-sticker\" },\n"
        "  \"custom-sticker-3x3\": { name: \"Custom Sticker 3 × 3 in\", price: 29, category: \"custom-sticker\" },\n"
        "  \"custom-sticker-4x4\": { name: \"Custom Sticker 4 × 4 in\", price: 39, category: \"custom-sticker\" },\n"
        "  \"custom-sticker-5x5\": { name: \"Custom Sticker 5 × 5 in\", price: 59, category: \"custom-sticker\" }\n"
        "};\n\n"
        "export const CATALOG = {\n"
        "  ...KEYCHAIN_CATALOG,\n"
        "  ...STICKER_CATALOG,\n"
        "  ...PRE_MADE_PACK_CATALOG,\n"
        "  ...FEATURED_PACK_CATALOG,\n"
        "  ...CUSTOM_STICKER_CATALOG\n"
        "};\n"
    )
    SERVER_CATALOG_PATH.write_text(server_catalog_js, encoding="utf-8")

    if INDEX_HTML_PATH.exists():
        version = str(int(time.time()))
        html = INDEX_HTML_PATH.read_text(encoding="utf-8")
        for asset in ("stickers-catalog.js", "product-gallery.js"):
            html = re.sub(rf'({re.escape(asset)})(?:\?v=\d+)?', rf"\1?v={version}", html)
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
