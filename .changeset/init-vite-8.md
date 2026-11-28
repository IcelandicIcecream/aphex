---
'create-aphex': patch
---

Adding Aphex to an app on Vite 7 or `@sveltejs/vite-plugin-svelte` 6 stops before changing anything, with the command that upgrades them. On those, the admin's component styles reached Tailwind as raw `.svelte` source and the dev server failed with "Maximum call stack size exceeded".
