---
'create-aphex': minor
---

Adding Aphex to an app on Vite 7, `vite-plugin-svelte` 6 or Tailwind 3 now offers to run the upgrades (in the app's package manager) and carries on, instead of stopping. It never upgrades unasked: with `--yes`, in a dry run, or without a terminal it prints the commands and stops as before.
