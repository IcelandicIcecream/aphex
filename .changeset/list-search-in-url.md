---
'@aphexcms/cms-core': patch
---

A document list's search is kept in the URL as `?q=`, so a refresh keeps it and a link can open a list already searched: `/admin?docType=session&q=glitchy`. Typing updates it in place, without adding a Back step for each letter.
