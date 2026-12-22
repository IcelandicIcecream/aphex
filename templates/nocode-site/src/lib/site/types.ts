import type { FormFieldValue } from '@aphexcms/plugin-forms';
import type { ImageValue } from '@aphexcms/cms-core/image';
import type { FramingValue } from './framing';
import type { Page, Post, PortableTextBlock, SiteSettings } from '$lib/generated-types';

/**
 * Block and settings shapes as the renderer sees them: the generated types (run
 * `pnpm generate:types` after a schema change) plus what `resolveContent` adds.
 *
 * - every link (an object with `linkType`) gets `_href`, and `_label` falling back
 *   to the linked page's title;
 * - every form reference (`form`) gets `_form`, the published form cut down to
 *   what a visitor may see;
 * - every Latest posts block gets `_posts`, the posts it shows, as cards.
 *
 * Every authored field stays optional: a block is whatever an editor, a template
 * or an API call left in it, and a theme draws any subset of it without failing.
 */

export interface LinkExtras {
	/** Where it goes, or undefined when the target is missing or unsafe. */
	_href?: string;
	/** The label, or the linked page's title when there's no label. */
	_label?: string;
}

/** A published `form` (plugin-forms), without its notification settings. */
export interface PublicForm {
	id: string;
	/** The published hash, which a submission must quote back. */
	version: string;
	title?: string;
	fields: FormFieldValue[];
	submitButtonLabel?: string;
	confirmationType?: 'message' | 'redirect';
	confirmationMessage?: PortableTextBlock[];
	redirectUrl?: string;
}

/** `T` after `resolveContent`, recursively. */
export type Resolved<T> = T extends (infer U)[]
	? Resolved<U>[]
	: T extends object
		? { [K in keyof T]: Resolved<T[K]> } & ('linkType' extends keyof T ? LinkExtras : unknown) &
				('form' extends keyof T ? { _form?: PublicForm | null } : unknown)
		: T;

export type Block = Resolved<NonNullable<Page['blocks']>[number]>;
export type BlockType = Block['_type'];
export type BlockOf<K extends BlockType> = Extract<Block, { _type: K }>;

export type HeroBlock = BlockOf<'hero'>;
export type FeaturesBlock = BlockOf<'features'>;
export type StatsBlock = BlockOf<'stats'>;
export type LogosBlock = BlockOf<'logos'>;
export type StepsBlock = BlockOf<'steps'>;
export type CtaBlock = BlockOf<'cta'>;
export type RichTextBlock = BlockOf<'richText'>;
export type MediaTextBlock = BlockOf<'mediaText'>;
export type GalleryBlock = BlockOf<'gallery'>;
export type EmbedBlock = BlockOf<'embed'>;
export type FaqBlock = BlockOf<'faq'>;
export type TestimonialsBlock = BlockOf<'testimonials'>;
export type TeamBlock = BlockOf<'team'>;
export type PricingBlock = BlockOf<'pricing'>;
export type PriceListBlock = BlockOf<'priceList'>;
export type ContactBlock = BlockOf<'contact'>;
export type FormBlock = BlockOf<'formBlock'>;
export type CompositionBlock = BlockOf<'composition'>;
export type DividerBlock = BlockOf<'divider'>;
export type LocationsBlock = BlockOf<'locations'>;

type Item<T> = NonNullable<T> extends readonly (infer U)[] ? U : never;

export type Link = Item<HeroBlock['links']>;
export type FeatureItem = Item<FeaturesBlock['items']>;
export type Testimonial = Item<TestimonialsBlock['items']>;
export type Plan = Item<PricingBlock['plans']>;
export type Rating = NonNullable<HeroBlock['rating']>;

/** A post category (src/lib/schemaTypes/post.ts). */
export interface PostCategory {
	id: string;
	slug: string;
	title: string;
	description?: string;
}

/** Who wrote a post: its author profile (postAuthor). */
export interface PostAuthor {
	id: string;
	name: string;
	photo?: ImageValue;
	role?: string;
	bio?: string;
}

/** A post on a list: everything but its body, its category resolved. */
/** A post a dropdown shows beside its links ("Beside the links: Latest posts"). */
export interface NavPost {
	id: string;
	title: string;
	href: string;
	image?: ImageValue | null;
	framing?: FramingValue | null;
}

export interface PostCard {
	id: string;
	slug: string;
	title: string;
	excerpt?: string;
	cover?: ImageValue;
	coverFraming?: FramingValue | null;
	/** `YYYY-MM-DD`. */
	date?: string;
	/** Who wrote it: their profile's name. */
	author?: string;
	/** Minutes to read it, from its body (the card never carries the body itself). */
	minutes?: number;
	category: PostCategory | null;
}

/** A post as its own page draws it. */
export type SitePost = Resolved<Omit<Post, '_meta'>>;
export type PostBodyItem = Item<SitePost['body']>;

export type PostsBlock = BlockOf<'postsBlock'> & {
	_posts?: PostCard[];
	_category?: PostCategory | null;
};

/** Site settings as the renderer sees them. */
export type SiteFrame = Resolved<Omit<SiteSettings, 'id' | '_meta'>>;
export type NavItem = Item<SiteFrame['navItems']>;
export type OpeningHoursRow = Item<SiteFrame['openingHours']>;

/** A page the preview of Site settings can show (PreviewPages.svelte). */
export interface PreviewPage {
	title: string;
	path: string;
}
