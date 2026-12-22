---
'@aphexcms/cms-core': patch
---

`patch_document` (and the Local API's patch) give keys to the lists inside what they write, not only to the items inserted: a rich-text block's spans, a column's parts. Inserting a paragraph without keys on its spans no longer fails with `child[0] is missing a non-empty "_key"`.
