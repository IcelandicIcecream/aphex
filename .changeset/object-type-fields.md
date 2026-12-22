---
'@aphexcms/cms-core': minor
---

A field can be typed with a registered object type, as an array item already could: `{ name: 'cta', type: 'button', title: 'Button' }` where `button` is `{ name: 'button', type: 'object', fields }`. It becomes an object field with the type's fields (the field's own title, group, validation and so on win), stored like any object, so no more copying `fields: button.fields` into every schema. Generated types name it (`cta?: Button`) and add each object type to `FieldTypeMap`, so `type: 'button'` type-checks and a typo is an error. An object type can't contain itself as a field; nest it through an array.

Reserved field names (`id`, `type`, `status`, `publishedAt`, …) are now refused only on a document's own fields, where they'd clash with its system properties. Inside an object, an object type or an array item, a field called `type` or `status` is fine.
