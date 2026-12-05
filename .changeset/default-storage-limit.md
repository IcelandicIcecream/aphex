---
'@aphexcms/cms-core': patch
---

`upload.maxFileSize` reaches the local storage Aphex makes when the config names no `storage`. It only reached a configured adapter, so an app on the default store refused anything over 10 MB with a 500, whatever it set.
