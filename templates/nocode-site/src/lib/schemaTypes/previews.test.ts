import { describe, expect, it } from 'vitest';
import { blockInsertMenu, nodeInsertMenu } from './insert-menus';
import { blockPreview, nodePreview } from './previews';
import { render } from 'svelte/server';
import { HERO_LAYOUTS } from './pictures/layouts';
import { picture } from './pictures';

/** Every picture in the admin draws: a slip in the shared pen fails here, not as a 500 on every page. */
describe('admin pictures', () => {
	it('every block and part in the insert menus has a thumbnail', () => {
		for (const name of blockInsertMenu.groups!.flatMap((g) => g.of!))
			expect(blockPreview(name), name).toMatch(/^data:image\/svg\+xml,/);
		for (const name of nodeInsertMenu.groups!.flatMap((g) => g.of!))
			expect(nodePreview(name), name).toMatch(/^data:image\/svg\+xml,/);
	});

	it('every hero layout has a drawing in currentColor', () => {
		for (const [name, body] of Object.entries(HERO_LAYOUTS))
			expect(body, name).toContain('fill="currentColor"');
	});

	it('a layout picture renders as an inline drawing, with the class core gives it', () => {
		const { body } = render(picture(HERO_LAYOUTS.split), { props: { class: 'size-full' } });
		expect(body).toMatch(/<svg class="size-full" viewBox="0 0 160 120"/);
		expect(body).toContain('fill="currentColor"');
	});
});
