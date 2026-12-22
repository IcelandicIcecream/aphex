// The files `init` writes. Each matches the code in the "Add to an Existing App" guide,
// so a person following the guide by hand and one running init end up with the same app.

import { posix } from 'node:path';
import type { AppInfo } from './detect.js';
import { releaseTag } from '../options.js';

export type Database = 'sqlite' | 'postgres';
export type Storage = 'local' | 's3';
export type Email = 'none' | 'resend';

/** Which SvelteKit the app is on, and how its files import from `src/lib`. */
export interface Kit {
	major: 2 | 3;
	lib: '$lib' | '#lib' | 'relative';
}

export function kitOf(app: AppInfo): Kit {
	return { major: app.kitMajor === 3 ? 3 : 2, lib: app.lib };
}

/**
 * How the file at `from` imports `src/lib/<target>` (a module path without its
 * extension, such as `schemaTypes/index`). Kit 3's `#lib` is a Node subpath import,
 * which needs the extension.
 */
export function libImport(kit: Kit, target: string, from: string): string {
	if (kit.lib === '$lib') return `$lib/${target.replace(/\/index$/, '')}`;
	if (kit.lib === '#lib') return `#lib/${target}.js`;
	const relative = posix.relative(posix.dirname(from), `src/lib/${target}`);
	return `${relative.startsWith('.') ? '' : './'}${relative}.js`;
}

export interface InitChoices {
	database: Database;
	storage: Storage;
	email: Email;
}

/** A single-quoted TypeScript string literal. */
function quote(value: string): string {
	return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
}

