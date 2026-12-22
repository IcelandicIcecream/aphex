---
'@aphexcms/cms-core': patch
---

An empty value (`""` or `null`) left over from a field since removed no longer stops a save or a publish. Leftovers holding a value already passed; empty ones were refused with "This holds old data from a field that no longer exists", which an editor had no way to fix.
