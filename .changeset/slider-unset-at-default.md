---
'@aphexcms/cms-core': patch
---

A number slider with no value saved now sits at the field's `initialValue` instead of its minimum, and its box shows that default as a placeholder. Before, an unset field looked like it was set to the minimum, and nudging the slider from there saved a value near it.
