import { loadPreviewForm } from '$lib/server/site';
import type { PageServerLoad } from './$types';

/**
 * A form on its own, in the site's look: the admin's preview of a form
 * (`previewUrl` in src/lib/plugins.ts), live as it's edited. A 404 outside preview.
 */
export const load: PageServerLoad = async ({ locals, params }) => ({
	form: await loadPreviewForm(locals, params.id)
});
