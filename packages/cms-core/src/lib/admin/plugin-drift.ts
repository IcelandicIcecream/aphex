import type { CMSPlugin } from '../plugins/types';

let warned = false;

/**
 * Warn once when the server's plugins (`aphex.config.ts`) and the admin's
 * (`aphex.client.ts`) differ. The engine would then run routes, schemas or hooks the
 * admin has no fields or tools for, or the admin would show tools the engine doesn't
 * serve. Listing them once, in `aphex.client.ts` with `client: aphexClient` in the
 * config, makes the two the same list.
 */
export function warnOnPluginDrift(serverPlugins: string[], clientPlugins: CMSPlugin[]): void {
	if (warned) return;
	const client = clientPlugins.map((plugin) => plugin.name);
	const onlyServer = serverPlugins.filter((name) => !client.includes(name));
	const onlyClient = client.filter((name) => !serverPlugins.includes(name));
	if (onlyServer.length === 0 && onlyClient.length === 0) return;
	warned = true;
	const lines = [
		onlyServer.length && `only in aphex.config.ts: ${onlyServer.join(', ')}`,
		onlyClient.length && `only in aphex.client.ts: ${onlyClient.join(', ')}`
	].filter(Boolean);
	console.warn(
		`[aphex] The server and the admin run different plugins (${lines.join('; ')}). ` +
			'List them once, in aphex.client.ts, and give createCMSConfig in aphex.config.ts ' +
			'`client: aphexClient` with no `plugins` or `schemaTypes` of its own.'
	);
}
