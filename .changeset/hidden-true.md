---
'@aphexcms/cms-core': patch
---

`hidden: true` hides a field always, for one your code sets and no editor should change. Before, it had to be written `hidden: () => true`. Type generation makes such a field optional, as it does for one hidden by a condition.
