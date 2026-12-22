---
'@aphexcms/cms-core': patch
---

A required field that can be hidden is optional in the generated types. Validation skips a hidden field, so a document saved while it was hidden doesn't have it, and the type no longer claims it does.
