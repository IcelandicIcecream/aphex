import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, posix, relative, sep } from 'node:path';
import type { AppInfo } from '../init/detect.js';
import { patchAppDts, patchViteConfig, type PatchResult } from '../init/patch.js';
import type { Change } from '../init/plan.js';
import {
	adminCatchAll,
	adminLayoutPath,
	adminLayoutServer,
	adminLayoutServerPath,
	adminLayoutSvelte,
	adminPagePath,
	adminPageSvelte,
	kitOf,
	type Kit
} from '../init/templates.js';
import { KNOWN_FILES, KNOWN_LINES } from './known-files.js';
import { lineHash, meaningfulLines } from './lines.js';
import {
	addSidebarLinks,
	sidebarImports,
	sidebarLinksIn,
	sidebarProperty,
	skippedLinksNote,
	type SidebarLinks
} from './sidebar-links.js';
import { HELPER_FILES, ROUTE_UNITS, SIGN_IN_UNIT, type RouteUnit } from './units.js';

export type UpgradeChange =
	| Change
	| {
			path: string;
			action: 'delete';
			reason: string;
			/** The route folder it's deleted with. */ dir?: string;
	  };

export interface EditedFile {
	path: string;
	/** Lines no shipped version of this file had: the person's own. Empty when they only deleted lines. */
	ownLines: string[];
	/** True when Aphex never shipped a file at this path, so all of it is theirs. */
	added: boolean;
}

export interface KeptUnit {
	unit: RouteUnit;
	/** Files that differ from every version Aphex shipped, or that Aphex never shipped. */
	edited: EditedFile[];
	/** Replacing it moves these sidebar links to aphex.client.ts rather than losing them. */
	sidebarLinks?: SidebarLinks;
}

export interface UpgradeOptions {
	/** Labels of kept units to delete anyway, because the person said so. */
	replace?: ReadonlySet<string>;
}

export interface UpgradePlan {
	changes: UpgradeChange[];
	kept: KeptUnit[];
	/** Files outside the deleted routes that still link to one of them. */
	staleLinks: Array<{ path: string; link: string }>;
	/** Installed `@aphexcms/*` packages, to move to the new major. */
	packages: string[];
	/**
	 * The app's own Better Auth packages, as `name@range`, held to the line
	 * `@aphexcms/auth` uses. A `^1.6` range resolves to 1.7 on a fresh install, which
	 * `@aphexcms/auth` can't import, and a second copy breaks its types.
	 */
	pins: string[];
	/**
	 * `@aphexcms/*` packages installed from somewhere other than npm: a vendored file, a
	 * link, the workspace, a git URL. Left as they are, since `@latest` of a package that
	 * was never published fails the whole install.
	 */
	local: string[];
	/**
	 * Patches the app applies to an `@aphexcms/*` package. Each is pinned to the version
	 * installed now, so moving the package makes the install fail until it's dealt with.
	 */
	patches: Array<{ dependency: string; file: string }>;
}

