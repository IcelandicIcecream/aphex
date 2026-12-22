---
'@aphexcms/cms-core': patch
---

Search reads through lists. A schema's `search` path that reaches a list now indexes every item: `tags` finds any tag, and `faq.question` the question of every FAQ item. Before, a list was skipped without a word, so a path like `health.issues` indexed nothing. A document's index is rebuilt when it is next saved.
