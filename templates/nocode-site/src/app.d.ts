import type { CMSInstances, Auth } from '@aphexcms/cms-core/server';
import '@aphexcms/cms-core/app-augment';
// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			aphexCMS: CMSInstances;
			aphexAuth?: Auth;
			/** The site's language, for `<html lang dir>` (set by the site's layout load). */
			siteLanguage?: { lang: string; dir: 'ltr' | 'rtl' };
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