/** `pnpm.patchedDependencies` in package.json, and `patchedDependencies` in pnpm-workspace.yaml. */
export function aphexPatches(cwd: string): Array<{ dependency: string; file: string }> {
	const found: Array<{ dependency: string; file: string }> = [];
	const pkg = read(cwd, 'package.json');
	if (pkg) {
		try {
			const parsed: { pnpm?: { patchedDependencies?: Record<string, string> } } = JSON.parse(pkg);
			for (const [dependency, file] of Object.entries(parsed.pnpm?.patchedDependencies ?? {})) {
				if (dependency.startsWith('@aphexcms/')) found.push({ dependency, file });
			}
		} catch {
			// A package.json that doesn't parse is reported by the package manager.
		}
	}
	const workspace = read(cwd, 'pnpm-workspace.yaml') ?? '';
	const block = workspace.match(/^patchedDependencies:\s*\n((?:[ \t]+.*\n?)*)/m);
	for (const line of block?.[1].split('\n') ?? []) {
		const entry = line.match(/^\s+['"]?(@aphexcms\/[^'":\s]+)['"]?\s*:\s*['"]?([^'"\s]+)/);
		if (entry) found.push({ dependency: entry[1], file: entry[2] });
	}
	return found;
}

/** Git's blob id, so a file can be matched against every version in the repo's history. */
export function blobId(content: Buffer): string {
	return createHash('sha1').update(`blob ${content.length}\0`).update(content).digest('hex');
}

/** Which lines of a changed file are the person's own, judged against every shipped version. */
export function describeEdit(path: string, source: string): EditedFile {
	const known = KNOWN_LINES[path];
	if (known === undefined) return { path, ownLines: [], added: true };
	const hashes = new Set(known.split(' '));
	return {
		path,
		ownLines: meaningfulLines(source).filter((line) => !hashes.has(lineHash(line))),
		added: false
	};
}

/**
 * Lines people added to Aphex's pages that core's own pages now do, so a file whose only
 * own lines are these is as good as shipped: keeping six sign-in folders over a robots
 * tag core's sign-in page already has would be all cost.
 */
const LINES_CORE_HAS = new Set(['<meta name="robots" content="noindex, nofollow" />']);

/** True when the file's only lines of its own are ones core's version has anyway. */
function onlyLinesCoreHas(path: string, source: string): boolean {
	if (KNOWN_LINES[path] === undefined) return false;
	const { ownLines } = describeEdit(path, source);
	return ownLines.length > 0 && ownLines.every((line) => LINES_CORE_HAS.has(line.trim()));
}

/** True when the file is byte-for-byte a version Aphex shipped, with either line ending. */
export function isKnownVersion(path: string, content: Buffer): boolean {
	const known = KNOWN_FILES[path];
	if (!known) return false;
	if (known.includes(blobId(content))) return true;
	const text = content.toString('utf8');
	return text.includes('\r\n') && known.includes(blobId(Buffer.from(text.replace(/\r\n/g, '\n'))));
}

function toPosix(path: string): string {
	return path.split(sep).join(posix.sep);
}

function isDir(cwd: string, path: string): boolean {
	const full = join(cwd, path);
	return existsSync(full) && statSync(full).isDirectory();
}

/** Every file under `dir` (or `dir` itself, when it's a file), as app-relative posix paths. */
function filesUnder(cwd: string, dir: string): string[] {
	const full = join(cwd, dir);
	if (!existsSync(full)) return [];
	if (!statSync(full).isDirectory()) return [dir];
	const out: string[] = [];
	// Not into installed packages (a plugin kept under src/ has its own node_modules,
	// full of symlinks that may point nowhere) or dot folders, and links aren't followed.
	const walk = (path: string) => {
		for (const entry of readdirSync(path, { withFileTypes: true })) {
			if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
			const child = join(path, entry.name);
			if (entry.isDirectory()) walk(child);
			else if (entry.isFile()) out.push(toPosix(relative(cwd, child)));
		}
	};
	walk(full);
	return out;
}

const SOURCE = /\.(ts|js|mjs|svelte)$/;

/** The app's own source: `src/` plus root config files like `aphex.config.ts`. */
function sourceFiles(cwd: string): string[] {
	const root = readdirSync(cwd).filter(
		(name) => SOURCE.test(name) && statSync(join(cwd, name)).isFile()
	);
	return [...root, ...filesUnder(cwd, 'src').filter((path) => SOURCE.test(path))];
}

const SPECIFIER = /(?:from\s*|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g;

/** Drops the extension an import may or may not spell out. */
function stem(path: string): string {
	return path.replace(/\.(js|ts)$/, '').replace(/\.svelte$/, '.svelte');
}

/** The app-relative module an import in `importer` points at, if it's one of the app's own. */
function resolveImport(importer: string, specifier: string): string | undefined {
	if (specifier.startsWith('$lib/')) return stem(`src/lib/${specifier.slice(5)}`);
	if (specifier.startsWith('.'))
		return stem(posix.normalize(posix.join(posix.dirname(importer), specifier)));
	return undefined;
}

function importsIn(path: string, source: string): Set<string> {
	const found = new Set<string>();
	for (const match of source.matchAll(SPECIFIER)) {
		const resolved = resolveImport(path, match[1]);
		if (resolved) {
			found.add(resolved);
			// `./index` is how a folder import resolves.
			found.add(`${resolved}/index`);
		}
	}
	return found;
}

/**
 * A file of the app's moved from `from` to `to`: its relative imports point at the same
 * files from the new place, or at their new place when they move too.
 */
export function moveImports(
	source: string,
	from: string,
	to: string,
	movedTo: (path: string) => string | undefined
): string {
	return source.replace(SPECIFIER, (match, specifier: string) => {
		if (!specifier.startsWith('.')) return match;
		const target = posix.normalize(posix.join(posix.dirname(from), specifier));
		const destination = movedTo(target) ?? target;
		let next = posix.relative(posix.dirname(to), destination);
		if (!next.startsWith('.')) next = `./${next}`;
		return next === specifier ? match : match.replace(specifier, next);
	});
}

/** The catch-all page as create-aphex wrote it before the layout: only the studio. */
export function isStudioOnlyPage(source: string): boolean {
	const script = source.match(/<script[^>]*>([\s\S]*?)<\/script>/)?.[1] ?? '';
	const markup = source.replace(/<script[\s\S]*?<\/script>/g, '').trim();
	if (!/^<AphexStudio\s+\{data\}\s+config=\{aphexClient\}\s*\/>$/.test(markup)) return false;
	return script
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => line && !line.startsWith('//'))
		.every(
			(line) =>
				/^import\s+['"]@aphexcms\/cms-core\/admin\.css['"];?$/.test(line) ||
				/^import\s+\{\s*AphexStudio\s*\}\s+from\s+['"]@aphexcms\/cms-core\/client['"];?$/.test(
					line
				) ||
				/^import\s+\{\s*aphexClient\s*\}\s+from\s+['"][^'"]*aphex\.client(\.js|\.ts)?['"];?$/.test(
					line
				) ||
				/^let\s+\{\s*data\s*\}\s*=\s*\$props\(\);?$/.test(line)
		);
}

/** The catch-all's load as create-aphex wrote it: only `createAdminLoad()`. */
export function isAdminLoadOnly(source: string): boolean {
	const lines = source
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => line && !line.startsWith('//'));
	return (
		lines.length === 2 &&
		/^import\s+\{\s*createAdminLoad\s*\}\s+from\s+['"]@aphexcms\/cms-core\/server['"];?$/.test(
			lines[0]
		) &&
		/^export\s+const\s+load\s*=\s*createAdminLoad\(\);?$/.test(lines[1])
	);
}

/** Pages the app has under `src/routes/admin` besides core's catch-all. */
function ownAdminPages(cwd: string): string[] {
	return filesUnder(cwd, 'src/routes/admin').filter(
		(path) => /\+page(\.server)?\.(svelte|ts|js)$/.test(path) && !path.includes('[...path]')
	);
}

function read(cwd: string, path: string): string | undefined {
	const full = join(cwd, path);
	return existsSync(full) ? readFileSync(full, 'utf8') : undefined;
}

/**
 * Removes the old template's invitation email hook from `aphex.config.ts`, because core
 * sends that email now and leaving it means invitees get two.
 */
export function removeInvitationHook(source: string): PatchResult {
	if (!source.includes('registerInvitationEmailHook')) return { kind: 'unchanged' };
	let code = source.replace(
		/^import\s*\{\s*registerInvitationEmailHook\s*\}\s*from\s*['"][^'"]+['"];?[ \t]*\r?\n/m,
		''
	);
	// The whole `api` option when that call is all it does, with the comment above it.
	code = code.replace(
		/\r?\n(?:[ \t]*\r?\n)*(?:[ \t]*\/\/[^\n]*\r?\n)*[ \t]*api:\s*\(\s*(\w+)\s*\)\s*=>\s*\{\s*registerInvitationEmailHook\(\s*\1\s*\);?\s*\},?/,
		''
	);
	// Otherwise just the call.
	code = code.replace(/^[ \t]*registerInvitationEmailHook\([^)]*\);?[ \t]*\r?\n/m, '');
	if (code.includes('registerInvitationEmailHook')) {
		return {
			kind: 'manual',
			instructions:
				'Remove registerInvitationEmailHook. Core sends the invitation email now, so with it invitees get two.'
		};
	}
	// Drop a trailing comma left before the closing `});`.
	code = code.replace(/,(\s*\r?\n\}\);)/, '$1');
	return { kind: 'patched', code };
}

