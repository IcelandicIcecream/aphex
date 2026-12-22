import { definePlugin } from '@aphexcms/cms-core';
import StylePicker from './StylePicker.svelte';
import CssInput from './CssInput.svelte';
import PhotoOptions from './PhotoOptions.svelte';
import LinkPreviewInput from './LinkPreviewInput.svelte';

/**
 * The brand's own inputs in Site settings: the Style field (`input: 'site-preset'`)
 * as cards, each drawn in its style, and custom CSS (`input: 'site-css'`) with the
 * selectors it may use, a photo's options with a Reset, and a post's link card.
 */
export function brandPlugin() {
	return definePlugin({
		name: 'aphex-site-brand',
		version: '1.0.0',
		parts: [
			{ implements: 'aphex/field/component', input: 'site-preset', component: StylePicker },
			{ implements: 'aphex/field/component', input: 'site-css', component: CssInput },
			// One section's or container's CSS: the same box, listing only what's inside it.
			{ implements: 'aphex/field/component', input: 'element-css', component: CssInput },
			// A photo's options, folded to a line with a Reset (schemaTypes/fields/framing.ts).
			{ implements: 'aphex/field/component', input: 'photo-options', component: PhotoOptions },
			// A post's link card: paste a link, get its title, summary and picture (schemaTypes/post.ts).
			{ implements: 'aphex/field/component', input: 'link-preview', component: LinkPreviewInput }
		]
	});
}
