---
'@aphexcms/cms-core': patch
---

`sidebar: { types: true }` also hides the types panel, so the document types aren't listed twice. It used to need `typesPanel: false` as well; `typesPanel: true` keeps both.
