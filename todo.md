# To do — 2026-11-24

Things the site builder (aphex-site) needs from the CMS, found while building it.

## Focal point on images

Done 2026-12-12. Decided: stored on the image itself (`cms_assets.focal_point`,
fractions), not on the image value, so it's per image as asked; opt-in with
`hotspot: true`; a `hotspot` on the value (Sanity's, per placement) wins when
present. `<Image>` applies it. Still to do in aphex-site: `Art.svelte` reading `asset.focalPoint`, and `hotspot: true` on its image fields.

Photos are cropped to fit their frames (`object-fit: cover`), so a portrait in a
wide frame can lose the person's head, and an owner has no way to say what
matters in the photo short of cropping the file.

- [x] **A focal point picker in the image field** (`packages/cms-core/src/lib/components/admin/fields/ImageField.svelte`):
      click the part of the photo that matters (a face, the plate) and a marker
      sits there. `ImageField` already declares `hotspot?: boolean` in
      `types/schemas.d.ts`, but nothing in the admin draws a picker for it.
- [x] **Store it on the image value**, as fractions of the image:
      `hotspot: { x: 0.5, y: 0.3 }` (0–1, from the top left). One point is
      enough; no crop rectangle.
- [x] **Per image, not per placement:** the same photo used in a hero and a
      card keeps its focus everywhere.
- [x] **On by default for every image field**, or opt-in with `hotspot: true`.
      Decide which; aphex-site would turn it on everywhere.
- [x] **Clear it** (back to the centre) from the image's menu.
- [x] **Keep it through the APIs:** the value round-trips through the local API,
      REST, GraphQL and MCP, and agents can set it (`hotspot` in the image's
      JSON schema; it's already mentioned in `server/api/openapi/json-schema.js`).

On the site side (aphex-site, `themes/base/parts/Art.svelte`) it's then one
line: `object-position: {x * 100}% {y * 100}%` on the img and video, and the
same for background photos (`.s-ground-photo`).

## Nested panel header overlaps (bug)

In a nested editing panel (Custom section › Column › Image), the current item's
name ("Image") is drawn on top of its type ("· Photo or illustration").
`packages/cms-core/src/lib/components/admin/ObjectModal.svelte`, the header.

Why: the trail (`<nav class="flex min-w-0 …">`) may shrink, but what's in it
can't. Each ancestor crumb keeps `min-w-[2.5rem]` and the current label
`min-w-[6rem]`, so in a narrow panel they add up to more than the nav's width.
Nothing clips the excess, and it paints over the next thing in the header, the
`· {typeTitle}` span, which is `shrink-0`.

- [x] **Drop the `· {typeTitle}` suffix when there's a trail** (`ancestors.length > 0`).
      The crumbs and the label's tooltip (`crumbTip`: "Photo or illustration:
      Image") already say what it is. Keep it on a top-level panel.
- [x] **Give way in order of importance:** ancestor crumbs first (already
      `shrink-[4]`), then the current label, down to a few letters. Never the
      save state or the close button. Lower the label's `min-w-[6rem]` to about
      `min-w-[3rem]`, and add `overflow-hidden` to the nav, so anything that
      still doesn't fit is cut off with "…" rather than drawn over its
      neighbour.
- [ ] **Check (in a browser, before 12.0):** a narrow panel (about 480px) three levels deep, with long and
      short labels, and a top-level panel, which should still show its type.

## Smaller things

- [x] **`hidden: true` should be allowed.** `BaseField.hidden` only accepts a
      function (`FieldCondition`), so a field that's always hidden (set by code,
      never by hand, like a page's `feature`) has to write `hidden: () => true`.
- [ ] **Copy and paste array items (12.x, not 12.0).** "Copy" on any array
      item and "Paste" in any array that takes that item type, across documents,
      with new `_key`s. Replaces the old "Copy to… a page" idea (2026-12-12): that
      one assumed a page builder, so it didn't belong in core; copy and paste works
      for any site with arrays.

## Later (post-V1)

- [ ] **Shared (saved) sections:** one section, edited once, shown on many
      pages. It needs its own preview, a "used on these pages" list, a warning
      before edits spread, and rules for when its draft goes live on published
      pages. A candidate for a paid plan.

## Noticed, already done

- Fields can require capabilities (c9bdd4f4). aphex-site worked around its
  absence today: a hero's "Dishes from a menu" is an array item type
  (`heroMenu`, gated with `requiredCapabilities`) rather than a choice field.
  That can stay, or move to a gated field now.

## Open a document list already searched (2026-12-11)

Found on IDA's dashboard: its "Sessions with problems" card can only link to
the plain Sessions list, so it scrolls to its own list instead, and the "search
'test' / 'glitchy' in Sessions" tips can't be links.

- [x] **`?q=` on a list URL** (`components/AdminApp.svelte`, the URL effect that
      reads `docType`): `/admin?docType=session&q=glitchy` opens the list with
      the search box open and filled, results already narrowed. Today the effect
      clears `docSearchQuery` whenever the type changes.
- [x] **Keep it in the URL as the user types** (replaceState, debounced like the
      search itself), so a searched list can be bookmarked and shared, and Back
      returns to it.
- [ ] **Then in IDA:** the dashboard's "Sessions with problems" card links to
      `?docType=session&q=glitchy`, and the test-call tip to `q=test`.
