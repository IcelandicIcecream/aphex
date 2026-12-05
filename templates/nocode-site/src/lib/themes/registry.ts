import type { Component } from 'svelte';
import type { BlockType } from '$lib/site/types';
import { themeInfo } from './catalog';

import BaseHeader from './base/Header.svelte';
import BaseFooter from './base/Footer.svelte';
import Hero from './base/blocks/Hero.svelte';
import Features from './base/blocks/Features.svelte';
import MediaText from './base/blocks/MediaText.svelte';
import Stats from './base/blocks/Stats.svelte';
import Logos from './base/blocks/Logos.svelte';
import Testimonials from './base/blocks/Testimonials.svelte';
import Pricing from './base/blocks/Pricing.svelte';
import PriceList from './base/blocks/PriceList.svelte';
import Steps from './base/blocks/Steps.svelte';
import Team from './base/blocks/Team.svelte';
import Gallery from './base/blocks/Gallery.svelte';
import Embed from './base/blocks/Embed.svelte';
import Faq from './base/blocks/Faq.svelte';
import Contact from './base/blocks/Contact.svelte';
import Cta from './base/blocks/Cta.svelte';
import FormSection from './base/blocks/FormSection.svelte';
import RichTextBlock from './base/blocks/RichTextBlock.svelte';
import Composition from './base/blocks/Composition.svelte';
import Posts from './base/blocks/Posts.svelte';
import Divider from './base/blocks/Divider.svelte';
import Locations from './base/blocks/Locations.svelte';

/**
 * The components that draw each theme. A theme names only what it changes: any
 * block it doesn't draw falls back to the base theme's, so a new block works in
 * every theme the day it's added, and a new theme can start as CSS alone.
 */

// Each block component takes its own block type; the renderer picks by `_type`.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type BlockComponent = Component<{ block: any; index: number }>;

export interface ThemeComponents {
	/** Added to the site's root element, for the theme's stylesheet. */
	className: string;
	Header: Component;
	Footer: Component;
	blocks: Partial<Record<BlockType, BlockComponent>>;
}

const baseBlocks: Record<BlockType, BlockComponent> = {
	hero: Hero,
	features: Features,
	mediaText: MediaText,
	stats: Stats,
	logos: Logos,
	testimonials: Testimonials,
	pricing: Pricing,
	priceList: PriceList,
	steps: Steps,
	team: Team,
	gallery: Gallery,
	embed: Embed,
	faq: Faq,
	contact: Contact,
	cta: Cta,
	formBlock: FormSection,
	postsBlock: Posts,
	richText: RichTextBlock,
	composition: Composition,
	divider: Divider,
	locations: Locations
};

/** Component sets, by the `components` a theme's manifest names. */
const COMPONENTS: Record<string, ThemeComponents> = {
	base: { className: 'theme-base', Header: BaseHeader, Footer: BaseFooter, blocks: baseBlocks }
};

export function themeComponents(themeId: unknown): ThemeComponents {
	const info = themeInfo(themeId);
	const set = COMPONENTS[info.components] ?? COMPONENTS.base;
	return { ...set, className: `${set.className} theme-${info.id}` };
}

/** The component for a block in a theme, falling back to base; null for an unknown type. */
export function blockComponent(theme: ThemeComponents, type: string): BlockComponent | null {
	return theme.blocks[type as BlockType] ?? baseBlocks[type as BlockType] ?? null;
}
