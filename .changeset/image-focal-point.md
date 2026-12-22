---
'@aphexcms/cms-core': minor
'@aphexcms/postgresql-adapter': minor
'@aphexcms/sqlite-adapter': minor
---

Focal points. On an image field with `hotspot: true`, **Edit focal point** opens an editor laid out like Payload's: the photo with a point to drag, the point as X and Y percentages, a reset, and wide, square and tall crops of the result. Nothing is saved until **Apply changes**. `<Image crop="wide">` then keeps the point in view. The point is saved on the image itself, like its default alt text, so it applies on every page that uses the photo, and the media library can edit it from an image's details.

It reaches the site as `asset.focalPoint` (`{ x, y }`, fractions from the top left) on every image read with `depth: 1` or more, and in the live preview as it's set. A `hotspot` on the image value, which Sanity stores per placement, wins over it, so an image brought across from Sanity keeps its focus. The assets API takes `focalPoint` on `PATCH /api/assets/{id}`, and MCP's `upload_asset` takes one too.

Crops are named sizes for `<Image crop="…">`, as `{ width, height }`: `square` (1000×1000), `landscape` (1200×900), `wide` (1600×900), `portrait` (800×1000), `banner` (2100×900) and `og` (1200×630) are built in, and `images.crops` in `aphex.config.ts` adds your own (`crops: { card: { width: 800, height: 500 } }`) or redefines one. For now `<Image>` crops to the shape with CSS. Each image carries them as `asset.crops`. `images.widths` is now optional, so you can set `crops` alone.

A focal point is a new column on `cms_assets` (`focal_point`). Postgres apps: run `pnpm db:generate` and apply the migration. SQLite adds it on boot.
