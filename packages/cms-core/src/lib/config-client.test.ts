import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCMSConfig } from './config';
import { cmsLogger } from './utils/logger';
import { warnOnPluginDrift } from './admin/plugin-drift';
import type { CMSPlugin } from './plugins/types';
import type { SchemaType } from './types/schemas';
import type { DatabaseAdapter } from './db/index';

const post: SchemaType = { type: 'document', name: 'post', title: 'Post', fields: [] };
const page: SchemaType = { type: 'document', name: 'page', title: 'Page', fields: [] };
const tag: SchemaType = { type: 'document', name: 'tag', title: 'Tag', fields: [] };
const seo: CMSPlugin = {
	name: '@aphexcms/plugin-seo',
	parts: [{ implements: 'aphex/schema', schemas: [tag] }]
};
const forms: CMSPlugin = { name: '@aphexcms/plugin-forms' };
const database = {} as DatabaseAdapter;

afterEach(() => vi.restoreAllMocks());

describe('createCMSConfig with `client`', () => {
	it("takes the schemas and plugins from the client file's lists", () => {
		const config = createCMSConfig({ database, client: { schemas: [post], plugins: [seo] } });
		expect(config.schemaTypes!.map((schema) => schema.name)).toEqual(['post', 'tag']);
		expect(config.plugins).toEqual([seo]);
	});

	it('uses its own lists when it has them, and says when they differ', () => {
		const warn = vi.spyOn(cmsLogger, 'warn').mockImplementation(() => {});
		const config = createCMSConfig({
			database,
			schemaTypes: [post, page],
			plugins: [forms],
			client: { schemas: [post], plugins: [seo] }
		});
		expect(config.plugins).toEqual([forms]);
		expect(warn).toHaveBeenCalledOnce();
		const message = String(warn.mock.calls[0]![0]);
		expect(message).toContain('schemas only in aphex.config.ts: page');
		expect(message).toContain('plugins only in aphex.config.ts: @aphexcms/plugin-forms');
		expect(message).toContain('plugins only in aphex.client.ts: @aphexcms/plugin-seo');
	});

	it('says nothing when both list the same', () => {
		const warn = vi.spyOn(cmsLogger, 'warn').mockImplementation(() => {});
		createCMSConfig({
			database,
			schemaTypes: [post],
			plugins: [seo],
			client: { schemas: [post], plugins: [seo] }
		});
		expect(warn).not.toHaveBeenCalled();
	});

	it('refuses a config with neither', () => {
		expect(() => createCMSConfig({ database })).toThrow(/client: aphexClient/);
	});

	it('still takes the lists the old way, without `client`', () => {
		const config = createCMSConfig({ database, schemaTypes: [post], plugins: [forms] });
		expect(config.schemaTypes!.map((schema) => schema.name)).toEqual(['post']);
		expect(config.plugins).toEqual([forms]);
	});
});

describe('warnOnPluginDrift', () => {
	it('names the plugins only one side runs, once', () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		warnOnPluginDrift(['@aphexcms/plugin-forms'], [seo]);
		warnOnPluginDrift(['@aphexcms/plugin-forms'], [seo]);
		expect(warn).toHaveBeenCalledOnce();
		expect(String(warn.mock.calls[0]![0])).toMatch(
			/only in aphex\.config\.ts: @aphexcms\/plugin-forms; only in aphex\.client\.ts: @aphexcms\/plugin-seo/
		);
	});
});