/** `my-shop` becomes `My Shop`, for the admin's title. */
export function titleFromName(name: string): string {
	const base = name.replace(/^@[^/]+\//, '');
	const words = base.split(/[-_\s.]+/).filter(Boolean);
	if (words.length === 0) return 'My App';
	return words.map((word) => word[0].toUpperCase() + word.slice(1)).join(' ');
}

export function aphexConfig(choices: InitChoices, title: string, kit: Kit): string {
	// Kit 3 reads variables declared in src/env.ts (see `envModule`) by name.
	const v = (name: string) => (kit.major === 3 ? name : `env.${name}`);
	const imports = [
		kit.major === 3
			? `import { ${envKeys(choices).join(', ')} } from '$app/env/private';`
			: "import { env } from '$env/dynamic/private';",
		kit.major === 3 ? "import { dev } from '$app/env';" : "import { dev } from '$app/environment';",
		"import { createCMSConfig } from '@aphexcms/cms-core/server';",
		"import { aphexAuth } from '@aphexcms/auth';",
		choices.database === 'sqlite'
			? "import { sqliteAdapter } from '@aphexcms/sqlite-adapter';"
			: "import { postgresAdapter } from '@aphexcms/postgresql-adapter';",
		...(choices.storage === 's3' ? ["import { s3Storage } from '@aphexcms/storage-s3';"] : []),
		...(choices.email === 'resend'
			? ["import { resendAdapter } from '@aphexcms/resend-adapter';"]
			: []),
		"import { aphexClient } from './src/lib/aphex.client';"
	];

	const fields = [
		'// Schemas and plugins are listed once, in src/lib/aphex.client.ts.',
		'client: aphexClient,',
		choices.database === 'sqlite'
			? `database: sqliteAdapter({ url: ${v('DATABASE_URL')} }),`
			: `database: postgresAdapter({ connectionString: ${v('DATABASE_URL')} }),`,
		...(choices.storage === 's3'
			? [
					'storage: s3Storage({',
					`\tbucket: ${v('S3_BUCKET')},`,
					`\tendpoint: ${v('S3_ENDPOINT')},`,
					`\taccessKeyId: ${v('S3_ACCESS_KEY_ID')},`,
					`\tsecretAccessKey: ${v('S3_SECRET_ACCESS_KEY')},`,
					`\tpublicUrl: ${v('S3_PUBLIC_URL')}`,
					'}),'
				]
			: []),
		...(choices.email === 'resend'
			? [`email: resendAdapter({ apiKey: ${v('RESEND_API_KEY')}, from: ${v('EMAIL_FROM')} }),`]
			: []),
		`auth: aphexAuth({ secret: ${v('AUTH_SECRET')}, baseURL: ${v('AUTH_URL')} }),`,
		'jobs: { embedded: dev },',
		`customization: { branding: { title: ${quote(title)} } }`
	];

	return `${imports.join('\n')}

export default createCMSConfig({
${fields.map((line) => `\t${line}`).join('\n')}
});
`;
}

export const schemaTypesIndex = `import type { SchemaType } from '@aphexcms/cms-core';

const post: SchemaType = {
	name: 'post',
	type: 'document',
	title: 'Post',
	fields: [
		{ name: 'title', type: 'string', title: 'Title', validation: (Rule) => Rule.required() },
		{ name: 'slug', type: 'slug', title: 'Slug', source: 'title' }
	]
};

export const schemaTypes = [post];
`;

/**
 * The admin is three files nobody edits. The layout draws the studio, sidebar
 * included, around every page under `/admin`: core's views (the catch-all) and any
 * page the app adds there, such as `src/routes/admin/reports/+page.svelte`.
 */
export const adminLayoutServerPath = 'src/routes/admin/+layout.server.ts';

export const adminLayoutServer = `import { createAdminLoad } from '@aphexcms/cms-core/server';

export const load = createAdminLoad();
`;

export const adminLayoutPath = 'src/routes/admin/+layout.svelte';

export const adminLayoutSvelte = (kit: Kit) => `<script lang="ts">
	import '@aphexcms/cms-core/admin.css';
	import { AphexStudio } from '@aphexcms/cms-core/client';
	import { aphexClient } from '${libImport(kit, 'aphex.client', adminLayoutPath)}';

	let { data, children } = $props();
</script>

<AphexStudio {data} config={aphexClient}>{@render children()}</AphexStudio>
`;

export const adminPagePath = 'src/routes/admin/[...path]/+page.svelte';

/** Core's views, which the layout draws: this route only gives them their URLs. */
export const adminCatchAll = `<!-- Aphex's admin views, drawn by ../+layout.svelte. Never edit. -->
`;

/** Before the layout: the studio in the catch-all, with its load beside it. */
export const adminPageServer = adminLayoutServer;

export const adminPageSvelte = (kit: Kit) => `<script lang="ts">
	import '@aphexcms/cms-core/admin.css';
	import { AphexStudio } from '@aphexcms/cms-core/client';
	import { aphexClient } from '${libImport(kit, 'aphex.client', adminPagePath)}';

	let { data } = $props();
</script>

<AphexStudio {data} config={aphexClient} />
`;

export const aphexClient = (
	kit: Kit
) => `import type { AphexClientConfig } from '@aphexcms/cms-core/client';
import { adminAuthClient } from '@aphexcms/auth/client';
import { schemaTypes } from '${libImport(kit, 'schemaTypes/index', 'src/lib/aphex.client.ts')}';

export const aphexClient: AphexClientConfig = {
	schemas: schemaTypes,
	// Plugins go here, and only here: aphex.config.ts reads this file. It also loads
	// in the browser, so a plugin's keys and passwords go in its settings, not here.
	plugins: [],
	adminAuthClient
};
`;

export const hooksServer = `import { createCMSHook } from '@aphexcms/cms-core/server';
import cmsConfig from '../aphex.config';

export const handle = createCMSHook(cmsConfig);
`;

export const appDts = `import type { CMSInstances, Auth } from '@aphexcms/cms-core/server';
import '@aphexcms/cms-core/app-augment';

declare global {
	namespace App {
		interface Locals {
			aphexCMS: CMSInstances;
			aphexAuth?: Auth;
		}
	}
}

export {};
`;

export const drizzleConfig = `import { defineConfig } from 'drizzle-kit';

export default defineConfig({
	dialect: 'postgresql',
	schema: [
		'./node_modules/@aphexcms/postgresql-adapter/dist/schema.js',
		'./node_modules/@aphexcms/auth/dist/schema/pg.js'
	],
	out: './drizzle'
});
`;

/** The variables aphex.config.ts reads. */
export function envKeys(choices: InitChoices): string[] {
	return envEntries(choices, '', '').map(([key]) => key);
}

const envDescriptions: Record<string, string> = {
	DATABASE_URL: 'Where Aphex keeps its content',
	AUTH_SECRET: 'Signs sessions. Generate with `openssl rand -base64 32`',
	AUTH_URL: 'Address of the site, for sign-in links',
	S3_BUCKET: 'Bucket for uploads',
	S3_ENDPOINT: 'S3-compatible endpoint',
	S3_ACCESS_KEY_ID: 'S3 access key',
	S3_SECRET_ACCESS_KEY: 'S3 secret key',
	S3_PUBLIC_URL: 'Public address of the bucket',
	RESEND_API_KEY: 'Resend API key',
	EMAIL_FROM: 'Sender, such as `My App <hello@example.com>`'
};

/**
 * Kit 3's `src/env.ts`, declaring the variables Aphex reads. Kit checks them when the
 * app starts and during `vite build`, so each may be unset: a build needs no secrets,
 * and Aphex says which one is missing on the first request, as it does on Kit 2.
 */
export function envModule(choices: InitChoices): string {
	const lines = envKeys(choices).map(
		(key) => `\t${key}: { schema: optional, description: ${quote(envDescriptions[key] ?? key)} }`
	);
	return `import { defineEnvVars } from '@sveltejs/kit/env';

// Unset is allowed, so \`vite build\` runs without them. Aphex checks them on the first request.
const optional = (value: string | undefined) => value;

export const variables = defineEnvVars({
${lines.join(',\n')}
});
`;
}

/** `.env` keys, in order, with the value a fresh app should start from. */
export function envEntries(
	choices: InitChoices,
	name: string,
	secret: string
): Array<[string, string]> {
	const database =
		choices.database === 'sqlite'
			? 'file:.aphex/app.db'
			: `postgres://postgres:postgres@localhost:5432/${name.replace(/^@[^/]+\//, '').replace(/[^a-z0-9_]/gi, '_')}`;
	return [
		['DATABASE_URL', database],
		['AUTH_SECRET', secret],
		['AUTH_URL', 'http://localhost:5173'],
		...(choices.storage === 's3'
			? ([
					['S3_BUCKET', ''],
					['S3_ENDPOINT', ''],
					['S3_ACCESS_KEY_ID', ''],
					['S3_SECRET_ACCESS_KEY', ''],
					['S3_PUBLIC_URL', '']
				] as Array<[string, string]>)
			: []),
		...(choices.email === 'resend'
			? ([
					['RESEND_API_KEY', ''],
					['EMAIL_FROM', '']
				] as Array<[string, string]>)
			: [])
	];
}

/** Packages to add, split the way the guide installs them. */
export function packagesFor(choices: InitChoices, needsTailwind: boolean) {
	// Aphex packages come from the tag this create-aphex was published under (see options.ts).
	const aphex = (name: string) => (releaseTag === 'latest' ? name : `${name}@${releaseTag}`);
	const dependencies = [
		aphex('@aphexcms/cms-core'),
		aphex('@aphexcms/auth'),
		'sharp',
		'graphql@16'
	];
	const devDependencies: string[] = [];
	if (choices.database === 'sqlite') {
		// SQLite runs drizzle-kit on boot to update its tables, so production needs it too.
		dependencies.push(aphex('@aphexcms/sqlite-adapter'), 'drizzle-kit');
	} else {
		dependencies.push(aphex('@aphexcms/postgresql-adapter'), 'postgres');
		devDependencies.push('drizzle-kit');
	}
	if (choices.storage === 's3') dependencies.push(aphex('@aphexcms/storage-s3'));
	if (choices.email === 'resend') dependencies.push(aphex('@aphexcms/resend-adapter'));
	if (needsTailwind) devDependencies.push('tailwindcss', '@tailwindcss/vite');
	return { dependencies, devDependencies };
}