/**
 * Removes the old templates' Better Auth hook from `src/hooks.server.ts`. Core's hook
 * answers /api/auth now, so the template's own `svelteKitHandler` hook only runs first.
 */
export function dropAuthHook(source: string): PatchResult {
	if (!source.includes('svelteKitHandler')) return { kind: 'unchanged' };
	const hook = source.match(
		/^const (\w+)(?:: Handle)? = async \(\{ event, resolve \}\) => \{\s*return svelteKitHandler\(\{[^}]*\}\);?\s*\};?[ \t]*\r?\n(?:[ \t]*\r?\n)?/m
	);
	const name = hook?.[1];
	// The hook's name among sequence()'s arguments, wherever it sits: first (`name, `)
	// or after another (`, name`).
	const inSequence = name
		? new RegExp(`(sequence\\([^)]*?)(?:\\b${name}\\s*,\\s*|,\\s*${name}\\b)`)
		: undefined;
	if (!hook || !name || !inSequence?.test(source)) {
		return {
			kind: 'manual',
			instructions:
				"Remove the svelteKitHandler hook from src/hooks.server.ts. Core's hook answers /api/auth now."
		};
	}
	let code = source.replace(hook[0], '').replace(inSequence, '$1');
	code = code.replace(
		/^import\s*\{\s*svelteKitHandler\s*\}\s*from\s*['"]better-auth\/svelte-kit['"];?[ \t]*\r?\n/m,
		''
	);
	// The imports only that hook used.
	const unused = (pattern: RegExp, word: string) => {
		const rest = code.replace(pattern, '');
		if (!new RegExp(`\\b${word}\\b`).test(rest)) code = rest;
	};
	unused(/^import\s*\{\s*auth\s*\}\s*from\s*['"]\$lib\/server\/auth['"];?[ \t]*\r?\n/m, 'auth');
	unused(
		/^import\s*\{\s*building\s*\}\s*from\s*['"]\$app\/environment['"];?[ \t]*\r?\n/m,
		'building'
	);
	return { kind: 'patched', code };
}

/** Points `loginUrl` at core's sign-in page. */
export function moveLoginUrl(source: string): PatchResult {
	if (/loginUrl:\s*['"]\/admin\/login['"]/.test(source)) return { kind: 'unchanged' };
	const code = source.replace(/loginUrl:\s*(['"])\/login\1/, "loginUrl: '/admin/login'");
	if (code !== source) return { kind: 'patched', code };
	// `aphexAuth()` with no loginUrl already means /admin/login.
	if (/\baphexAuth\s*\(/.test(source) && !source.includes('loginUrl')) return { kind: 'unchanged' };
	return {
		kind: 'manual',
		instructions: "Set auth.loginUrl to '/admin/login', where core serves the sign-in page now."
	};
}

/** Tells `createAphexAuth()` that the reset page is under /admin, for the reset email's link. */
export function addAuthPagesPath(source: string): PatchResult {
	if (source.includes('authPagesPath')) return { kind: 'unchanged' };
	const match = source.match(/createAphexAuth\(\{[ \t]*\r?\n([ \t]*)/);
	if (!match) {
		return {
			kind: 'manual',
			instructions:
				"Pass authPagesPath: '/admin' to createAphexAuth(), so password reset emails link to core's page."
		};
	}
	const indent = match[1];
	const code = source.replace(
		match[0],
		`createAphexAuth({\n${indent}// Core serves the password reset page under /admin.\n${indent}authPagesPath: '/admin',\n${indent}`
	);
	return { kind: 'patched', code };
}

/**
 * Early embedded apps passed the sidebar's tab state to AphexStudio, which owns it now
 * and doesn't take those props, so that page doesn't type-check. When the page is only
 * that, it becomes core's.
 */
export function dropStudioTabProps(source: string, kit: Kit): PatchResult {
	if (!/<AphexStudio\b[^>]*\b(activeTab|handleTabChange)\b/.test(source))
		return { kind: 'unchanged' };
	const markup = source.replace(/<script[\s\S]*?<\/script>/g, '').trim();
	if (/^<AphexStudio\b[^>]*\/>$/.test(markup))
		return { kind: 'patched', code: adminPageSvelte(kit) };
	return {
		kind: 'manual',
		instructions:
			'Remove activeTab and handleTabChange from <AphexStudio>. It keeps the tab state itself now.'
	};
}

/**
 * `title: 'Aphex CMS'` in the client config is the default name, and it hides the
 * `customization.branding.title` the server config sets.
 */
export function dropDefaultTitle(source: string): PatchResult {
	const code = source.replace(/^[ \t]*title:\s*['"]Aphex CMS['"],?[ \t]*\r?\n/m, '');
	if (code === source) return { kind: 'unchanged' };
	// A trailing comma left on the line before the closing brace.
	return { kind: 'patched', code: code.replace(/,(\s*\r?\n\};)/, '$1') };
}

const RESET_LINK = /\}\/reset-password\/\$\{/;

/**
 * Apps from before `createAphexAuth` built Better Auth themselves and wrote the reset
 * link as `${baseUrl}/reset-password/${token}`. Core serves that page under /admin.
 */
export function pointResetLinkAtAdmin(source: string): PatchResult {
	const code = source.replace(new RegExp(RESET_LINK.source, 'g'), '}/admin/reset-password/${');
	return code === source ? { kind: 'unchanged' } : { kind: 'patched', code };
}

/**
 * Those apps also passed `verifyEmailPath: '/verify-email'`, which Better Auth never had
 * (its links go to /api/auth/verify-email), so the line only points at a page that's gone.
 */
export function dropVerifyEmailPath(source: string): PatchResult {
	const code = source.replace(/^[ \t]*verifyEmailPath:\s*['"]\/verify-email['"],?[ \t]*\r?\n/m, '');
	return code === source ? { kind: 'unchanged' } : { kind: 'patched', code };
}

/**
 * The April 2026 templates re-exported `organizationRoleEnum`, which the postgres adapter
 * dropped when roles moved to their own table (a member's role is text now).
 */
export function dropOrganizationRoleEnum(source: string): PatchResult {
	if (!/from\s*['"]@aphexcms\/postgresql-adapter\/schema['"]/.test(source))
		return { kind: 'unchanged' };
	const code = source
		.replace(/,(\s*)organizationRoleEnum\b(\s*)(?=\}|,)/, '$2')
		.replace(/\borganizationRoleEnum\s*,\s*/, '');
	return code === source ? { kind: 'unchanged' } : { kind: 'patched', code };
}

const LOCAL_ADMIN_AUTH_CLIENT =
	/import\s*\{\s*adminAuthClient\s*\}\s*from\s*['"](?:\$lib|\.)\/admin-auth-client(?:\.js|\.ts)?['"];?/;

/**
 * Early embedded apps wrote their own Better Auth `adminAuthClient`, before
 * `@aphexcms/auth/client` had one. Those have no `signOut`, which core calls from the
 * sidebar, so Sign out did nothing. The packaged client does everything they did.
 */
export function usePackagedAdminAuthClient(source: string): PatchResult {
	const code = source.replace(
		LOCAL_ADMIN_AUTH_CLIENT,
		"import { adminAuthClient } from '@aphexcms/auth/client';"
	);
	return code === source ? { kind: 'unchanged' } : { kind: 'patched', code };
}

function aphexClientFor(cwd: string, links: SidebarLinks | undefined): string {
	const hasPlugins = existsSync(join(cwd, 'src/lib/plugins.ts'));
	const sidebar = links && links.tiers.length > 0 ? links : undefined;
	return `import type { AphexClientConfig } from '@aphexcms/cms-core/client';
import { adminAuthClient } from '@aphexcms/auth/client';
${sidebar ? sidebarImports(sidebar) : ''}import { schemaTypes } from '$lib/schemaTypes';
${hasPlugins ? "import { plugins } from '$lib/plugins';\n" : ''}
export const aphexClient: AphexClientConfig = {
	schemas: schemaTypes,
${hasPlugins ? '\tplugins,\n' : ''}	adminAuthClient${sidebar ? `,\n${sidebarProperty(sidebar)}` : ''}
};
`;
}

const ROUTE_LINKS: Record<string, string[]> = {
	[SIGN_IN_UNIT]: [
		'/login',
		'/invite/',
		'/invitations',
		'/reset-password',
		'/two-factor',
		'/verify-email'
	],
	'God Mode': ['/god-mode']
};

/**
 * The file an import points at, whichever way it's spelled: `./src/lib/x` from the
 * config, `$lib/x` (Kit 2) or `#lib/x.js` (Kit 3) from the client file, with or without
 * an extension or `/index`. `undefined` for a package import.
 */
export function libModule(specifier: string): string | undefined {
	const match = specifier.match(/^(?:\.\/src\/lib|\$lib|#lib|\.)\/(.+)$/);
	if (!match) return undefined;
	return match[1].replace(/\.(?:js|ts)$/, '').replace(/\/index$/, '');
}

/** The module each named import in `source` comes from, by local name. */
function namedImports(source: string): Map<string, { specifier: string; statement: string }> {
	const found = new Map<string, { specifier: string; statement: string }>();
	for (const match of source.matchAll(
		/^import\s*\{([^}]*)\}\s*from\s*['"]([^'"]+)['"];?[ \t]*\r?\n/gm
	)) {
		for (const part of match[1].split(',')) {
			const name = part
				.trim()
				.split(/\s+as\s+/)
				.pop()
				?.trim();
			if (name && !name.startsWith('type ')) {
				found.set(name, { specifier: match[2], statement: match[0] });
			}
		}
	}
	return found;
}

/** A property of the object passed to `createCMSConfig` or of `aphexClient`, as written. */
function property(source: string, key: string): { line: string; value: string } | undefined {
	const match = source.match(
		new RegExp(`^([ \\t]*)${key}(?:\\s*:\\s*([^,\\n]+?))?\\s*,?[ \\t]*\\r?\\n`, 'm')
	);
	if (!match) return undefined;
	return { line: match[0], value: (match[2] ?? key).trim() };
}

/** A property of the client config, on its own line or not: its value as written. */
function clientProperty(source: string, key: string): { line: string; value: string } | undefined {
	const match = source.match(
		new RegExp(`(?:^|[{,])\\s*${key}\\s*(?::\\s*(\\[[^\\]]*\\]|[^,}\\n]+))?\\s*(?=[,}\\n])`, 'm')
	);
	if (!match) return undefined;
	return { line: match[0], value: (match[1] ?? key).trim() };
}

/**
 * Has `aphex.config.ts` read its schemas and plugins from `aphex.client.ts`
 * (`client: aphexClient`) instead of listing them again, when both files list the
 * same ones: the same names imported from the same files. Where they differ, the
 * upgrade can't tell which list is right, so it says what to change instead.
 */
export function useClientLists(config: string, client: string | undefined): PatchResult {
	if (/^\s*client\s*:/m.test(config) || !config.includes('createCMSConfig(')) {
		return { kind: 'unchanged' };
	}
	const manual = (why: string): PatchResult => ({
		kind: 'manual',
		instructions: `${why}\nList schemas and plugins once, in src/lib/aphex.client.ts, and give createCMSConfig\n\`client: aphexClient\` in place of its \`schemaTypes\` and \`plugins\`.`
	});
	const schemas = property(config, 'schemaTypes');
	if (!schemas) return { kind: 'unchanged' };
	if (!client)
		return manual(
			'aphex.config.ts lists the schemas, and there is no aphex.client.ts to read them from.'
		);
	const plugins = property(config, 'plugins');

	const configImports = namedImports(config);
	const clientImports = namedImports(client);
	const sourceOf = (
		imports: Map<string, { specifier: string }>,
		value: string
	): string | undefined => {
		if (!/^[A-Za-z_$][\w$]*$/.test(value)) return undefined;
		const spec = imports.get(value)?.specifier;
		return spec === undefined ? undefined : libModule(spec);
	};

	const pairs: Array<
		[
			string,
			{ line: string; value: string } | undefined,
			{ line: string; value: string } | undefined
		]
	> = [
		['schemas', schemas, clientProperty(client, 'schemas')],
		['plugins', plugins, clientProperty(client, 'plugins')]
	];
	for (const [what, server, browser] of pairs) {
		if (!server) continue;
		if (/\benv\.|process\.env/.test(server.value)) {
			return {
				kind: 'manual',
				instructions: `aphex.config.ts gives a plugin a value from the environment, and aphex.client.ts\nloads in the browser, so moving the list there would ship it to every visitor.\nMove that value to \`pluginSettings\` in aphex.config.ts first, then list the plugins\nonce, in aphex.client.ts, and give createCMSConfig \`client: aphexClient\`.`
			};
		}
		const fromServer = sourceOf(configImports, server.value);
		const fromBrowser = browser ? sourceOf(clientImports, browser.value) : undefined;
		if (!browser) {
			return manual(
				`aphex.config.ts lists ${what} that aphex.client.ts doesn't, so the admin doesn't have them.`
			);
		}
		if (!fromServer || !fromBrowser || fromServer !== fromBrowser) {
			return manual(
				`aphex.config.ts and aphex.client.ts list their ${what} separately, so they may differ.\nCompare the two lists and keep the right one in aphex.client.ts.`
			);
		}
	}

	// Same lists: one `client` line where `schemaTypes` was, and `plugins` goes.
	const indent = schemas.line.match(/^[ \t]*/)?.[0] ?? '\t';
	let code = config.replace(schemas.line, `${indent}client: aphexClient,\n`);
	if (plugins) code = code.replace(plugins.line, '');

	// The imports only those lines used, with the comment written above one.
	for (const value of [schemas.value, plugins?.value]) {
		if (!value) continue;
		const imported = configImports.get(value);
		if (!imported) continue;
		const rest = code.replace(imported.statement, '');
		if (new RegExp(`\\b${value.replace(/\$/g, '\\$')}\\b`).test(rest)) continue;
		const names =
			imported.statement
				.match(/\{([^}]*)\}/)?.[1]
				.split(',')
				.map((name) => name.trim())
				.filter(Boolean) ?? [];
		if (names.length > 1) {
			const kept = names.filter((name) => name.split(/\s+as\s+/).pop() !== value);
			code = code.replace(
				imported.statement,
				imported.statement.replace(/\{[^}]*\}/, `{ ${kept.join(', ')} }`)
			);
			continue;
		}
		code = code.replace(
			new RegExp(
				`(?:^[ \\t]*//[^\\n]*\\r?\\n)*${imported.statement.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
				'm'
			),
			''
		);
	}

	// The client file's import, after the last import.
	const lastImport = [...code.matchAll(/^import[^\n]*\r?\n/gm)].pop();
	const line = "import { aphexClient } from './src/lib/aphex.client';\n";
	code = lastImport
		? code.slice(0, lastImport.index! + lastImport[0].length) +
			line +
			code.slice(lastImport.index! + lastImport[0].length)
		: line + code;
	return { kind: 'patched', code };
}

/**
 * Old apps read the session as `locals.auth`, which Aphex renamed `locals.aphexAuth`.
 * Only renamed when `app.d.ts` shows `auth` is Aphex's, since the name is now the app's own.
 */
export function aphexOwnsLocalsAuth(appDts: string): boolean {
	return (
		/\bauth\??:\s*Auth\b/.test(appDts) &&
		/import\s+type\s*\{[^}]*\bAuth\b[^}]*\}\s*from\s*['"]@aphexcms\/cms-core/.test(appDts)
	);
}

export function renameLocalsAuth(source: string): PatchResult {
	const code = source.replace(/\blocals\.auth\b(?![\w$])/g, 'locals.aphexAuth');
	return code === source ? { kind: 'unchanged' } : { kind: 'patched', code };
}

export function renameLocalsAuthDeclaration(source: string): PatchResult {
	const code = source.replace(/\bauth(\??):\s*Auth\b/, 'aphexAuth$1: Auth');
	return code === source ? { kind: 'unchanged' } : { kind: 'patched', code };
}

export function buildUpgradePlan(app: AppInfo, options: UpgradeOptions = {}): UpgradePlan {
	const { cwd } = app;
	const deletes: UpgradeChange[] = [];
	const creates: UpgradeChange[] = [];
	const manual: UpgradeChange[] = [];
	const kept: KeptUnit[] = [];
	const deleted = new Set<string>();
	const removedUnits: RouteUnit[] = [];
	let sidebarLinks: SidebarLinks | undefined;
	const keeps: UpgradeChange[] = [];
	/** The app's own files that move under core's admin: old path to new. */
	const moves = new Map<string, string>();

	// Every edit goes through here, so two edits to one file become one change.
	const edited = new Map<string, string>();
	const current = (path: string) => edited.get(path) ?? read(cwd, path);
	const apply = (path: string, patch: (source: string) => PatchResult) => {
		const source = current(path);
		if (source === undefined) return;
		const result = patch(source);
		if (result.kind === 'patched') edited.set(path, result.code);
		if (result.kind === 'manual')
			manual.push({ path, action: 'manual', instructions: result.instructions });
	};

	for (const unit of ROUTE_UNITS) {
		const files = unit.paths.flatMap((path) => filesUnder(cwd, path));
		if (files.length === 0) continue;
		const { marker } = unit;
		if (marker && !files.some((path) => marker.test(read(cwd, path) ?? ''))) continue;
		const changed = files.filter((path) => {
			const content = readFileSync(join(cwd, path));
			return !isKnownVersion(path, content) && !onlyLinesCoreHas(path, content.toString('utf8'));
		});
		// A file at a path Aphex never shipped is the app's own (a page, a component, an
		// image), so it stays, and only Aphex's files around it go. A marker unit's files
		// are all the app's own by definition: there, they're what core replaces.
		const ownFiles = marker ? [] : changed.filter((path) => KNOWN_LINES[path] === undefined);
		const doomed = files.filter((path) => !ownFiles.includes(path));
		if (doomed.length === 0) continue;
		const editedShipped = changed.filter((path) => !ownFiles.includes(path));
		if (editedShipped.length > 0 && !options.replace?.has(unit.label)) {
			const layout = changed.find((file) => file.endsWith('+layout.svelte'));
			kept.push({
				unit,
				edited: changed.map((path) => describeEdit(path, read(cwd, path) ?? '')),
				sidebarLinks: layout ? sidebarLinksIn(read(cwd, layout) ?? '') : undefined
			});
			continue;
		}
		removedUnits.push(unit);
		// No shipped layout set sidebar links, so any in a deleted one are the app's own.
		for (const path of editedShipped.filter((file) => file.endsWith('+layout.svelte'))) {
			sidebarLinks ??= sidebarLinksIn(read(cwd, path) ?? '');
		}
		for (const unitPath of unit.paths) {
			// The app's own files move under core's admin when the unit says where, unless
			// something is already there; otherwise they stay where they are.
			// Text only: a moved file is rewritten, and an image would be read as text.
			const destination = (path: string) =>
				unit.moveTo && /\.(svelte|ts|js|css|json|md)$/.test(path)
					? unit.moveTo + path.slice(unitPath.length)
					: undefined;
			const staying = ownFiles.filter((path) => {
				const to = destination(path);
				return !to || existsSync(join(cwd, to));
			});
			// A folder with files of the app's own left in it isn't deleted whole.
			const whole =
				isDir(cwd, unitPath) && !staying.some((path) => path.startsWith(`${unitPath}/`));
			const dir = whole ? unitPath : undefined;
			for (const path of filesUnder(cwd, unitPath)) {
				if (staying.includes(path)) {
					keeps.push({ path, action: 'keep', reason: 'you added it' });
					continue;
				}
				deleted.add(path);
				const to = ownFiles.includes(path) ? destination(path) : undefined;
				if (to) moves.set(path, to);
				deletes.push({
					path,
					action: 'delete',
					reason: to ? `moved to ${to}` : `core serves ${unit.servedAt}`,
					dir
				});
			}
		}
	}

	// A moved file keeps pointing at what it imported, and at a moved file's new place.
	const movedTo = (target: string) => {
		for (const [from, to] of moves) {
			if (from === target) return to;
			if (from.startsWith(`${target}.`))
				return to.slice(0, to.length - (from.length - target.length));
		}
		return undefined;
	};
	for (const [from, to] of moves) {
		edited.set(to, moveImports(read(cwd, from) ?? '', from, to, movedTo));
	}
	const remaining = () => [
		...sourceFiles(cwd).filter((path) => !deleted.has(path)),
		...[...moves.values()].filter((path) => /\.(svelte|ts|js)$/.test(path))
	];

	const signInMoved = removedUnits.some((unit) => unit.label === SIGN_IN_UNIT);

	if (existsSync(join(cwd, 'aphex.config.ts'))) {
		apply('aphex.config.ts', removeInvitationHook);
		if (signInMoved) apply('aphex.config.ts', moveLoginUrl);
	}
	if (signInMoved) {
		const authFile = remaining().find((path) => (current(path) ?? '').includes('createAphexAuth('));
		const ownResetLinks = remaining().filter((path) => RESET_LINK.test(current(path) ?? ''));
		for (const path of remaining()) apply(path, dropVerifyEmailPath);
		if (authFile) apply(authFile, addAuthPagesPath);
		else if (ownResetLinks.length > 0) {
			for (const path of ownResetLinks) apply(path, pointResetLinkAtAdmin);
		} else if (!/\baphexAuth\s*\(/.test(current('aphex.config.ts') ?? '')) {
			manual.push({
				path: 'password reset email',
				action: 'manual',
				instructions:
					'This app builds its own auth, so check its reset email: it must link to\n/admin/reset-password/<token>, where core serves the page now. Moving to\naphexAuth() in aphex.config.ts does this for you.'
			});
		}
	}

	// Only @aphexcms/auth's provider answers /api/auth itself (its `handle`). An app that
	// builds Better Auth on its own still needs its svelteKitHandler hook.
	const providerHandlesAuth =
		/\baphexAuth\s*\(/.test(current('aphex.config.ts') ?? '') ||
		remaining().some((path) => (current(path) ?? '').includes('createAphexAuth('));
	if (providerHandlesAuth && current('src/hooks.server.ts') !== undefined) {
		apply('src/hooks.server.ts', dropAuthHook);
	}

	const appDts = current('src/app.d.ts');
	if (appDts !== undefined && aphexOwnsLocalsAuth(appDts)) {
		apply('src/app.d.ts', renameLocalsAuthDeclaration);
		for (const path of remaining()) apply(path, renameLocalsAuth);
	}

	// A hand-written Better Auth adminAuthClient without signOut gives way to the packaged one.
	const ownClient = read(cwd, 'src/lib/admin-auth-client.ts');
	const usesBetterAuth = [ownClient, read(cwd, 'src/lib/auth-client.ts')].some((source) =>
		source?.includes('better-auth')
	);
	const swapClient = ownClient !== undefined && !/\bsignOut\b/.test(ownClient) && usesBetterAuth;
	if (swapClient) apply('src/lib/aphex.client.ts', usePackagedAdminAuthClient);

	// A helper goes once nothing that stays imports it. Repeat, because removing one
	// helper can free another that only it imported.
	let freed = true;
	while (freed) {
		freed = false;
		const imported = new Set<string>();
		for (const path of remaining()) {
			for (const target of importsIn(path, current(path) ?? '')) imported.add(target);
		}
		for (const helper of HELPER_FILES) {
			if (deleted.has(helper) || !existsSync(join(cwd, helper))) continue;
			if (imported.has(stem(helper))) continue;
			if (!isKnownVersion(helper, readFileSync(join(cwd, helper)))) continue;
			deleted.add(helper);
			deletes.push({ path: helper, action: 'delete', reason: 'only the old routes used it' });
			freed = true;
		}
	}

	// What the new admin needs. Created only when missing, or when the upgrade deletes
	// what's there (an old admin layout that drew its own sidebar).
	const absent = (path: string) => deleted.has(path) || read(cwd, path) === undefined;
	const create = (path: string, content: string) => {
		if (absent(path) && !edited.has(path)) creates.push({ path, action: 'create', content });
	};
	const kit = kitOf(app);
	const catchAllLoad = 'src/routes/admin/[...path]/+page.server.ts';
	apply(adminPagePath, (source) => dropStudioTabProps(source, kit));
	if (absent(adminPagePath) && absent(catchAllLoad)) {
		create(adminLayoutServerPath, adminLayoutServer);
		create(adminLayoutPath, adminLayoutSvelte(kit));
		create(adminPagePath, adminCatchAll);
	} else if (absent(adminLayoutPath) && absent(adminLayoutServerPath)) {
		// The studio in the catch-all, as before 12.1: it moves to the layout, so pages
		// of the app's own under /admin render inside the admin, sidebar included.
		const page = current(adminPagePath) ?? '';
		const load = current(catchAllLoad) ?? '';
		if (isStudioOnlyPage(page) && isAdminLoadOnly(load)) {
			deleted.add(catchAllLoad);
			deletes.push({
				path: catchAllLoad,
				action: 'delete',
				reason: 'its load moves to the layout'
			});
			edited.set(adminPagePath, adminCatchAll);
			create(adminLayoutServerPath, adminLayoutServer);
			create(adminLayoutPath, adminLayoutSvelte(kit));
		} else if (moves.size > 0 || ownAdminPages(cwd).length > 0) {
			manual.push({
				path: adminLayoutPath,
				action: 'manual',
				instructions:
					'Your pages under /admin render without the sidebar until <AphexStudio> moves to\nsrc/routes/admin/+layout.svelte, with createAdminLoad() in its +layout.server.ts.\nSee "Your own admin pages" in the upgrade guide.'
			});
		}
	}
	apply('src/lib/aphex.client.ts', dropDefaultTitle);
	const clientExists = read(cwd, 'src/lib/aphex.client.ts') !== undefined;
	if (clientExists && sidebarLinks) {
		const links = sidebarLinks;
		apply('src/lib/aphex.client.ts', (source) => addSidebarLinks(source, links));
	}
	if (existsSync(join(cwd, 'src/lib/schemaTypes'))) {
		create('src/lib/aphex.client.ts', aphexClientFor(cwd, sidebarLinks));
	} else if (!clientExists) {
		manual.push({
			path: 'src/lib/aphex.client.ts',
			action: 'manual',
			instructions:
				'Create it with your schemas and adminAuthClient from @aphexcms/auth/client. See the upgrade guide.'
		});
	}

	// The config reads its schemas and plugins from the client file, so they're listed once.
	if (current('aphex.config.ts') !== undefined) {
		const createdClient = creates.find((change) => change.path === 'src/lib/aphex.client.ts');
		const clientSource =
			current('src/lib/aphex.client.ts') ??
			(createdClient && 'content' in createdClient ? createdClient.content : undefined);
		apply('aphex.config.ts', (source) => useClientLists(source, clientSource));
	}

	if (sidebarLinks && sidebarLinks.skipped.length > 0) {
		manual.push({
			path: 'src/lib/aphex.client.ts',
			action: 'manual',
			instructions: skippedLinksNote(sidebarLinks)
		});
	}

	for (const path of remaining()) apply(path, dropOrganizationRoleEnum);
	if (app.viteConfig) apply(app.viteConfig, (source) => patchViteConfig(source, false));
	if (current('src/app.d.ts') !== undefined) apply('src/app.d.ts', patchAppDts);

	// Links elsewhere in the app to a route that's going away.
	const staleLinks: Array<{ path: string; link: string }> = [];
	const gone = removedUnits.flatMap((unit) => ROUTE_LINKS[unit.label] ?? []);
	for (const path of gone.length > 0 ? remaining() : []) {
		const source = current(path) ?? '';
		for (const link of gone) {
			const pattern = new RegExp(`['"\`]${link.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}(?![\\w-])`);
			if (pattern.test(source)) staleLinks.push({ path, link });
		}
	}

	// What's left that imports a file going away: a test of an old route, a page of the
	// app's own that used an old component. Those break, and only the person knows how.
	const deletedStems = new Map([...deleted].map((path) => [stem(path), path]));
	for (const path of remaining()) {
		const gone = [...importsIn(path, current(path) ?? '')]
			.map((target) => deletedStems.get(target))
			.filter((target) => target !== undefined);
		if (gone.length === 0) continue;
		manual.push({
			path,
			action: 'manual',
			instructions: `It imports ${[...new Set(gone)].join(', ')}, which the upgrade deletes.\n${
				/\.(test|spec)\.\w+$/.test(path)
					? 'Core serves that route and tests it now, so this test can go.'
					: 'Core serves that now: move what you need from it into this file, or delete this file.'
			}`
		});
	}
	const updates: UpgradeChange[] = [...edited.entries()]
		.filter(([path, code]) => code !== read(cwd, path))
		.map(([path, content]) =>
			read(cwd, path) === undefined
				? { path, action: 'create', content }
				: { path, action: 'update', content }
		);
	const specs = declaredSpecs(cwd);
	const fromNpm = (name: string) => isRegistrySpec(specs[name]);
	const local = [...app.installed]
		.filter((name) => name.startsWith('@aphexcms/') && !fromNpm(name))
		.sort();
	const packages = [...app.installed].filter(
		(name) => name.startsWith('@aphexcms/') && fromNpm(name)
	);
	// The aphex.client.ts it writes takes adminAuthClient from @aphexcms/auth, which apps
	// from before that package built themselves.
	const needsAuth =
		creates.some((change) => change.path === 'src/lib/aphex.client.ts') ||
		(current('src/lib/aphex.client.ts') ?? '').includes('@aphexcms/auth/client');
	if (needsAuth && !packages.includes('@aphexcms/auth')) packages.push('@aphexcms/auth');
	packages.sort();
	const pins = [...app.installed]
		.filter((name) => BETTER_AUTH_PACKAGES.includes(name) && fromNpm(name))
		.sort()
		.map((name) => `${name}@${BETTER_AUTH_RANGE}`);
	return {
		changes: [...deletes, ...keeps, ...creates, ...updates, ...manual],
		kept,
		staleLinks,
		packages,
		pins,
		local,
		patches: aphexPatches(cwd)
	};
}

/** Every dependency's declared spec in package.json, by name. */
function declaredSpecs(cwd: string): Record<string, string> {
	try {
		const pkg = JSON.parse(readFileSync(join(cwd, 'package.json'), 'utf8')) as {
			dependencies?: Record<string, string>;
			devDependencies?: Record<string, string>;
		};
		return { ...pkg.devDependencies, ...pkg.dependencies };
	} catch {
		return {};
	}
}

/** A spec npm resolves from the registry: a version, a range or a dist-tag, not a path or URL. */
export function isRegistrySpec(spec: string | undefined): boolean {
	if (spec === undefined) return true;
	return !/^(file:|link:|portal:|workspace:|git\+|git:|github:|https?:|\.{0,2}\/|~\/)/.test(
		spec.trim()
	);
}

/** The Better Auth line `@aphexcms/auth` depends on. Keep it equal to packages/auth/package.json. */
export const BETTER_AUTH_RANGE = '~1.7.29';
const BETTER_AUTH_PACKAGES = [
	'better-auth',
	'@better-auth/api-key',
	'@better-auth/core',
	'@better-auth/drizzle-adapter'
];

/** Folders left empty once their files are deleted, deepest first, stopping at `src/routes`. */
export function emptiedDirs(cwd: string, deletedPaths: string[]): string[] {
	const candidates = new Set<string>();
	for (const path of deletedPaths) {
		let dir = posix.dirname(path);
		while (dir !== 'src/routes' && dir !== 'src/lib' && dir !== 'src' && dir !== '.') {
			candidates.add(dir);
			dir = posix.dirname(dir);
		}
	}
	return [...candidates]
		.sort((a, b) => b.length - a.length)
		.filter((dir) => existsSync(join(cwd, dir)));
}
