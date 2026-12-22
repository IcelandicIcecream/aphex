---
'@aphexcms/cms-core': minor
---

A read with `depth: 1` or more gives every image and file in the result its `url`, `srcset`, `width`, `height` and `alt`, as Payload's upload fields do: in the document, its Portable Text and arrays, and every document `depth` follows. A load function no longer needs its own `assetService.injectAssetUrls` call, which still works for values that didn't come from such a read. The lookup is one batch per read, runs after the cache on a copy (the cached documents keep the stored refs), and with `includeChildOrganizations` finds a child organization's assets too. Depth 0 is unchanged.
