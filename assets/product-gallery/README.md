# Product photo galleries

Each product can have its own folder of photos. The product preview turns those
photos into a swipeable carousel.

## Folder layout

Photos live in Google Drive in one shared parent folder. Inside it, create one
folder per product. The folder name must start with the storefront product ID:

```
Hickey Store Photos/            <- share: Anyone with the link -> Viewer
  stk-01 - 75% Survivor/
    1-sticker.jpg               <- flat sticker
    2-product.jpg               <- sticker applied to a product
    3-pack.jpg                  <- pack of stickers on a product
  stk-02 - Proxy Certified/
    1-sticker.jpg
    2-product.jpg
    3-pack.jpg
  kathor-clock/
    1-sticker.jpg
    2-product.jpg
    3-pack.jpg
```

- Product IDs are the ones in `functions/_catalog.js` and `script.js`
  (`stk-01`…`stk-60` for stickers, `kathor-clock`, `pda`, `submit-mode`, and so
  on for keychains).
- The leading number controls the slide order: `1` sticker, `2` on a product,
  `3` in a pack. Any extra numbered photos become additional slides.
- PNG, JPG, WEBP, AVIF and GIF are supported. Phone photos are fine; export at
  roughly 1600–2000 px on the long edge for crisp detail without huge files.

## Import the Drive folder

With the folder shared as **Anyone with the link → Viewer**, run:

```bash
python3 tools/import-drive-gallery.py --url "https://drive.google.com/drive/folders/FOLDER_ID"
```

The script downloads the folder, copies each product's photos into
`assets/product-gallery/<product-id>/`, and regenerates `product-gallery.js`.
Commit and push both the images and the manifest.

If you add photos directly to `assets/product-gallery/`, regenerate the manifest
without touching Drive:

```bash
python3 tools/import-drive-gallery.py --rebuild
```

Products without photos still get three generated sticker views (flat sticker,
on a laptop, in a pack). Your uploaded photos replace those generated views as
soon as a product has a gallery entry.
