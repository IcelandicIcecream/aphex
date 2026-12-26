import { readFileSync } from 'node:fs';

const packageVersion: { version: string; aphexTemplateCommit?: string } = JSON.parse(
	readFileSync(new URL('../package.json', import.meta.url), 'utf8')
);
const templateTag = `create-aphex-v${packageVersion.version}`;

/**
 * The npm dist-tag this create-aphex was published under: `latest`, or for a snapshot
 * like `0.4.0-next.20261109080555` the prerelease name (`next`). Init and upgrade install
 * the `@aphexcms/*` packages from the same tag, so `create-aphex@next` sets an app up on
 * the `next` packages rather than mixing in `latest` ones.
 */
export const releaseTag = /^\d+\.\d+\.\d+-([a-z]+)/.exec(packageVersion.version)?.[1] ?? 'latest';

/**
 * The monorepo commit a snapshot was published from, stamped into package.json by the
 * snapshot job. The template mirrors are tagged per stable release only, so a snapshot
 * fetches its templates from that commit instead, and they match the packages it installs.
 */
export const templateCommit =
	releaseTag === 'latest' ? undefined : packageVersion.aphexTemplateCommit;

function templateSource(folder: string): string {
	return templateCommit
		? `github:IcelandicIcecream/aphex/templates/${folder}#${templateCommit}`
		: `github:IcelandicIcecream/aphex-${folder}#${templateTag}`;
}

/** The docs for this release: a snapshot's features are only in the next docs. */
export const docsUrl =
	releaseTag === 'latest' ? 'https://docs.getaphex.com' : 'https://next-docs.getaphex.com';

interface Template {
	label: string;
	description: string;
	source: string;
	/** Not mirrored yet, so only a snapshot (which fetches from the monorepo) can start one. */
	snapshotOnly?: boolean;
	/** Run with Docker Compose rather than `pnpm dev`. */
	docker?: boolean;
}

export const templates = {
	base: {
		label: 'Base',
		description: 'Minimal starter for building your own content model',
		source: templateSource('base')
	},
	website: {
		label: 'Website',
		description: 'Page builder, blog, navigation, and SEO',
		source: templateSource('website')
	},
	'nocode-site': {
		label: 'No-code site',
		description: 'A site you run and edit in the admin, without writing code (Docker)',
		source: templateSource('nocode-site'),
		snapshotOnly: true,
		docker: true
	}
} satisfies Record<string, Template>;

export type TemplateName = keyof typeof templates;

export function templateOf(name: TemplateName): Template {
	return templates[name];
}

/** The templates this create-aphex can start: a stable release only has the mirrored ones. */
export function isAvailable(name: TemplateName): boolean {
	return Boolean(templateCommit) || !templateOf(name).snapshotOnly;
}

const databases = ['sqlite', 'postgres'] as const;
const storages = ['local', 's3'] as const;
const emails = ['none', 'resend'] as const;

/** Flags for adding Aphex to an existing app. */
export interface InitOptions {
	database?: (typeof databases)[number];
	storage?: (typeof storages)[number];
	email?: (typeof emails)[number];
	/** Take the defaults for anything not given, and don't ask to confirm. */
	yes: boolean;
	dryRun: boolean;
	install: boolean;
}

export interface CliOptions extends InitOptions {
	projectName?: string;
	template?: TemplateName;
	help: boolean;
}

function oneOf<T extends string>(
	flag: string,
	value: string | undefined,
	allowed: readonly T[]
): T {
	const match = allowed.find((option) => option === value);
	if (match) return match;
	throw new Error(`${flag} must be one of: ${allowed.join(', ')}`);
}

export function parseArgs(args: string[]): CliOptions {
	const options: CliOptions = { help: false, yes: false, dryRun: false, install: true };

	for (let index = 0; index < args.length; index += 1) {
		const argument = args[index];
		const [flag, inline] = argument.startsWith('--')
			? argument.split(/=(.*)/s, 2)
			: [argument, undefined];
		const value = () => {
			if (inline !== undefined) return inline;
			index += 1;
			return args[index];
		};

		if (argument === '--help' || argument === '-h') {
			options.help = true;
			continue;
		}
		if (argument === '--yes' || argument === '-y') {
			options.yes = true;
			continue;
		}
		if (argument === '--dry-run') {
			options.dryRun = true;
			continue;
		}
		if (argument === '--no-install') {
			options.install = false;
			continue;
		}
		if (flag === '--db') {
			options.database = oneOf('--db', value(), databases);
			continue;
		}
		if (flag === '--storage') {
			options.storage = oneOf('--storage', value(), storages);
			continue;
		}
		if (flag === '--email') {
			options.email = oneOf('--email', value(), emails);
			continue;
		}

		if (argument === '--template' || argument === '-t') {
			const value = args[index + 1];
			if (!value || value.startsWith('-')) throw new Error(`${argument} requires a template name`);
			options.template = parseTemplate(value);
			index += 1;
			continue;
		}

		if (argument.startsWith('--template=')) {
			options.template = parseTemplate(argument.slice('--template='.length));
			continue;
		}

		if (argument.startsWith('-')) throw new Error(`Unknown option: ${argument}`);
		if (options.projectName) throw new Error(`Unexpected argument: ${argument}`);
		options.projectName = argument;
	}

	return options;
}

function isTemplateName(value: string): value is TemplateName {
	return Object.hasOwn(templates, value);
}

export function availableTemplates(): TemplateName[] {
	return Object.keys(templates).filter(isTemplateName).filter(isAvailable);
}

function parseTemplate(value: string): TemplateName {
	if (isTemplateName(value) && isAvailable(value)) return value;
	if (isTemplateName(value)) {
		throw new Error(
			`The ${value} template is in the experimental build only: pnpm create aphex@next`
		);
	}
	throw new Error(
		`Unknown template "${value}". Available templates: ${availableTemplates().join(', ')}`
	);
}
