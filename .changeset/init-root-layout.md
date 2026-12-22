---
'create-aphex': patch
---

Adding Aphex to an app whose root `+layout.svelte` draws a header, a footer or global styles now says so, with how to move the pages into a route group. SvelteKit applies the root layout to every route, so the admin was drawn inside the site.
