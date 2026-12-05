---
'@aphexcms/cms-core': minor
---

`allowOrganizationCreation: false` in the config, for an app that is one site: the first
sign-up still gets its organization, but no one can create another, super admins included.
The admin hides "Create organization" (the organization switcher, God Mode and the
invitations page), God Mode hides its "Prevent anyone else…" switch, and
`POST /api/organizations` answers 403. Default `true`: nothing changes for anyone else.
