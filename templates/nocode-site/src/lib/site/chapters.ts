import { stegaClean } from '@aphexcms/visual-editing';

/**
 * A case study cut at its headings, for the project page layouts that put a
 * photograph after each part (Case study) or give each part its own band
 * (Section by section; an interior designer's rooms, an architect's stages).
 * The owner writes one case study as usual; its Heading lines are the cuts.
 */
export interface Chapter {
	/** For the page's index of parts: `#<id>`. */
	id: string;
	/** The heading's words, or '' for what comes before the first heading. */
	heading: string;
	/** The blocks of this part, its heading first. */
	blocks: unknown[];
}

type Block = { _type?: string; _key?: string; style?: string; children?: { text?: unknown }[] };

function textOf(block: Block): string {
	return Array.isArray(block.children)
		? block.children.map((child) => (typeof child.text === 'string' ? child.text : '')).join('')
		: '';
}

function slugOf(text: string): string {
	return stegaClean(text)
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
}

/** The body's parts, cut before every main heading (h2). Empty parts are dropped. */
export function chapters(body: unknown): Chapter[] {
	const blocks = (Array.isArray(body) ? body : []) as Block[];
	const out: Chapter[] = [];
	const used = new Set<string>();
	for (const block of blocks) {
		const isHeading =
			block?._type === 'block' && block.style === 'h2' && textOf(block).trim() !== '';
		if (isHeading || out.length === 0) {
			const heading = isHeading ? textOf(block).trim() : '';
			let id = slugOf(heading) || `part-${out.length + 1}`;
			for (let n = 2; used.has(id); n++) id = `${slugOf(heading) || 'part'}-${n}`;
			used.add(id);
			out.push({ id, heading, blocks: [] });
		}
		out[out.length - 1].blocks.push(block);
	}
	return out.filter((chapter) => chapter.blocks.length > 0);
}

/** The project page layouts (schemaTypes/project.ts). */
export const PROJECT_LAYOUTS = ['classic', 'photos', 'story', 'chapters', 'wall'] as const;
export type ProjectLayout = (typeof PROJECT_LAYOUTS)[number];

export function projectLayout(value: unknown): ProjectLayout {
	const clean = typeof value === 'string' ? stegaClean(value) : '';
	return (PROJECT_LAYOUTS as readonly string[]).includes(clean)
		? (clean as ProjectLayout)
		: 'classic';
}
