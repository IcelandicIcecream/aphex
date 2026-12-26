import { releaseTag } from './options.js';

/** A package's dist-tags, or undefined when the registry can't be asked. */
async function distTags(name: string): Promise<Record<string, unknown> | undefined> {
	try {
		const response = await fetch(`https://registry.npmjs.org/-/package/${name}/dist-tags`);
		if (!response.ok) return undefined;
		const tags: unknown = await response.json();
		return typeof tags === 'object' && tags !== null ? { ...tags } : undefined;
	} catch {
		return undefined;
	}
}

async function hasTag(name: string, tag: string): Promise<boolean> {
	const tags = await distTags(name);
	// Offline or the registry is down: the install would fail anyway, and say why.
	return tags === undefined || Object.hasOwn(tags, tag);
}

/**
 * `name@tag` for each package, from the tag this create-aphex was published under. A
 * snapshot only publishes the packages that changed, so one with no such tag (say
 * `@aphexcms/visual-editing@next`) comes from `latest` instead of failing the install.
 */
export async function withReleaseTag(names: string[]): Promise<string[]> {
	if (releaseTag === 'latest') return names.map((name) => `${name}@latest`);
	return Promise.all(
		names.map(async (name) =>
			(await hasTag(name, releaseTag)) ? `${name}@${releaseTag}` : `${name}@latest`
		)
	);
}

type Dependencies = Record<string, string>;

/**
 * Replaces each `workspace:` range in a template fetched from the monorepo with the
 * version published under this create-aphex's tag (or `latest`, for a package the
 * snapshot didn't publish). The template mirrors get the same rewrite when they sync.
 */
export async function pinWorkspaceDependencies(pkg: {
	dependencies?: Dependencies;
	devDependencies?: Dependencies;
}): Promise<void> {
	for (const deps of [pkg.dependencies, pkg.devDependencies]) {
		if (!deps) continue;
		for (const [name, range] of Object.entries(deps)) {
			if (!range.startsWith('workspace:')) continue;
			const tags = await distTags(name);
			const version = tags?.[releaseTag] ?? tags?.latest;
			if (typeof version !== 'string') {
				throw new Error(`Couldn't find a published version of ${name} on npm.`);
			}
			deps[name] = releaseTag === 'latest' ? `^${version}` : version;
		}
	}
}
