---
'@aphexcms/cms-core': patch
---

The admin's Media tab loads its assets the first time it's opened, not every time the
admin is built. Coming back from Settings or Activity no longer fetches 30 assets and
their reference counts for a tab nobody opened.
