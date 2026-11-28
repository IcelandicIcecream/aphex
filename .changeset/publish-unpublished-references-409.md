---
'@aphexcms/cms-core': minor
---

Publishing a document whose references aren't published answers 409 with `code: 'unpublished_references'` and the documents in `unpublished`, instead of a 500. The Local API throws `UnpublishedReferencesError`, exported alongside `ReferencedDocumentError`. The admin names those documents instead of saying the document was changed elsewhere.
