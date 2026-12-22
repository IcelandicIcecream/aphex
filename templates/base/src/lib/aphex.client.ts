import type { AphexClientConfig } from '@aphexcms/cms-core/client';
import { adminAuthClient } from '@aphexcms/auth/client';
import { schemaTypes } from '$lib/schemaTypes';
import type { CMSPlugin } from '@aphexcms/cms-core';

/**
 * The app's plugins, listed once. The admin reads them here, and `aphex.config.ts`
 * reads them from this file too (`client: aphexClient`), so the engine and the
 * admin always run the same ones.
 *
 * This file also loads in the browser. Plugin options are for settings that may be
 * public: a key or password goes in the plugin's `secret` settings, which only its
 * server code reads. Keep server-only imports (database, secrets) out of here.
 *
 * The base template starts with no plugins. To add one:
 *
 * ```ts
 * import { colorPickerPlugin } from '@aphexcms/plugin-color-picker';
 * const plugins = [colorPickerPlugin()];
 * ```
 */
const plugins: CMSPlugin[] = [];

export const aphexClient: AphexClientConfig = {
	schemas: schemaTypes,
	plugins,
	adminAuthClient
};
