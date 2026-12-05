import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
	BLOCK_HOOKS,
	PART_HOOKS,
	blockCssName,
	cssReferenceText,
	partCssName
} from './css-reference';
import { NODE_TYPES } from '../schemaTypes/layout/nodes';

/** Every Svelte and CSS file a site is drawn from. */
function themeSource(): string {
	const root = join(__dirname, '..');
	const files: string[] = [];
	const walk = (dir: string) => {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const path = join(dir, entry.name);
			if (entry.isDirectory()) walk(path);
			else if (/\.(svelte|css)$/.test(entry.name)) files.push(path);
		}
	};
	walk(join(root, 'themes'));
	walk(join(root, 'site'));
	// A site's own pages (a post's title) are drawn in routes/(site).
	walk(join(root, '..', 'routes', '(site)'));
	return files.map((file) => readFileSync(file, 'utf8')).join('\n');
}

describe('blockCssName', () => {
	it('drops "Block" and writes the rest in kebab case', () => {
		expect(blockCssName('hero')).toBe('hero');
		expect(blockCssName('formBlock')).toBe('form');
		expect(blockCssName('priceList')).toBe('price-list');
		expect(blockCssName('richText')).toBe('rich-text');
	});
});

describe('the documented selectors', () => {
	const source = themeSource();

	it('name classes the themes really draw', () => {
		const classes = [...PART_HOOKS, ...BLOCK_HOOKS]
			.flatMap((hook) => hook.selector.match(/\.[a-z][a-z0-9-]*/g) ?? [])
			.map((name) => name.slice(1));
		const used = new Set(
			[...source.matchAll(/class="([^"]*)"/g)].flatMap((match) => match[1].split(/[\s{}'?:]+/))
		);
		for (const name of classes) {
			expect(used.has(name), `.${name} on an element`).toBe(true);
			expect(source.includes(`.${name}`), `.${name} styled`).toBe(true);
		}
	});

	it('name attributes the block wrapper sets', () => {
		for (const attribute of ['data-block-type', 'data-variant', 'data-tone']) {
			expect(source).toContain(`${attribute}=`);
		}
	});

	it('read as one plain-text reference', () => {
		expect(cssReferenceText()).toContain('[data-block-type="faq"]');
		expect(cssReferenceText()).toContain('var(--accent)');
	});
});

describe('custom section parts', () => {
	it('names every part, as the editor calls it, and tells the AI', () => {
		for (const type of NODE_TYPES) expect(partCssName(type)).toMatch(/^[a-z][a-z-]*$/);
		expect(partCssName('compMarquee')).toBe('moving-row');
		expect(partCssName('compColumn')).toBe('column');
		expect(cssReferenceText()).toContain('[data-part="box"]');
		expect(cssReferenceText()).toContain('moving-row');
	});
});

describe('screen sizes', () => {
	it('tells the AI the widths the layouts change at', () => {
		expect(cssReferenceText()).toContain('@media (max-width: 760px)');
	});
});
