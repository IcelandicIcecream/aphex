/**
 * The next docs (`NEXT_PUBLIC_DOCS_CHANNEL=next`) describe the snapshot published under
 * npm's `next` tag, but the pages say `pnpm create aphex` and `pnpm add @aphexcms/…`,
 * which install `latest`. On that channel this rewrites the commands in code to name
 * `@next`; everywhere else it does nothing, so the same pages are right on both.
 */

interface Node {
	type: string;
	value?: string;
	children?: Node[];
}

const INSTALL = /\b(add|install|i)\b/;

export function toNextChannel(code: string): string {
	return code
		.split('\n')
		.map((line) => {
			let out = line
				.replace(/\b((?:pnpm|npm|yarn|bun) create aphex)(?:@latest)?(?![@\w-])/g, '$1@next')
				.replace(/\b((?:npx|pnpm dlx|bunx) create-aphex)(?:@latest)?(?![@\w-])/g, '$1@next');
			if (INSTALL.test(out)) {
				out = out.replace(/(@aphexcms\/[a-z0-9-]+)(?:@latest)?(?![@\w/-])/g, '$1@next');
			}
			return out;
		})
		.join('\n');
}

function walk(node: Node): void {
	if ((node.type === 'code' || node.type === 'inlineCode') && typeof node.value === 'string') {
		node.value = toNextChannel(node.value);
	}
	for (const child of node.children ?? []) walk(child);
}

export function remarkNextChannel() {
	const enabled = process.env.NEXT_PUBLIC_DOCS_CHANNEL === 'next';
	return (tree: Node, file: { path?: string }) => {
		// The contributing guide is about the repo itself, where the bare commands are right.
		if (!enabled || file.path?.endsWith('contributing.mdx')) return;
		walk(tree);
	};
}
