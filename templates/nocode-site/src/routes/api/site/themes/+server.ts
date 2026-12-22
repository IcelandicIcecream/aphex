// The Themes page in the admin (src/lib/app/Themes.svelte): GET the gallery and
// which theme and style the site is on; POST { theme, style? } to switch. A switch
// is saved to the settings draft like any edit, so it's seen in the draft preview
// first and goes live with Go live.
import { error, json } from '@sveltejs/kit';
import { authToContext } from '@aphexcms/cms-core/server';
import {
	presetFieldName,
	presetIdOf,
	styleLook,
	themeInfo,
	THEMES,
	type LookSettings
} from '$lib/themes/catalog';
import type { RequestHandler } from './$types';

function sessionOf(locals: App.Locals) {
	const auth = locals.aphexAuth;
	if (!auth || auth.type !== 'session') error(401, 'Sign in to change your theme.');
	return auth;
}

async function state(locals: App.Locals) {
	const auth = sessionOf(locals);
	const context = { ...authToContext(auth), perspective: 'draft' as const };
	const settings = (await locals.aphexCMS.localAPI.collections.siteSettings.get(
		context
	)) as unknown as LookSettings & {
		id: string;
		name?: unknown;
	};
	const current = themeInfo(settings.theme);
	return {
		organizationId: auth.organizationId,
		settingsId: settings.id,
		siteName: typeof settings.name === 'string' && settings.name ? settings.name : 'Your site',
		current: { theme: current.id, style: presetIdOf(settings) },
		/** Set by hand in Fine-tune: kept on top of any theme they switch to. */
		customised: Boolean(
			settings.look && Object.values(settings.look).some((value) => value != null && value !== '')
		),
		themes: THEMES.map((theme) => ({
			id: theme.id,
			name: theme.name,
			for: theme.for,
			description: theme.description,
			styles: theme.presets.map((preset) => {
				const look = styleLook(theme, preset.id);
				return {
					id: preset.id,
					name: preset.name,
					look,
					swatch: { background: look.background, text: look.text, accent: look.accent }
				};
			})
		}))
	};
}

export type ThemesState = Awaited<ReturnType<typeof state>>;

export const GET: RequestHandler = async ({ locals }) => json(await state(locals));

export const POST: RequestHandler = async ({ locals, request }) => {
	const auth = sessionOf(locals);
	const body = (await request.json().catch(() => null)) as {
		theme?: unknown;
		style?: unknown;
	} | null;
	const theme = THEMES.find((entry) => entry.id === body?.theme);
	if (!theme) error(400, 'That theme doesn’t exist.');
	const style = theme.presets.find((preset) => preset.id === body?.style)?.id;

	const context = authToContext(auth);
	const settings = locals.aphexCMS.localAPI.collections.siteSettings;
	const current = (await settings.get({ ...context, perspective: 'draft' })) as { id: string };
	// The style is kept per theme, so switching back finds the one picked before.
	const update: Record<string, unknown> = { theme: theme.id };
	if (style) update[presetFieldName(theme.id)] = style;
	await settings.update(context, current.id, update as never);
	return json(await state(locals));
};
