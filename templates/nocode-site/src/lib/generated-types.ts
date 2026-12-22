/**
 * Generated types for Aphex CMS
 * This file is auto-generated - DO NOT EDIT manually
 */
import type {
	CollectionAPI,
	SingletonCollection,
	ImageValue,
	FileValue
} from '@aphexcms/cms-core/server';
import type { ObjectTypeField } from '@aphexcms/cms-core';

/**
 * A reference to another document, stored as `{ _type: 'reference', _ref }`
 * inside arrays. At depth=0 (default) this is the raw shape; at depth=1 the
 * field is replaced with the target document — see the `*Resolved` variants.
 */
export interface Reference<T = unknown> {
	_type: 'reference';
	_ref: string;
	_key?: string;
	/** Phantom — present only in the type, used for inferring the target. */
	__targetType?: T;
}

export interface PortableTextBlock {
	_type: 'block';
	_key: string;
	style?: string;
	children: Array<{
		_type: 'span';
		_key: string;
		text: string;
		marks?: string[];
	}>;
	markDefs?: Array<{
		_type: string;
		_key: string;
		[key: string]: unknown;
	}>;
	listItem?: string;
	level?: number;
}

// ============================================================================
// Block Content Types (custom blocks, inline objects, annotations)
// ============================================================================

export interface PostImageBlock {
	_type: 'postImage';
	_key: string;
	image: ImageValue;
	alt?: string;
	caption?: string;
	size?: 'text' | 'wide';
	framing?: {
		fit?: 'fill' | 'whole';
		backing?: 'frame' | 'none';
		focus?:
			| 'top left'
			| 'top'
			| 'top right'
			| 'left'
			| 'center'
			| 'right'
			| 'bottom left'
			| 'bottom'
			| 'bottom right';
		zoom?: number;
		ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
		corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
		tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
	};
}

export interface PostGalleryBlock {
	_type: 'postGallery';
	_key: string;
	images: {
		_type: 'postGalleryImage';
		_key?: string;
		image: ImageValue;
		alt?: string;
		framing?: {
			fit?: 'fill' | 'whole';
			backing?: 'frame' | 'none';
			focus?:
				| 'top left'
				| 'top'
				| 'top right'
				| 'left'
				| 'center'
				| 'right'
				| 'bottom left'
				| 'bottom'
				| 'bottom right';
			zoom?: number;
			tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
		};
	}[];
	layout?: 'rows' | 'grid' | 'masonry' | 'slideshow';
	size?: 'text' | 'wide';
	caption?: string;
}

export interface PostEmbedBlock {
	_type: 'postEmbed';
	_key: string;
	url: string;
	caption?: string;
}

export interface PostBookmarkBlock {
	_type: 'postBookmark';
	_key: string;
	link?: {
		url?: string;
		title?: string;
		description?: string;
		publisher?: string;
		thumbnail?: string;
		icon?: string;
	};
}

export interface PostButtonBlock {
	_type: 'postButton';
	_key: string;
	linkType?: 'page' | 'post' | 'blog' | 'custom';
	label?: string;
	page?: Reference<unknown>;
	post?: Reference<unknown>;
	url?: string;
	newTab?: boolean;
	appearance?: 'primary' | 'secondary' | 'link';
}

export interface PostCalloutBlock {
	_type: 'postCallout';
	_key: string;
	symbol?: {
		name?: string;
		weight?: 'regular' | 'bold' | 'fill' | 'duotone' | 'light' | 'thin';
		path?: string;
		shade?: string;
	};
	title?: string;
	text: string;
	tone?: 'tint' | 'line';
}

export interface PostCodeBlock {
	_type: 'postCode';
	_key: string;
	code: string;
	language?: string;
}

export interface PostDividerBlock {
	_type: 'postDivider';
	_key: string;
	style?: 'line' | 'dots' | 'space';
}

export interface LinkAnnotation {
	_type: 'link';
	_key: string;
	linkType?: 'custom' | 'page' | 'post' | 'blog';
	page?: Reference<unknown>;
	post?: Reference<unknown>;
	href?: string;
	blank?: boolean;
}

export interface PostBodyTypes {
	postImage: PostImageBlock;
	postGallery: PostGalleryBlock;
	postEmbed: PostEmbedBlock;
	postBookmark: PostBookmarkBlock;
	postButton: PostButtonBlock;
	postCallout: PostCalloutBlock;
	postCode: PostCodeBlock;
	postDivider: PostDividerBlock;
	link: LinkAnnotation;
}

export interface CompTextContentTypes {
	link: LinkAnnotation;
}

// ============================================================================
// Object Types (nested in documents)
// ============================================================================

export interface PostImage {
	/** Object type discriminator */
	_type?: string;
	image: ImageValue;
	/**
	 * For people who can’t see it, and for Google.
	 */
	alt?: string;
	caption?: string;
	size?: 'text' | 'wide';
	/**
	 * Crop, zoom, shape and colour for this photo.
	 */
	framing?: {
		fit?: 'fill' | 'whole';
		backing?: 'frame' | 'none';
		focus?:
			| 'top left'
			| 'top'
			| 'top right'
			| 'left'
			| 'center'
			| 'right'
			| 'bottom left'
			| 'bottom'
			| 'bottom right';
		zoom?: number;
		ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
		corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
		tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
	};
}

export interface PostGallery {
	/** Object type discriminator */
	_type?: string;
	images: {
		_type: 'postGalleryImage';
		_key?: string;
		image: ImageValue;
		alt?: string;
		framing?: {
			fit?: 'fill' | 'whole';
			backing?: 'frame' | 'none';
			focus?:
				| 'top left'
				| 'top'
				| 'top right'
				| 'left'
				| 'center'
				| 'right'
				| 'bottom left'
				| 'bottom'
				| 'bottom right';
			zoom?: number;
			tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
		};
	}[];
	layout?: 'rows' | 'grid' | 'masonry' | 'slideshow';
	size?: 'text' | 'wide';
	caption?: string;
}

export interface PostEmbed {
	/** Object type discriminator */
	_type?: string;
	url: string;
	caption?: string;
}

export interface PostBookmark {
	/** Object type discriminator */
	_type?: string;
	link?: {
		url?: string;
		title?: string;
		description?: string;
		publisher?: string;
		thumbnail?: string;
		icon?: string;
	};
}

export interface PostButton {
	/** Object type discriminator */
	_type?: string;
	linkType?: 'page' | 'post' | 'blog' | 'custom';
	/**
	 * The text people click. Defaults to the page’s or post’s title.
	 */
	label?: string;
	page?: Reference<Page>;
	post?: Reference<Post>;
	/**
	 * https://…, a path like /about, #section, tel: or mailto:
	 */
	url?: string;
	newTab?: boolean;
	appearance?: 'primary' | 'secondary' | 'link';
}

export interface PostCallout {
	/** Object type discriminator */
	_type?: string;
	/**
	 * Optional. Search by what it shows: lightbulb, warning, calendar.
	 */
	symbol?: {
		name?: string;
		weight?: 'regular' | 'bold' | 'fill' | 'duotone' | 'light' | 'thin';
		path?: string;
		shade?: string;
	};
	title?: string;
	text: string;
	tone?: 'tint' | 'line';
}

export interface PostCode {
	/** Object type discriminator */
	_type?: string;
	code: string;
	/**
	 * Optional. Shown above the code: JavaScript, Terminal, HTML.
	 */
	language?: string;
}

export interface PostDivider {
	/** Object type discriminator */
	_type?: string;
	style?: 'line' | 'dots' | 'space';
}

export interface CompStack {
	/** Object type discriminator */
	_type?: string;
	children?: Array<
		| (CompStack & { _type: 'compStack'; _key?: string })
		| (CompGrid & { _type: 'compGrid'; _key?: string })
		| (CompBox & { _type: 'compBox'; _key?: string })
		| (CompTabs & { _type: 'compTabs'; _key?: string })
		| (CompAccordion & { _type: 'compAccordion'; _key?: string })
		| (CompCarousel & { _type: 'compCarousel'; _key?: string })
		| (CompMarquee & { _type: 'compMarquee'; _key?: string })
		| (CompLabel & { _type: 'compLabel'; _key?: string })
		| (CompHeading & { _type: 'compHeading'; _key?: string })
		| (CompText & { _type: 'compText'; _key?: string })
		| (CompImage & { _type: 'compImage'; _key?: string })
		| (CompPosts & { _type: 'compPosts'; _key?: string })
		| (CompIcon & { _type: 'compIcon'; _key?: string })
		| (CompDivider & { _type: 'compDivider'; _key?: string })
		| (CompTable & { _type: 'compTable'; _key?: string })
		| (CompForm & { _type: 'compForm'; _key?: string })
		| (CompMap & { _type: 'compMap'; _key?: string })
		| (CompVideo & { _type: 'compVideo'; _key?: string })
		| (CompEmbed & { _type: 'compEmbed'; _key?: string })
		| (CompButtons & { _type: 'compButtons'; _key?: string })
		| (CompList & { _type: 'compList'; _key?: string })
		| (CompStat & { _type: 'compStat'; _key?: string })
		| (CompQuote & { _type: 'compQuote'; _key?: string })
		| (CompRating & { _type: 'compRating'; _key?: string })
		| (CompShape & { _type: 'compShape'; _key?: string })
		| (CompLogos & { _type: 'compLogos'; _key?: string })
		| (CompCode & { _type: 'compCode'; _key?: string })
		| (CompSpace & { _type: 'compSpace'; _key?: string })
	>;
	direction?: 'column' | 'row';
	wrap?: boolean;
	stackOnPhones?: boolean;
	gap?: 'none' | 'xs' | 's' | 'm' | 'l' | 'xl';
	align?: 'stretch' | 'start' | 'center' | 'end' | 'baseline';
	justify?: 'start' | 'center' | 'end' | 'between';
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompGrid {
	/** Object type discriminator */
	_type?: string;
	children?: Array<
		| (CompStack & { _type: 'compStack'; _key?: string })
		| (CompGrid & { _type: 'compGrid'; _key?: string })
		| (CompBox & { _type: 'compBox'; _key?: string })
		| (CompTabs & { _type: 'compTabs'; _key?: string })
		| (CompAccordion & { _type: 'compAccordion'; _key?: string })
		| (CompCarousel & { _type: 'compCarousel'; _key?: string })
		| (CompMarquee & { _type: 'compMarquee'; _key?: string })
		| (CompLabel & { _type: 'compLabel'; _key?: string })
		| (CompHeading & { _type: 'compHeading'; _key?: string })
		| (CompText & { _type: 'compText'; _key?: string })
		| (CompImage & { _type: 'compImage'; _key?: string })
		| (CompPosts & { _type: 'compPosts'; _key?: string })
		| (CompIcon & { _type: 'compIcon'; _key?: string })
		| (CompDivider & { _type: 'compDivider'; _key?: string })
		| (CompTable & { _type: 'compTable'; _key?: string })
		| (CompForm & { _type: 'compForm'; _key?: string })
		| (CompMap & { _type: 'compMap'; _key?: string })
		| (CompVideo & { _type: 'compVideo'; _key?: string })
		| (CompEmbed & { _type: 'compEmbed'; _key?: string })
		| (CompButtons & { _type: 'compButtons'; _key?: string })
		| (CompList & { _type: 'compList'; _key?: string })
		| (CompStat & { _type: 'compStat'; _key?: string })
		| (CompQuote & { _type: 'compQuote'; _key?: string })
		| (CompRating & { _type: 'compRating'; _key?: string })
		| (CompShape & { _type: 'compShape'; _key?: string })
		| (CompLogos & { _type: 'compLogos'; _key?: string })
		| (CompCode & { _type: 'compCode'; _key?: string })
		| (CompSpace & { _type: 'compSpace'; _key?: string })
	>;
	columns?: number;
	/**
	 * Empty: two, or fewer if there are fewer.
	 */
	columnsTablet?: number;
	columnsPhone?: number;
	flow?: 'rows' | 'masonry';
	gap?: 'none' | 'xs' | 's' | 'm' | 'l' | 'xl';
	align?: 'stretch' | 'start' | 'center' | 'end';
	/**
	 * Drawn as the brand draws lines.
	 */
	dividers?: boolean;
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompBox {
	/** Object type discriminator */
	_type?: string;
	children?: Array<
		| (CompStack & { _type: 'compStack'; _key?: string })
		| (CompGrid & { _type: 'compGrid'; _key?: string })
		| (CompBox & { _type: 'compBox'; _key?: string })
		| (CompTabs & { _type: 'compTabs'; _key?: string })
		| (CompAccordion & { _type: 'compAccordion'; _key?: string })
		| (CompCarousel & { _type: 'compCarousel'; _key?: string })
		| (CompMarquee & { _type: 'compMarquee'; _key?: string })
		| (CompLabel & { _type: 'compLabel'; _key?: string })
		| (CompHeading & { _type: 'compHeading'; _key?: string })
		| (CompText & { _type: 'compText'; _key?: string })
		| (CompImage & { _type: 'compImage'; _key?: string })
		| (CompPosts & { _type: 'compPosts'; _key?: string })
		| (CompIcon & { _type: 'compIcon'; _key?: string })
		| (CompDivider & { _type: 'compDivider'; _key?: string })
		| (CompTable & { _type: 'compTable'; _key?: string })
		| (CompForm & { _type: 'compForm'; _key?: string })
		| (CompMap & { _type: 'compMap'; _key?: string })
		| (CompVideo & { _type: 'compVideo'; _key?: string })
		| (CompEmbed & { _type: 'compEmbed'; _key?: string })
		| (CompButtons & { _type: 'compButtons'; _key?: string })
		| (CompList & { _type: 'compList'; _key?: string })
		| (CompStat & { _type: 'compStat'; _key?: string })
		| (CompQuote & { _type: 'compQuote'; _key?: string })
		| (CompRating & { _type: 'compRating'; _key?: string })
		| (CompShape & { _type: 'compShape'; _key?: string })
		| (CompLogos & { _type: 'compLogos'; _key?: string })
		| (CompCode & { _type: 'compCode'; _key?: string })
		| (CompSpace & { _type: 'compSpace'; _key?: string })
	>;
	/**
	 * A badge on a photo’s corner, words over a picture. The first thing is the base; to lay several things over it, put them in a Stack. What comes later sits in front.
	 */
	over?: 'none' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center' | 'bottom';
	gap?: 'none' | 'xs' | 's' | 'm' | 'l' | 'xl';
	align?: 'start' | 'center' | 'end' | 'between';
	/**
	 * A photo first in the box runs to its edges, above the padding.
	 */
	bleed?: boolean;
	link?: {
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Reference<Page>;
		post?: Reference<Post>;
		url?: string;
		newTab?: boolean;
	};
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompTabs {
	/** Object type discriminator */
	_type?: string;
	items?: {
		_type: 'compPanel';
		_key?: string;
		title: string;
		icon?: ImageValue;
		summary?: string;
		links?: {
			_type: 'linkItem';
			_key?: string;
			linkType?: 'page' | 'post' | 'blog' | 'custom';
			label?: string;
			page?: Reference<Page>;
			post?: Reference<Post>;
			url?: string;
			newTab?: boolean;
		}[];
		children?: Array<
			| (CompStack & { _type: 'compStack'; _key?: string })
			| (CompGrid & { _type: 'compGrid'; _key?: string })
			| (CompBox & { _type: 'compBox'; _key?: string })
			| (CompTabs & { _type: 'compTabs'; _key?: string })
			| (CompAccordion & { _type: 'compAccordion'; _key?: string })
			| (CompCarousel & { _type: 'compCarousel'; _key?: string })
			| (CompMarquee & { _type: 'compMarquee'; _key?: string })
			| (CompLabel & { _type: 'compLabel'; _key?: string })
			| (CompHeading & { _type: 'compHeading'; _key?: string })
			| (CompText & { _type: 'compText'; _key?: string })
			| (CompImage & { _type: 'compImage'; _key?: string })
			| (CompPosts & { _type: 'compPosts'; _key?: string })
			| (CompIcon & { _type: 'compIcon'; _key?: string })
			| (CompDivider & { _type: 'compDivider'; _key?: string })
			| (CompTable & { _type: 'compTable'; _key?: string })
			| (CompForm & { _type: 'compForm'; _key?: string })
			| (CompMap & { _type: 'compMap'; _key?: string })
			| (CompVideo & { _type: 'compVideo'; _key?: string })
			| (CompEmbed & { _type: 'compEmbed'; _key?: string })
			| (CompButtons & { _type: 'compButtons'; _key?: string })
			| (CompList & { _type: 'compList'; _key?: string })
			| (CompStat & { _type: 'compStat'; _key?: string })
			| (CompQuote & { _type: 'compQuote'; _key?: string })
			| (CompRating & { _type: 'compRating'; _key?: string })
			| (CompShape & { _type: 'compShape'; _key?: string })
			| (CompLogos & { _type: 'compLogos'; _key?: string })
			| (CompCode & { _type: 'compCode'; _key?: string })
			| (CompSpace & { _type: 'compSpace'; _key?: string })
		>;
	}[];
	placement?: 'top' | 'side';
	look?: 'pill' | 'outline' | 'underline' | 'bar';
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompAccordion {
	/** Object type discriminator */
	_type?: string;
	items?: {
		_type: 'compPanel';
		_key?: string;
		title: string;
		icon?: ImageValue;
		summary?: string;
		links?: {
			_type: 'linkItem';
			_key?: string;
			linkType?: 'page' | 'post' | 'blog' | 'custom';
			label?: string;
			page?: Reference<Page>;
			post?: Reference<Post>;
			url?: string;
			newTab?: boolean;
		}[];
		children?: Array<
			| (CompStack & { _type: 'compStack'; _key?: string })
			| (CompGrid & { _type: 'compGrid'; _key?: string })
			| (CompBox & { _type: 'compBox'; _key?: string })
			| (CompTabs & { _type: 'compTabs'; _key?: string })
			| (CompAccordion & { _type: 'compAccordion'; _key?: string })
			| (CompCarousel & { _type: 'compCarousel'; _key?: string })
			| (CompMarquee & { _type: 'compMarquee'; _key?: string })
			| (CompLabel & { _type: 'compLabel'; _key?: string })
			| (CompHeading & { _type: 'compHeading'; _key?: string })
			| (CompText & { _type: 'compText'; _key?: string })
			| (CompImage & { _type: 'compImage'; _key?: string })
			| (CompPosts & { _type: 'compPosts'; _key?: string })
			| (CompIcon & { _type: 'compIcon'; _key?: string })
			| (CompDivider & { _type: 'compDivider'; _key?: string })
			| (CompTable & { _type: 'compTable'; _key?: string })
			| (CompForm & { _type: 'compForm'; _key?: string })
			| (CompMap & { _type: 'compMap'; _key?: string })
			| (CompVideo & { _type: 'compVideo'; _key?: string })
			| (CompEmbed & { _type: 'compEmbed'; _key?: string })
			| (CompButtons & { _type: 'compButtons'; _key?: string })
			| (CompList & { _type: 'compList'; _key?: string })
			| (CompStat & { _type: 'compStat'; _key?: string })
			| (CompQuote & { _type: 'compQuote'; _key?: string })
			| (CompRating & { _type: 'compRating'; _key?: string })
			| (CompShape & { _type: 'compShape'; _key?: string })
			| (CompLogos & { _type: 'compLogos'; _key?: string })
			| (CompCode & { _type: 'compCode'; _key?: string })
			| (CompSpace & { _type: 'compSpace'; _key?: string })
		>;
	}[];
	firstOpen?: boolean;
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompCarousel {
	/** Object type discriminator */
	_type?: string;
	children?: Array<
		| (CompStack & { _type: 'compStack'; _key?: string })
		| (CompGrid & { _type: 'compGrid'; _key?: string })
		| (CompBox & { _type: 'compBox'; _key?: string })
		| (CompTabs & { _type: 'compTabs'; _key?: string })
		| (CompAccordion & { _type: 'compAccordion'; _key?: string })
		| (CompCarousel & { _type: 'compCarousel'; _key?: string })
		| (CompMarquee & { _type: 'compMarquee'; _key?: string })
		| (CompLabel & { _type: 'compLabel'; _key?: string })
		| (CompHeading & { _type: 'compHeading'; _key?: string })
		| (CompText & { _type: 'compText'; _key?: string })
		| (CompImage & { _type: 'compImage'; _key?: string })
		| (CompPosts & { _type: 'compPosts'; _key?: string })
		| (CompIcon & { _type: 'compIcon'; _key?: string })
		| (CompDivider & { _type: 'compDivider'; _key?: string })
		| (CompTable & { _type: 'compTable'; _key?: string })
		| (CompForm & { _type: 'compForm'; _key?: string })
		| (CompMap & { _type: 'compMap'; _key?: string })
		| (CompVideo & { _type: 'compVideo'; _key?: string })
		| (CompEmbed & { _type: 'compEmbed'; _key?: string })
		| (CompButtons & { _type: 'compButtons'; _key?: string })
		| (CompList & { _type: 'compList'; _key?: string })
		| (CompStat & { _type: 'compStat'; _key?: string })
		| (CompQuote & { _type: 'compQuote'; _key?: string })
		| (CompRating & { _type: 'compRating'; _key?: string })
		| (CompShape & { _type: 'compShape'; _key?: string })
		| (CompLogos & { _type: 'compLogos'; _key?: string })
		| (CompCode & { _type: 'compCode'; _key?: string })
		| (CompSpace & { _type: 'compSpace'; _key?: string })
	>;
	perView?: number;
	perViewPhone?: number;
	gap?: 'none' | 'xs' | 's' | 'm' | 'l' | 'xl';
	arrows?: boolean;
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompMarquee {
	/** Object type discriminator */
	_type?: string;
	children?: Array<
		| (CompStack & { _type: 'compStack'; _key?: string })
		| (CompGrid & { _type: 'compGrid'; _key?: string })
		| (CompBox & { _type: 'compBox'; _key?: string })
		| (CompTabs & { _type: 'compTabs'; _key?: string })
		| (CompAccordion & { _type: 'compAccordion'; _key?: string })
		| (CompCarousel & { _type: 'compCarousel'; _key?: string })
		| (CompMarquee & { _type: 'compMarquee'; _key?: string })
		| (CompLabel & { _type: 'compLabel'; _key?: string })
		| (CompHeading & { _type: 'compHeading'; _key?: string })
		| (CompText & { _type: 'compText'; _key?: string })
		| (CompImage & { _type: 'compImage'; _key?: string })
		| (CompPosts & { _type: 'compPosts'; _key?: string })
		| (CompIcon & { _type: 'compIcon'; _key?: string })
		| (CompDivider & { _type: 'compDivider'; _key?: string })
		| (CompTable & { _type: 'compTable'; _key?: string })
		| (CompForm & { _type: 'compForm'; _key?: string })
		| (CompMap & { _type: 'compMap'; _key?: string })
		| (CompVideo & { _type: 'compVideo'; _key?: string })
		| (CompEmbed & { _type: 'compEmbed'; _key?: string })
		| (CompButtons & { _type: 'compButtons'; _key?: string })
		| (CompList & { _type: 'compList'; _key?: string })
		| (CompStat & { _type: 'compStat'; _key?: string })
		| (CompQuote & { _type: 'compQuote'; _key?: string })
		| (CompRating & { _type: 'compRating'; _key?: string })
		| (CompShape & { _type: 'compShape'; _key?: string })
		| (CompLogos & { _type: 'compLogos'; _key?: string })
		| (CompCode & { _type: 'compCode'; _key?: string })
		| (CompSpace & { _type: 'compSpace'; _key?: string })
	>;
	direction?: 'left' | 'right';
	speed?: 'slow' | 'normal' | 'fast';
	gap?: 'none' | 'xs' | 's' | 'm' | 'l' | 'xl';
	fade?: boolean;
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompLabel {
	/** Object type discriminator */
	_type?: string;
	text: string;
	look?: 'plain' | 'chip';
}

export interface CompHeading {
	/** Object type discriminator */
	_type?: string;
	/**
	 * Put *asterisks* around words to set them in the accent.
	 */
	text: string;
	size?: 's' | 'm' | 'l' | 'xl' | 'display' | 'giant';
	outline?: boolean;
	color?: 'ink' | 'accent' | 'accent2' | 'muted';
	italic?: boolean;
	/**
	 * In rem: 1 is body text, 4 a large heading. Shrinks on small screens so it still fits. Empty: the size above.
	 */
	exactSize?: number;
	/**
	 * Degrees, −12 to 12. For posters and collage; keep it to one or two things.
	 */
	rotate?: number;
}

export interface CompText {
	/** Object type discriminator */
	_type?: string;
	content?: PortableTextBlock[];
	/**
	 * Text written before Text took bold and links. Copy it into Text above, then clear this.
	 */
	text?: string;
	size?: 'small' | 'normal' | 'large';
	color?: 'ink' | 'accent' | 'accent2' | 'muted';
	/**
	 * In rem: 1 is body text, 4 a large heading. Shrinks on small screens so it still fits. Empty: the size above.
	 */
	exactSize?: number;
}

export interface CompImage {
	/** Object type discriminator */
	_type?: string;
	image: ImageValue;
	ratio?: '4 / 5' | '3 / 4' | '1 / 1' | '4 / 3' | '16 / 9' | '21 / 9' | 'auto';
	shape?: 'brand' | 'square' | 'round' | 'arch' | 'circle' | 'none';
	/**
	 * Crop, zoom, shape and colour for this photo.
	 */
	framing?: {
		fit?: 'fill' | 'whole';
		backing?: 'frame' | 'none';
		focus?:
			| 'top left'
			| 'top'
			| 'top right'
			| 'left'
			| 'center'
			| 'right'
			| 'bottom left'
			| 'bottom'
			| 'bottom right';
		zoom?: number;
		tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
	};
	/**
	 * Caps the height, for icons and small art. Empty: no cap.
	 */
	maxHeight?: number;
	/**
	 * Degrees, −12 to 12. For posters and collage; keep it to one or two things.
	 */
	rotate?: number;
}

export interface CompPosts {
	/** Object type discriminator */
	_type?: string;
	source?: 'latest' | 'category' | 'picked';
	category?: Reference<PostCategory>;
	posts?: Reference<Post>[];
	count?: number;
	look?: 'cards' | 'list';
	columns?: number;
}

export interface CompIcon {
	/** Object type discriminator */
	_type?: string;
	/**
	 * Search by what it shows: coffee, scissors, map pin. Takes the place of the emoji.
	 */
	symbol?: {
		name?: string;
		weight?: 'regular' | 'bold' | 'fill' | 'duotone' | 'light' | 'thin';
		path?: string;
		shade?: string;
	};
	/**
	 * Your own icon, best as an SVG or a PNG with a see-through background. Shown instead of the icon above.
	 */
	iconImage?: ImageValue;
	size?: 's' | 'm' | 'l' | 'xl';
	tile?: boolean;
}

export interface CompDivider {
	/** Object type discriminator */
	_type?: string;
	line?: 'solid' | 'dashed' | 'dotted' | 'thick';
	length?: 'full' | 'short';
	color?: 'ink' | 'accent' | 'accent2' | 'muted';
	size?: 's' | 'm' | 'l';
}

export interface CompTable {
	/** Object type discriminator */
	_type?: string;
	/**
	 * Each row its cells, left to right.
	 */
	rows?: {
		_type: 'compTableRow';
		_key?: string;
		cells?: string[];
	}[];
	header?: boolean;
	/**
	 * Every other row shaded, for long tables.
	 */
	striped?: boolean;
}

export interface CompForm {
	/** Object type discriminator */
	_type?: string;
	form: Reference<Form>;
	/**
	 * Fields side by side where they fit, for a short form like an email sign-up.
	 */
	compact?: boolean;
}

export interface CompMap {
	/** Object type discriminator */
	_type?: string;
	/**
	 * Empty: the address in Site settings, under Business. The map is Google’s, loaded when someone scrolls to it.
	 */
	address?: string;
	aspect?: 'video' | 'square' | 'tall';
}

export interface CompVideo {
	/** Object type discriminator */
	_type?: string;
	/**
	 * MP4 or WebM, a few seconds long and under a few MB. It plays without sound and with no controls.
	 */
	video: FileValue;
	/**
	 * Optional, and recommended. Shown while it loads and to visitors who turn motion off.
	 */
	poster?: ImageValue;
	ratio?: '4 / 5' | '1 / 1' | '4 / 3' | '16 / 9' | '21 / 9';
	shape?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
	/**
	 * Degrees, −12 to 12. For posters and collage; keep it to one or two things.
	 */
	rotate?: number;
}

export interface CompEmbed {
	/** Object type discriminator */
	_type?: string;
	/**
	 * Paste the link from YouTube, Vimeo, Loom, TikTok, Instagram, Google Maps, Google Forms, Typeform, Tally, Calendly, Cal.com, Spotify or SoundCloud. For Instagram or TikTok, one post’s link. Need another? Ask for it with Report a bug, at the foot of the sidebar.
	 */
	url: string;
	/**
	 * Fits the link: tall for forms, booking pages and posts, square for Spotify, wide for videos and maps.
	 */
	aspect?: 'auto' | 'video' | 'square' | 'tall';
}

export interface CompButtons {
	/** Object type discriminator */
	_type?: string;
	links?: {
		_type: 'linkItem';
		_key?: string;
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Reference<Page>;
		post?: Reference<Post>;
		url?: string;
		newTab?: boolean;
		appearance?: 'primary' | 'secondary' | 'link';
	}[];
}

export interface CompList {
	/** Object type discriminator */
	_type?: string;
	items?: string[];
	marker?: 'dash' | 'check' | 'number' | 'arrow' | 'none';
}

export interface CompStat {
	/** Object type discriminator */
	_type?: string;
	value: string;
	label?: string;
}

export interface CompQuote {
	/** Object type discriminator */
	_type?: string;
	quote: string;
	name?: string;
	/**
	 * A role, a business, a suburb.
	 */
	detail?: string;
	stars?: number;
	size?: 'normal' | 'large';
}

export interface CompRating {
	/** Object type discriminator */
	_type?: string;
	score?: number;
	text?: string;
}

export interface CompShape {
	/** Object type discriminator */
	_type?: string;
	shape?: 'circle' | 'square' | 'pill' | 'arch' | 'star' | 'rule';
	color?: 'ink' | 'accent' | 'accent2';
	size?: 's' | 'm' | 'l';
	/**
	 * Degrees, −12 to 12. For posters and collage; keep it to one or two things.
	 */
	rotate?: number;
}

export interface CompLogos {
	/** Object type discriminator */
	_type?: string;
	logos?: {
		_type: 'compLogo';
		_key?: string;
		image: ImageValue;
		name?: string;
		url?: string;
	}[];
	size?: 's' | 'm' | 'l';
}

export interface CompCode {
	/** Object type discriminator */
	_type?: string;
	filename?: string;
	code: string;
}

export interface CompSpace {
	/** Object type discriminator */
	_type?: string;
	size?: 's' | 'm' | 'l';
}

// ============================================================================
// Document Types (collections)
// ============================================================================

export interface Page {
	/** Document ID */
	id: string;
	title: string;
	/**
	 * Where the page is on your site: “about” is /about. The front page is “home”.
	 */
	slug: string;
	blocks?: Array<
		| {
				_type: 'hero';
				_key?: string;
				variant?:
					| 'centered'
					| 'split'
					| 'fullBleed'
					| 'overlay'
					| 'poster'
					| 'wordmark'
					| 'columns'
					| 'stream';
				movingStyle?: 'columns' | 'cards';
				wordStyle?: 'heading' | 'big';
				photos?: {
					_type: 'heroPhoto';
					_key?: string;
					image: ImageValue;
					framing?: {
						fit?: 'fill' | 'whole';
						backing?: 'frame' | 'none';
						focus?:
							| 'top left'
							| 'top'
							| 'top right'
							| 'left'
							| 'center'
							| 'right'
							| 'bottom left'
							| 'bottom'
							| 'bottom right';
						zoom?: number;
						tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
					};
					label?: string;
					note?: string;
				}[];
				eyebrow?: string;
				heading: string;
				intro?: string;
				subheading?: string;
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Reference<Page>;
					post?: Reference<Post>;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				media?: 'image' | 'video';
				image?: ImageValue;
				video?: FileValue;
				poster?: ImageValue;
				framing?: {
					fit?: 'fill' | 'whole';
					backing?: 'frame' | 'none';
					focus?:
						| 'top left'
						| 'top'
						| 'top right'
						| 'left'
						| 'center'
						| 'right'
						| 'bottom left'
						| 'bottom'
						| 'bottom right';
					zoom?: number;
					ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
					corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
					tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
				};
				hang?: 'none' | 's' | 'm' | 'l';
				form?: Reference<Form>;
				trustPoints?: string[];
				rating?: {
					score?: number;
					count?: string;
					source?: string;
					url?: string;
				};
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'features';
				_key?: string;
				variant?:
					| 'grid'
					| 'tiles'
					| 'overlay'
					| 'reveal'
					| 'strip'
					| 'alternating'
					| 'bento'
					| 'tabs'
					| 'list';
				itemStyle?: 'plain' | 'cards';
				wordsAt?: 'bottom' | 'top';
				hoverStyle?: 'rise' | 'widen';
				listStyle?: 'simple' | 'big';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				columns?: number;
				imageStyle?: 'photos' | 'illustrations';
				iconPlace?: 'top' | 'corner';
				iconStyle?: 'tile' | 'plain';
				items?: {
					_type: 'featureItem';
					_key?: string;
					symbol?: {
						name?: string;
						weight?: 'regular' | 'bold' | 'fill' | 'duotone' | 'light' | 'thin';
						path?: string;
						shade?: string;
					};
					icon?: string;
					iconImage?: ImageValue;
					tag?: string;
					title: string;
					body?: string;
					image?: ImageValue;
					framing?: {
						fit?: 'fill' | 'whole';
						backing?: 'frame' | 'none';
						focus?:
							| 'top left'
							| 'top'
							| 'top right'
							| 'left'
							| 'center'
							| 'right'
							| 'bottom left'
							| 'bottom'
							| 'bottom right';
						zoom?: number;
						ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
						corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
						tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
					};
					link?: {
						linkType?: 'page' | 'post' | 'blog' | 'custom';
						label?: string;
						page?: Reference<Page>;
						post?: Reference<Post>;
						url?: string;
						newTab?: boolean;
					};
				}[];
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Reference<Page>;
					post?: Reference<Post>;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'mediaText';
				_key?: string;
				variant?: 'column' | 'bleed';
				side?: 'left' | 'right';
				eyebrow?: string;
				heading?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center';
					size?: 'normal' | 'large' | 'display';
				};
				body?: PortableTextBlock[];
				image: ImageValue;
				framing?: {
					fit?: 'fill' | 'whole';
					backing?: 'frame' | 'none';
					focus?:
						| 'top left'
						| 'top'
						| 'top right'
						| 'left'
						| 'center'
						| 'right'
						| 'bottom left'
						| 'bottom'
						| 'bottom right';
					zoom?: number;
					ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
					corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
					tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
				};
				hang?: 'none' | 's' | 'm' | 'l';
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Reference<Page>;
					post?: Reference<Post>;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'stats';
				_key?: string;
				variant?: 'row' | 'cards' | 'giant' | 'panel';
				image?: ImageValue;
				framing?: {
					fit?: 'fill' | 'whole';
					backing?: 'frame' | 'none';
					focus?:
						| 'top left'
						| 'top'
						| 'top right'
						| 'left'
						| 'center'
						| 'right'
						| 'bottom left'
						| 'bottom'
						| 'bottom right';
					zoom?: number;
					tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
				};
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				items?: {
					_type: 'statItem';
					_key?: string;
					value: string;
					label?: string;
					symbol?: {
						name?: string;
						weight?: 'regular' | 'bold' | 'fill' | 'duotone' | 'light' | 'thin';
						path?: string;
						shade?: string;
					};
					icon?: string;
					iconImage?: ImageValue;
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'logos';
				_key?: string;
				variant?: 'strip' | 'grid' | 'moving';
				rowCount?: 'one' | 'two';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				items?: {
					_type: 'logoItem';
					_key?: string;
					name: string;
					logo?: ImageValue;
					url?: string;
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'testimonials';
				_key?: string;
				variant?: 'cards' | 'spotlight' | 'wall' | 'rows';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				rating?: {
					score?: number;
					count?: string;
					source?: string;
					url?: string;
				};
				items?: {
					_type: 'testimonial';
					_key?: string;
					quote: string;
					name?: string;
					detail?: string;
					stars?: number;
					metric?: string;
					avatar?: ImageValue;
				}[];
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Reference<Page>;
					post?: Reference<Post>;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'pricing';
				_key?: string;
				variant?: 'cards' | 'single';
				tags?: {
					_type: 'pricingTag';
					_key?: string;
					label: string;
					image?: ImageValue;
				}[];
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				billingToggle?: boolean;
				yearlyNote?: string;
				plans?: {
					_type: 'plan';
					_key?: string;
					name: string;
					description?: string;
					price?: string;
					period?: string;
					yearlyPrice?: string;
					originalPrice?: string;
					badge?: string;
					highlighted?: boolean;
					featuresIntro?: string;
					features?: string[];
					link?: {
						linkType?: 'page' | 'post' | 'blog' | 'custom';
						label?: string;
						page?: Reference<Page>;
						post?: Reference<Post>;
						url?: string;
						newTab?: boolean;
						appearance?: 'primary' | 'secondary' | 'link';
					};
				}[];
				comparison?: {
					_type: 'comparisonRow';
					_key?: string;
					label: string;
					values?: string[];
				}[];
				footnote?: string;
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'priceList';
				_key?: string;
				variant?: 'columns' | 'list' | 'table' | 'split' | 'centred' | 'cards';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				categories?: {
					_type: 'priceCategory';
					_key?: string;
					name: string;
					intro?: string;
					items?: {
						_type: 'priceItem';
						_key?: string;
						name: string;
						description?: string;
						price?: string;
						duration?: string;
						tags?: string[];
						image?: ImageValue;
						framing?: {
							fit?: 'fill' | 'whole';
							backing?: 'frame' | 'none';
							focus?:
								| 'top left'
								| 'top'
								| 'top right'
								| 'left'
								| 'center'
								| 'right'
								| 'bottom left'
								| 'bottom'
								| 'bottom right';
							zoom?: number;
							tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
						};
					}[];
				}[];
				footnote?: string;
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Reference<Page>;
					post?: Reference<Post>;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'steps';
				_key?: string;
				variant?: 'columns' | 'timeline';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				items?: {
					_type: 'stepItem';
					_key?: string;
					title: string;
					body?: string;
					symbol?: {
						name?: string;
						weight?: 'regular' | 'bold' | 'fill' | 'duotone' | 'light' | 'thin';
						path?: string;
						shade?: string;
					};
					icon?: string;
					iconImage?: ImageValue;
				}[];
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Reference<Page>;
					post?: Reference<Post>;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'team';
				_key?: string;
				variant?: 'grid' | 'list';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				members?: {
					_type: 'teamMember';
					_key?: string;
					name: string;
					role?: string;
					bio?: string;
					photo?: ImageValue;
					framing?: {
						fit?: 'fill' | 'whole';
						backing?: 'frame' | 'none';
						focus?:
							| 'top left'
							| 'top'
							| 'top right'
							| 'left'
							| 'center'
							| 'right'
							| 'bottom left'
							| 'bottom'
							| 'bottom right';
						zoom?: number;
						ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
						corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
						tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
					};
					link?: {
						linkType?: 'page' | 'post' | 'blog' | 'custom';
						label?: string;
						page?: Reference<Page>;
						post?: Reference<Post>;
						url?: string;
						newTab?: boolean;
					};
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'gallery';
				_key?: string;
				variant?: 'grid' | 'masonry' | 'mosaic' | 'rows' | 'slideshow' | 'collage' | 'beforeAfter';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				images?: {
					_type: 'galleryImage';
					_key?: string;
					image: ImageValue;
					after?: ImageValue;
					framing?: {
						fit?: 'fill' | 'whole';
						backing?: 'frame' | 'none';
						focus?:
							| 'top left'
							| 'top'
							| 'top right'
							| 'left'
							| 'center'
							| 'right'
							| 'bottom left'
							| 'bottom'
							| 'bottom right';
						zoom?: number;
						ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
						corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
						tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
					};
					caption?: string;
				}[];
				hang?: 'none' | 's' | 'm' | 'l';
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'embed';
				_key?: string;
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				url: string;
				aspect?: 'auto' | 'video' | 'square' | 'tall';
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'faq';
				_key?: string;
				variant?: 'beside' | 'below' | 'twoColumns';
				answers?: 'open' | 'shown';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				items?: {
					_type: 'faqItem';
					_key?: string;
					question: string;
					answer?: string;
				}[];
				moreLine?: string;
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Reference<Page>;
					post?: Reference<Post>;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'contact';
				_key?: string;
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				showHours?: boolean;
				showMap?: boolean;
				form?: Reference<Form>;
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'locations';
				_key?: string;
				variant?: 'cards' | 'rows';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				items?: {
					_type: 'location';
					_key?: string;
					name: string;
					address?: string;
					hours?: string[];
					status?: 'open' | 'soon';
					note?: string;
					image?: ImageValue;
					framing?: {
						fit?: 'fill' | 'whole';
						backing?: 'frame' | 'none';
						focus?:
							| 'top left'
							| 'top'
							| 'top right'
							| 'left'
							| 'center'
							| 'right'
							| 'bottom left'
							| 'bottom'
							| 'bottom right';
						zoom?: number;
						ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
						corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
						tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
					};
					links?: {
						_type: 'linkItem';
						_key?: string;
						linkType?: 'page' | 'post' | 'blog' | 'custom';
						label?: string;
						page?: Reference<Page>;
						post?: Reference<Post>;
						url?: string;
						newTab?: boolean;
						appearance?: 'primary' | 'secondary' | 'link';
					}[];
				}[];
				showDirections?: boolean;
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'cta';
				_key?: string;
				variant?: 'banner' | 'card' | 'split' | 'poster';
				image?: ImageValue;
				framing?: {
					fit?: 'fill' | 'whole';
					backing?: 'frame' | 'none';
					focus?:
						| 'top left'
						| 'top'
						| 'top right'
						| 'left'
						| 'center'
						| 'right'
						| 'bottom left'
						| 'bottom'
						| 'bottom right';
					zoom?: number;
					ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
					corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
					tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
				};
				eyebrow?: string;
				heading: string;
				head?: {
					layout?: 'auto' | 'left' | 'center';
					size?: 'normal' | 'large' | 'display';
				};
				intro?: string;
				body?: string;
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Reference<Page>;
					post?: Reference<Post>;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				form?: Reference<Form>;
				points?: string[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'formBlock';
				_key?: string;
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center';
					size?: 'normal' | 'large' | 'display';
				};
				form: Reference<Form>;
				symbol?: {
					name?: string;
					weight?: 'regular' | 'bold' | 'fill' | 'duotone' | 'light' | 'thin';
					path?: string;
					shade?: string;
				};
				icon?: string;
				iconImage?: ImageValue;
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'postsBlock';
				_key?: string;
				variant?: 'cards' | 'featured' | 'list';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				source?: 'latest' | 'category' | 'picked';
				category?: Reference<PostCategory>;
				posts?: Reference<Post>[];
				count?: number;
				showLink?: boolean;
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'richText';
				_key?: string;
				variant?: 'narrow' | 'wide';
				content?: PortableTextBlock[];
				align?: 'left' | 'center';
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'divider';
				_key?: string;
				variant?: 'ribbon' | 'ticker' | 'ornament' | 'checks' | 'scallop' | 'stripes';
				words?: string[];
				ornament?: 'star' | 'diamond' | 'leaf' | 'rule';
				colour?: 'accent' | 'accent2' | 'ink';
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'composition';
				_key?: string;
				name?: string;
				columns?: {
					_type: 'compColumn';
					_key?: string;
					parts?: Array<
						| (CompStack & { _type: 'compStack'; _key?: string })
						| (CompGrid & { _type: 'compGrid'; _key?: string })
						| (CompBox & { _type: 'compBox'; _key?: string })
						| (CompTabs & { _type: 'compTabs'; _key?: string })
						| (CompAccordion & { _type: 'compAccordion'; _key?: string })
						| (CompCarousel & { _type: 'compCarousel'; _key?: string })
						| (CompMarquee & { _type: 'compMarquee'; _key?: string })
						| (CompLabel & { _type: 'compLabel'; _key?: string })
						| (CompHeading & { _type: 'compHeading'; _key?: string })
						| (CompText & { _type: 'compText'; _key?: string })
						| (CompImage & { _type: 'compImage'; _key?: string })
						| (CompPosts & { _type: 'compPosts'; _key?: string })
						| (CompIcon & { _type: 'compIcon'; _key?: string })
						| (CompDivider & { _type: 'compDivider'; _key?: string })
						| (CompTable & { _type: 'compTable'; _key?: string })
						| (CompForm & { _type: 'compForm'; _key?: string })
						| (CompMap & { _type: 'compMap'; _key?: string })
						| (CompVideo & { _type: 'compVideo'; _key?: string })
						| (CompEmbed & { _type: 'compEmbed'; _key?: string })
						| (CompButtons & { _type: 'compButtons'; _key?: string })
						| (CompList & { _type: 'compList'; _key?: string })
						| (CompStat & { _type: 'compStat'; _key?: string })
						| (CompQuote & { _type: 'compQuote'; _key?: string })
						| (CompRating & { _type: 'compRating'; _key?: string })
						| (CompShape & { _type: 'compShape'; _key?: string })
						| (CompLogos & { _type: 'compLogos'; _key?: string })
						| (CompCode & { _type: 'compCode'; _key?: string })
						| (CompSpace & { _type: 'compSpace'; _key?: string })
					>;
					span?: number;
					start?: number;
					row?: number;
					nudge?: number;
					front?: boolean;
					sticky?: boolean;
					enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
					hang?: 'none' | 's' | 'm' | 'l';
					align?: 'start' | 'center' | 'end';
					measure?: 'full' | 'wide' | 'narrow';
					textAlign?: 'start' | 'center' | 'end';
					panel?: 'none' | 'surface' | 'accent' | 'highlight' | 'inverse';
					texture?: 'none' | 'grid' | 'dots';
					spanTablet?: number;
					spanPhone?: 'full' | 'half';
					hideOnPhones?: boolean;
					mobileOrder?: number;
				}[];
				width?: 'page' | 'wide' | 'full';
				height?: 'auto' | 'tall' | 'screen';
				gap?: 'none' | 's' | 'm' | 'l';
				align?: 'start' | 'center' | 'end' | 'stretch';
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				backgroundImage?: ImageValue;
				scrim?: 'dark' | 'light' | 'brand' | 'none';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
	>;
	/**
	 * For this page only. Automatic follows your Site style.
	 */
	layout?: {
		width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
		spacing?: 'auto' | 'compact' | 'comfortable' | 'airy';
	};
	/**
	 * Applies to this page only, on top of the site’s own. Open “Selectors you can use” for the names to aim at.
	 */
	css?: string;
	feature?: string;
	/**
	 * Optional. Control how this appears in Google and on social media. Leave blank to use sensible defaults from the fields above.
	 */
	seo?: {
		metaTitle?: string;
		metaDescription?: string;
		ogImage?: ImageValue;
		noIndex?: boolean;
		seoPreview?: string;
	};
	/** Document metadata */
	_meta?: {
		type: string;
		status: 'draft' | 'published';
		organizationId: string;
		createdAt: Date | null;
		updatedAt: Date | null;
		createdBy?: string;
		updatedBy?: string;
		publishedAt?: Date | null;
		publishedHash?: string | null;
		/** Draft reads of a published document: the draft differs from what's live. */
		hasUnpublishedChanges?: boolean;
	};
}

export interface Post {
	/** Document ID */
	id: string;
	title: string;
	/**
	 * The post’s address: /blog/our-spring-menu. “From title” fills it in.
	 */
	slug: string;
	/**
	 * Shown at the top of the post, on the blog’s list and when the link is shared.
	 */
	cover?: ImageValue;
	/**
	 * Crop, zoom, shape and colour for this photo.
	 */
	coverFraming?: {
		fit?: 'fill' | 'whole';
		backing?: 'frame' | 'none';
		focus?:
			| 'top left'
			| 'top'
			| 'top right'
			| 'left'
			| 'center'
			| 'right'
			| 'bottom left'
			| 'bottom'
			| 'bottom right';
		zoom?: number;
		ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
		corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
		tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
	};
	body?: Array<
		| PortableTextBlock
		| PostImageBlock
		| PostGalleryBlock
		| PostEmbedBlock
		| PostBookmarkBlock
		| PostButtonBlock
		| PostCalloutBlock
		| PostCodeBlock
		| PostDividerBlock
	>;
	/**
	 * Where this post’s cover photo goes. The default is in Site settings, under Layouts.
	 */
	layout?: 'site' | 'title' | 'cover' | 'none';
	/**
	 * Applies to this post only, on top of the site’s own. Open “Selectors you can use” for the names to aim at.
	 */
	css?: string;
	/**
	 * A sentence or two, shown under the title and on the blog’s list. Also what Google shows.
	 */
	excerpt?: string;
	/**
	 * Shown on the post. Posts are listed newest first.
	 * @format ISO date string (YYYY-MM-DD) - displays as YYYY-MM-DD
	 */
	date?: string;
	/**
	 * Optional. Visitors can see all the posts in a category.
	 */
	category?: Reference<PostCategory>;
	/**
	 * Optional. Their photo and name go under the title, and a few words about them at the end.
	 */
	writer?: Reference<PostAuthor>;
	/**
	 * Optional. Control how this appears in Google and on social media. Leave blank to use sensible defaults from the fields above.
	 */
	seo?: {
		metaTitle?: string;
		metaDescription?: string;
		ogImage?: ImageValue;
		noIndex?: boolean;
		seoPreview?: string;
	};
	/** Document metadata */
	_meta?: {
		type: string;
		status: 'draft' | 'published';
		organizationId: string;
		createdAt: Date | null;
		updatedAt: Date | null;
		createdBy?: string;
		updatedBy?: string;
		publishedAt?: Date | null;
		publishedHash?: string | null;
		/** Draft reads of a published document: the draft differs from what's live. */
		hasUnpublishedChanges?: boolean;
	};
}

export interface PostCategory {
	/** Document ID */
	id: string;
	title: string;
	/**
	 * Its address: /blog?category=news.
	 */
	slug: string;
	/**
	 * Optional. Shown above its posts.
	 */
	description?: string;
	/** Document metadata */
	_meta?: {
		type: string;
		status: 'draft' | 'published';
		organizationId: string;
		createdAt: Date | null;
		updatedAt: Date | null;
		createdBy?: string;
		updatedBy?: string;
		publishedAt?: Date | null;
		publishedHash?: string | null;
		/** Draft reads of a published document: the draft differs from what's live. */
		hasUnpublishedChanges?: boolean;
	};
}

export interface PostAuthor {
	/** Document ID */
	id: string;
	name: string;
	/**
	 * Shown small and round beside their name.
	 */
	photo?: ImageValue;
	/**
	 * Optional. Shown under their name.
	 */
	role?: string;
	/**
	 * Optional. A sentence or two, shown at the end of each of their posts.
	 */
	bio?: string;
	/** Document metadata */
	_meta?: {
		type: string;
		status: 'draft' | 'published';
		organizationId: string;
		createdAt: Date | null;
		updatedAt: Date | null;
		createdBy?: string;
		updatedBy?: string;
		publishedAt?: Date | null;
		publishedHash?: string | null;
		/** Draft reads of a published document: the draft differs from what's live. */
		hasUnpublishedChanges?: boolean;
	};
}

export interface SiteSettings {
	/** Document ID */
	id: string;
	/**
	 * Shown in the header when there’s no logo, and in browser tabs.
	 */
	name: string;
	tagline?: string;
	/**
	 * What search engines and link previews show for pages without their own.
	 */
	description?: string;
	/**
	 * The language your site is written in. Sets the words the theme adds itself (“Closed”, “Send”, weekday names) and tells search engines and screen readers.
	 */
	language?:
		| 'en'
		| 'es'
		| 'fr'
		| 'de'
		| 'it'
		| 'pt'
		| 'nl'
		| 'vi'
		| 'id'
		| 'zh-Hans'
		| 'ja'
		| 'ko'
		| 'ar';
	/**
	 * The blog’s heading, and the label of links to it. “News”, “Journal”, “Recipes”.
	 */
	blogTitle?: string;
	/**
	 * Where the blog lives on your site: “news” puts it at /news and posts at /news/your-post. Links to the old address keep working.
	 */
	blogPath?: string;
	/**
	 * A line under the heading: what you write about.
	 */
	blogIntro?: string;
	/**
	 * Stays at the top of the blog, ahead of newer posts. Leave it empty and the newest is on top.
	 */
	featuredPost?: Reference<Post>;
	/**
	 * How the blog page lays out its posts. Newest first in every one, after a featured post (Blog tab).
	 */
	blogLayout?:
		| 'featured'
		| 'spotlight'
		| 'pair'
		| 'magazine'
		| 'grid'
		| 'panels'
		| 'ruled'
		| 'list';
	/**
	 * Where a post’s cover photo goes. A post can pick another for itself.
	 */
	postLayout?: 'title' | 'cover' | 'none';
	/**
	 * If you had a website before, or an Instagram. Your AI reads it to build this one. Not shown on your site.
	 */
	currentWebsite?: string;
	logo?: ImageValue;
	/**
	 * A light version, used where the header sits on the inverse colour.
	 */
	logoInverse?: ImageValue;
	favicon?: ImageValue;
	theme?:
		| 'cafe'
		| 'pizzeria'
		| 'diner'
		| 'tasting'
		| 'trade'
		| 'salon'
		| 'launch'
		| 'portfolio'
		| 'sheet'
		| 'photographer'
		| 'agency'
		| 'practice'
		| 'interiors'
		| 'plain';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	cafePreset?: 'market' | 'bistro' | 'shopfront' | 'sunday' | 'bone' | 'sand' | 'putty' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	pizzeriaPreset?: 'flyer' | 'basil' | 'oven' | 'trattoria' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	dinerPreset?: 'cherry' | 'navy' | 'counter' | 'late' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	tastingPreset?: 'candle' | 'tablecloth' | 'cellar' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	tradePreset?:
		| 'workwear'
		| 'trusted'
		| 'blueprint'
		| 'nightshift'
		| 'stone'
		| 'paper'
		| 'white'
		| 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	salonPreset?:
		| 'stillness'
		| 'blush'
		| 'noir'
		| 'plaster'
		| 'stones'
		| 'rose'
		| 'frost'
		| 'linen'
		| 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	launchPreset?: 'crisp' | 'midnight' | 'report' | 'lime' | 'biro' | 'frost' | 'stone' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	portfolioPreset?:
		| 'index'
		| 'sheet'
		| 'gallery'
		| 'broadsheet'
		| 'paper'
		| 'newsprint'
		| 'white'
		| 'poster'
		| 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	sheetPreset?: 'biro' | 'paper' | 'blueprint' | 'moss' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	photographerPreset?: 'wall' | 'darkroom' | 'print' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	agencyPreset?: 'signal' | 'cobalt' | 'olive' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	practicePreset?: 'slate' | 'timber' | 'clay' | 'evening' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	interiorsPreset?: 'plaster' | 'limewash' | 'linen' | 'aubergine' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	plainPreset?: 'clean' | 'friendly' | 'dark' | 'biro' | 'warm' | 'moss' | 'walnut' | 'shuffle';
	/**
	 * Which random look. Set by the Style picker’s “Roll again”.
	 */
	shuffleSeed?: number;
	/**
	 * Change any part of the style. Anything left empty is the style’s own, and text colours are adjusted where needed so everything stays readable.
	 */
	look?: {
		background?: string;
		text?: string;
		accent?: string;
		fonts?:
			| 'geist'
			| 'host'
			| 'instrument'
			| 'hanken'
			| 'schibsted'
			| 'onest'
			| 'manrope'
			| 'outfit'
			| 'albert'
			| 'figtree'
			| 'work-sans'
			| 'nunito'
			| 'funnel'
			| 'bricolage'
			| 'red-hat'
			| 'fraunces'
			| 'newsreader'
			| 'instrument-serif'
			| 'lora'
			| 'besley'
			| 'literata'
			| 'zilla'
			| 'archivo'
			| 'epilogue'
			| 'garamond'
			| 'vollkorn'
			| 'cormorant'
			| 'shrikhand'
			| 'big-shoulders';
		corners?: 'square' | 'soft' | 'round' | 'pill';
		buttons?: 'solid' | 'tonal' | 'block' | 'outline' | 'text';
		surface?: string;
		onAccent?: string;
		accent2?: string;
		inverse?: string;
		headingFont?: string;
		bodyFont?: string;
		headingWeight?: '300' | '400' | '500' | '600' | '700' | '800' | '900';
		headings?: 'normal' | 'tight' | 'uppercase' | 'wide' | 'italic';
		scale?: 'quiet' | 'balanced' | 'bold' | 'huge';
		textSize?: 'small' | 'regular' | 'large';
		labels?: 'plain' | 'caps' | 'mono';
		heads?: 'left' | 'center' | 'split';
		buttonText?: 'plain' | 'heading';
		borders?: 'none' | 'hairline' | 'bold';
		borderStyle?: 'solid' | 'dashed' | 'dotted';
		lineColor?: 'soft' | 'ink' | 'accent';
		shadows?: 'none' | 'soft' | 'hard';
		shadowColor?: 'ink' | 'accent' | 'accent2';
		cardsOnColour?: 'tint' | 'page';
		spacing?: 'compact' | 'comfortable' | 'airy';
		width?: 'narrow' | 'regular' | 'wide' | 'full';
		rhythm?: 'flat' | 'banded' | 'contrast';
		divider?: 'none' | 'line' | 'slant' | 'wave' | 'swell';
		imageShape?: 'match' | 'square' | 'round' | 'arch';
		imageTone?: 'natural' | 'mono' | 'warm' | 'tint';
		pattern?: 'none' | 'dots' | 'grid' | 'lines' | 'grain';
		motion?: 'none' | 'subtle' | 'lively';
	};
	/**
	 * Your own font files (WOFF2 is best). Give each the name it has, then use that name as the heading or text font above. One entry per weight and style.
	 */
	brandFonts?: {
		_type: 'brandFont';
		_key?: string;
		family: string;
		file: FileValue;
		weight?: '300' | '400' | '500' | '600' | '700' | '800' | '900';
		italic?: boolean;
	}[];
	/**
	 * How you sound. Used when an assistant writes or edits copy for you.
	 */
	brandVoice?: {
		tone?: string;
		use?: string[];
		avoid?: string[];
	};
	/**
	 * Applies to every page of this site. Open “Selectors you can use” for the names to aim at.
	 */
	customCss?: string;
	/**
	 * A strip across the top of every page: an offer, a closure, news.
	 */
	announcement?: {
		text?: string;
		link?: {
			linkType?: 'page' | 'post' | 'blog' | 'custom';
			label?: string;
			page?: Reference<Page>;
			post?: Reference<Post>;
			url?: string;
			newTab?: boolean;
		};
	};
	/**
	 * New pages aren’t added here by themselves. Five or six at most.
	 */
	navItems?: {
		_type: 'navItem';
		_key?: string;
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Reference<Page>;
		post?: Reference<Post>;
		url?: string;
		newTab?: boolean;
		children?: Array<
			| {
					_type: 'navChild';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Reference<Page>;
					post?: Reference<Post>;
					url?: string;
					newTab?: boolean;
					description?: string;
					image?: ImageValue;
			  }
			| {
					_type: 'navHeading';
					_key?: string;
					label: string;
			  }
		>;
		beside?: 'none' | 'posts';
	}[];
	/**
	 * Like “Book now”, or “Log in” and “Try it free”.
	 */
	headerButtons?: {
		_type: 'linkItem';
		_key?: string;
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Reference<Page>;
		post?: Reference<Post>;
		url?: string;
		newTab?: boolean;
		appearance?: 'primary' | 'secondary' | 'link';
	}[];
	/**
	 * One to three buttons kept at the bottom of the screen on phones: “Call”, “Order online”, “Book a table”. Empty: no bar.
	 */
	actionBar?: {
		_type: 'linkItem';
		_key?: string;
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Reference<Page>;
		post?: Reference<Post>;
		url?: string;
		newTab?: boolean;
		appearance?: 'primary' | 'secondary' | 'link';
	}[];
	/**
	 * Empty means your style’s own.
	 */
	headerLook?: {
		header?: 'simple' | 'split' | 'centered' | 'floating' | 'inverse';
		menu?: 'bar' | 'fullscreen' | 'button';
		menuColour?: 'page' | 'accent' | 'inverse';
		navText?: 'plain' | 'heading';
		navHover?: 'underline' | 'pill' | 'highlight' | 'dot';
		dropdown?: 'panel' | 'mega' | 'cards';
		headerScroll?: 'sticky' | 'hide' | 'static';
		logoSize?: 'small' | 'medium' | 'large';
	};
	/**
	 * Optional. A last line set large at the top of the footer, on every page: “Your next room starts here.”
	 */
	footerHeading?: string;
	/**
	 * Under the closing line: “Book a consultation”.
	 */
	footerButtons?: {
		_type: 'linkItem';
		_key?: string;
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Reference<Page>;
		post?: Reference<Post>;
		url?: string;
		newTab?: boolean;
		appearance?: 'primary' | 'secondary' | 'link';
	}[];
	/**
	 * Optional. The whole footer sits on it, darkened so the words read.
	 */
	footerImage?: ImageValue;
	footerColumns?: {
		_type: 'footerColumn';
		_key?: string;
		title?: string;
		links?: {
			_type: 'linkItem';
			_key?: string;
			linkType?: 'page' | 'post' | 'blog' | 'custom';
			label?: string;
			page?: Reference<Page>;
			post?: Reference<Post>;
			url?: string;
			newTab?: boolean;
		}[];
	}[];
	/**
	 * Copyright, a company or tax number, a disclaimer.
	 */
	footerText?: string;
	/**
	 * Privacy, terms.
	 */
	legalLinks?: {
		_type: 'linkItem';
		_key?: string;
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Reference<Page>;
		post?: Reference<Post>;
		url?: string;
		newTab?: boolean;
	}[];
	/**
	 * A small link in the footer, after your legal links. Thanks for leaving it on.
	 */
	showCredit?: boolean;
	/**
	 * Empty means your style’s own.
	 */
	footerLook?: {
		footer?: 'auto' | 'surface' | 'inverse';
	};
	/**
	 * Tells search engines what you are, so results can show your hours, phone and address. It doesn’t change how the site looks.
	 */
	businessType?:
		| 'LocalBusiness'
		| 'CafeOrCoffeeShop'
		| 'Restaurant'
		| 'Bakery'
		| 'BarOrPub'
		| 'HairSalon'
		| 'BeautySalon'
		| 'DaySpa'
		| 'ExerciseGym'
		| 'Plumber'
		| 'Electrician'
		| 'GeneralContractor'
		| 'RoofingContractor'
		| 'Locksmith'
		| 'HousePainter'
		| 'HomeAndConstructionBusiness'
		| 'AutoRepair'
		| 'MedicalClinic'
		| 'Dentist'
		| 'MedicalBusiness'
		| 'VeterinaryCare'
		| 'AccountingService'
		| 'LegalService'
		| 'RealEstateAgent'
		| 'Store'
		| 'Organization'
		| 'ProfessionalService';
	phone?: string;
	/**
	 * Shown on your site, and where form messages go. If it isn’t the one you sign in with, we email it first to check it’s yours.
	 */
	email?: string;
	/**
	 * Shown in the footer and the Contact block, with a link to directions.
	 */
	address?: string;
	/**
	 * Shown in the Contact block, and to search engines.
	 */
	openingHours?: {
		_type: 'openingHoursRow';
		_key?: string;
		day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
		closed?: boolean;
		opens?: string;
		closes?: string;
	}[];
	hoursNote?: string;
	socials?: {
		_type: 'social';
		_key?: string;
		platform?:
			| 'instagram'
			| 'facebook'
			| 'tiktok'
			| 'linkedin'
			| 'youtube'
			| 'x'
			| 'whatsapp'
			| 'google'
			| 'other';
		url: string;
	}[];
	appStoreUrl?: string;
	playStoreUrl?: string;
	/**
	 * Shown when a page is shared, if it has none of its own.
	 */
	shareImage?: ImageValue;
	/**
	 * To see how you show up on Google. In Search Console, add your site’s address as a “URL prefix” property, choose “HTML tag”, and paste the tag (or just its code) here. Publish, then press Verify there.
	 */
	googleVerification?: string;
	/**
	 * Bing also powers DuckDuckGo and Yahoo search. In Bing Webmaster Tools choose “HTML Meta Tag” and paste it here.
	 */
	bingVerification?: string;
	/**
	 * For Ahrefs Webmaster Tools (free): in its site verification choose “HTML tag” and paste it here. Semrush needs no code: it reads your site by itself.
	 */
	ahrefsVerification?: string;
	/**
	 * Paste the code your stats tool gives you, and publish. Google Analytics, Matomo, Plausible, Umami, Fathom, Cloudflare Web Analytics work, and more than one at once: paste each code under the other. Some tools, like Google Analytics, use cookies, so in some countries you need a cookie notice too.
	 */
	trackingCode?: string;
	/**
	 * From before the Tracking code box, and still working. To change it, clear it and paste your code in Tracking code instead.
	 */
	ga4?: string;
	/**
	 * From before the Tracking code box, and still working. To change it, clear it and the site ID, and paste your Matomo code in Tracking code instead.
	 */
	matomoUrl?: string;
	/**
	 * A number. In Matomo: Administration, then Websites, then Manage.
	 */
	matomoSiteId?: string;
	/** Document metadata */
	_meta?: {
		type: string;
		status: 'draft' | 'published';
		organizationId: string;
		createdAt: Date | null;
		updatedAt: Date | null;
		createdBy?: string;
		updatedBy?: string;
		publishedAt?: Date | null;
		publishedHash?: string | null;
		/** Draft reads of a published document: the draft differs from what's live. */
		hasUnpublishedChanges?: boolean;
	};
}

export interface Form {
	/** Document ID */
	id: string;
	/**
	 * The form’s name, and its heading on the page unless the Form block gives another.
	 */
	title: string;
	fields: Array<
		| {
				_type: 'formText';
				_key?: string;
				label: string;
				required?: boolean;
				width?: 'full' | 'half';
				placeholder?: string;
				defaultValue?: string;
				name?: string;
		  }
		| {
				_type: 'formEmail';
				_key?: string;
				label: string;
				required?: boolean;
				width?: 'full' | 'half';
				placeholder?: string;
				name?: string;
		  }
		| {
				_type: 'formPhone';
				_key?: string;
				label: string;
				required?: boolean;
				width?: 'full' | 'half';
				placeholder?: string;
				name?: string;
		  }
		| {
				_type: 'formTextarea';
				_key?: string;
				label: string;
				required?: boolean;
				width?: 'full' | 'half';
				placeholder?: string;
				rows?: number;
				name?: string;
		  }
		| {
				_type: 'formDate';
				_key?: string;
				label: string;
				required?: boolean;
				width?: 'full' | 'half';
				notPast?: boolean;
				name?: string;
		  }
		| {
				_type: 'formRadio';
				_key?: string;
				label: string;
				required?: boolean;
				width?: 'full' | 'half';
				options: {
					_type: 'option';
					_key?: string;
					label: string;
					value?: string;
				}[];
				name?: string;
		  }
		| {
				_type: 'formSelect';
				_key?: string;
				label: string;
				required?: boolean;
				width?: 'full' | 'half';
				options: {
					_type: 'option';
					_key?: string;
					label: string;
					value?: string;
				}[];
				name?: string;
		  }
		| {
				_type: 'formCheckbox';
				_key?: string;
				label: string;
				required?: boolean;
				width?: 'full' | 'half';
				defaultValue?: boolean;
				name?: string;
		  }
		| {
				_type: 'formNumber';
				_key?: string;
				label: string;
				required?: boolean;
				width?: 'full' | 'half';
				min?: number;
				max?: number;
				name?: string;
		  }
		| {
				_type: 'formMessage';
				_key?: string;
				message?: PortableTextBlock[];
		  }
	>;
	submitButtonLabel?: string;
	confirmationType?: 'message' | 'redirect';
	confirmationMessage?: PortableTextBlock[];
	/**
	 * A page of your site (/thanks) or a full web address (https://…).
	 */
	redirectUrl?: string;
	/**
	 * Who hears about each message. {{allFields}} puts in every answer; {{phone}} puts in one, by its answer key. With none here, messages go to your site’s own email address, where the site has one.
	 */
	emails?: {
		_type: 'notification';
		_key?: string;
		to: string;
		replyTo?: string;
		subject: string;
		message: string;
	}[];
	/**
	 * A short note to the address they gave, so they know it arrived. Replies to it come to your site’s email address.
	 */
	confirmationEmail?: {
		enabled?: boolean;
		subject?: string;
		message?: string;
	};
	/** Document metadata */
	_meta?: {
		type: string;
		status: 'draft' | 'published';
		organizationId: string;
		createdAt: Date | null;
		updatedAt: Date | null;
		createdBy?: string;
		updatedBy?: string;
		publishedAt?: Date | null;
		publishedHash?: string | null;
		/** Draft reads of a published document: the draft differs from what's live. */
		hasUnpublishedChanges?: boolean;
	};
}

export interface FormSubmission {
	/** Document ID */
	id: string;
	form?: Reference<Form>;
	summary?: string;
	/**
	 * @format ISO datetime string in UTC (YYYY-MM-DDTHH:mm:ssZ) - displays as YYYY-MM-DD HH:mm
	 */
	submittedAt?: string;
	submissionData?: {
		_type: 'answer';
		_key?: string;
		field?: string;
		value?: string;
	}[];
	notificationEmails?: {
		_type: 'submissionNotification';
		_key?: string;
		to?: string;
		replyTo?: string;
		subject?: string;
		message?: string;
	}[];
	/**
	 * The site’s name, in front of the address its emails come from.
	 */
	senderName?: string;
	confirmationEmail?: {
		to?: string;
		replyTo?: string;
		subject?: string;
		message?: string;
	};
	notificationFieldLabels?: {
		_type: 'submissionFieldLabel';
		_key?: string;
		field?: string;
		label?: string;
	}[];
	/** Document metadata */
	_meta?: {
		type: string;
		status: 'draft' | 'published';
		organizationId: string;
		createdAt: Date | null;
		updatedAt: Date | null;
		createdBy?: string;
		updatedBy?: string;
		publishedAt?: Date | null;
		publishedHash?: string | null;
		/** Draft reads of a published document: the draft differs from what's live. */
		hasUnpublishedChanges?: boolean;
	};
}

// ============================================================================
// Resolved Types (depth=1) — refs swapped for their target docs
// ============================================================================
//
// Use these when reading with `depth: 1`. The local API and HTTP routes default
// to depth=0 (raw IDs); pass `{ depth: 1 }` to get the resolved shape:
//
//   const menu = (await cms.collections.menu.get(id, { depth: 1 })) as MenuResolved;
//
// At depth=1 only the outer document's refs resolve — refs inside the resolved
// targets stay raw, which is why `MenuResolved.items` is `MenuItem[]` (not
// `MenuItemResolved[]`).

export interface PostButtonResolved {
	/** Object type discriminator */
	_type?: string;
	linkType?: 'page' | 'post' | 'blog' | 'custom';
	/**
	 * The text people click. Defaults to the page’s or post’s title.
	 */
	label?: string;
	page?: Page;
	post?: Post;
	/**
	 * https://…, a path like /about, #section, tel: or mailto:
	 */
	url?: string;
	newTab?: boolean;
	appearance?: 'primary' | 'secondary' | 'link';
}

export interface CompStackResolved {
	/** Object type discriminator */
	_type?: string;
	children?: Array<
		| (CompStackResolved & { _type: 'compStack'; _key?: string })
		| (CompGridResolved & { _type: 'compGrid'; _key?: string })
		| (CompBoxResolved & { _type: 'compBox'; _key?: string })
		| (CompTabsResolved & { _type: 'compTabs'; _key?: string })
		| (CompAccordionResolved & { _type: 'compAccordion'; _key?: string })
		| (CompCarouselResolved & { _type: 'compCarousel'; _key?: string })
		| (CompMarqueeResolved & { _type: 'compMarquee'; _key?: string })
		| (CompLabel & { _type: 'compLabel'; _key?: string })
		| (CompHeading & { _type: 'compHeading'; _key?: string })
		| (CompText & { _type: 'compText'; _key?: string })
		| (CompImage & { _type: 'compImage'; _key?: string })
		| (CompPostsResolved & { _type: 'compPosts'; _key?: string })
		| (CompIcon & { _type: 'compIcon'; _key?: string })
		| (CompDivider & { _type: 'compDivider'; _key?: string })
		| (CompTable & { _type: 'compTable'; _key?: string })
		| (CompFormResolved & { _type: 'compForm'; _key?: string })
		| (CompMap & { _type: 'compMap'; _key?: string })
		| (CompVideo & { _type: 'compVideo'; _key?: string })
		| (CompEmbed & { _type: 'compEmbed'; _key?: string })
		| (CompButtonsResolved & { _type: 'compButtons'; _key?: string })
		| (CompList & { _type: 'compList'; _key?: string })
		| (CompStat & { _type: 'compStat'; _key?: string })
		| (CompQuote & { _type: 'compQuote'; _key?: string })
		| (CompRating & { _type: 'compRating'; _key?: string })
		| (CompShape & { _type: 'compShape'; _key?: string })
		| (CompLogos & { _type: 'compLogos'; _key?: string })
		| (CompCode & { _type: 'compCode'; _key?: string })
		| (CompSpace & { _type: 'compSpace'; _key?: string })
	>;
	direction?: 'column' | 'row';
	wrap?: boolean;
	stackOnPhones?: boolean;
	gap?: 'none' | 'xs' | 's' | 'm' | 'l' | 'xl';
	align?: 'stretch' | 'start' | 'center' | 'end' | 'baseline';
	justify?: 'start' | 'center' | 'end' | 'between';
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompGridResolved {
	/** Object type discriminator */
	_type?: string;
	children?: Array<
		| (CompStackResolved & { _type: 'compStack'; _key?: string })
		| (CompGridResolved & { _type: 'compGrid'; _key?: string })
		| (CompBoxResolved & { _type: 'compBox'; _key?: string })
		| (CompTabsResolved & { _type: 'compTabs'; _key?: string })
		| (CompAccordionResolved & { _type: 'compAccordion'; _key?: string })
		| (CompCarouselResolved & { _type: 'compCarousel'; _key?: string })
		| (CompMarqueeResolved & { _type: 'compMarquee'; _key?: string })
		| (CompLabel & { _type: 'compLabel'; _key?: string })
		| (CompHeading & { _type: 'compHeading'; _key?: string })
		| (CompText & { _type: 'compText'; _key?: string })
		| (CompImage & { _type: 'compImage'; _key?: string })
		| (CompPostsResolved & { _type: 'compPosts'; _key?: string })
		| (CompIcon & { _type: 'compIcon'; _key?: string })
		| (CompDivider & { _type: 'compDivider'; _key?: string })
		| (CompTable & { _type: 'compTable'; _key?: string })
		| (CompFormResolved & { _type: 'compForm'; _key?: string })
		| (CompMap & { _type: 'compMap'; _key?: string })
		| (CompVideo & { _type: 'compVideo'; _key?: string })
		| (CompEmbed & { _type: 'compEmbed'; _key?: string })
		| (CompButtonsResolved & { _type: 'compButtons'; _key?: string })
		| (CompList & { _type: 'compList'; _key?: string })
		| (CompStat & { _type: 'compStat'; _key?: string })
		| (CompQuote & { _type: 'compQuote'; _key?: string })
		| (CompRating & { _type: 'compRating'; _key?: string })
		| (CompShape & { _type: 'compShape'; _key?: string })
		| (CompLogos & { _type: 'compLogos'; _key?: string })
		| (CompCode & { _type: 'compCode'; _key?: string })
		| (CompSpace & { _type: 'compSpace'; _key?: string })
	>;
	columns?: number;
	/**
	 * Empty: two, or fewer if there are fewer.
	 */
	columnsTablet?: number;
	columnsPhone?: number;
	flow?: 'rows' | 'masonry';
	gap?: 'none' | 'xs' | 's' | 'm' | 'l' | 'xl';
	align?: 'stretch' | 'start' | 'center' | 'end';
	/**
	 * Drawn as the brand draws lines.
	 */
	dividers?: boolean;
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompBoxResolved {
	/** Object type discriminator */
	_type?: string;
	children?: Array<
		| (CompStackResolved & { _type: 'compStack'; _key?: string })
		| (CompGridResolved & { _type: 'compGrid'; _key?: string })
		| (CompBoxResolved & { _type: 'compBox'; _key?: string })
		| (CompTabsResolved & { _type: 'compTabs'; _key?: string })
		| (CompAccordionResolved & { _type: 'compAccordion'; _key?: string })
		| (CompCarouselResolved & { _type: 'compCarousel'; _key?: string })
		| (CompMarqueeResolved & { _type: 'compMarquee'; _key?: string })
		| (CompLabel & { _type: 'compLabel'; _key?: string })
		| (CompHeading & { _type: 'compHeading'; _key?: string })
		| (CompText & { _type: 'compText'; _key?: string })
		| (CompImage & { _type: 'compImage'; _key?: string })
		| (CompPostsResolved & { _type: 'compPosts'; _key?: string })
		| (CompIcon & { _type: 'compIcon'; _key?: string })
		| (CompDivider & { _type: 'compDivider'; _key?: string })
		| (CompTable & { _type: 'compTable'; _key?: string })
		| (CompFormResolved & { _type: 'compForm'; _key?: string })
		| (CompMap & { _type: 'compMap'; _key?: string })
		| (CompVideo & { _type: 'compVideo'; _key?: string })
		| (CompEmbed & { _type: 'compEmbed'; _key?: string })
		| (CompButtonsResolved & { _type: 'compButtons'; _key?: string })
		| (CompList & { _type: 'compList'; _key?: string })
		| (CompStat & { _type: 'compStat'; _key?: string })
		| (CompQuote & { _type: 'compQuote'; _key?: string })
		| (CompRating & { _type: 'compRating'; _key?: string })
		| (CompShape & { _type: 'compShape'; _key?: string })
		| (CompLogos & { _type: 'compLogos'; _key?: string })
		| (CompCode & { _type: 'compCode'; _key?: string })
		| (CompSpace & { _type: 'compSpace'; _key?: string })
	>;
	/**
	 * A badge on a photo’s corner, words over a picture. The first thing is the base; to lay several things over it, put them in a Stack. What comes later sits in front.
	 */
	over?: 'none' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' | 'center' | 'bottom';
	gap?: 'none' | 'xs' | 's' | 'm' | 'l' | 'xl';
	align?: 'start' | 'center' | 'end' | 'between';
	/**
	 * A photo first in the box runs to its edges, above the padding.
	 */
	bleed?: boolean;
	link?: {
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Page;
		post?: Post;
		url?: string;
		newTab?: boolean;
	};
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompTabsResolved {
	/** Object type discriminator */
	_type?: string;
	items?: {
		_type: 'compPanel';
		_key?: string;
		title: string;
		icon?: ImageValue;
		summary?: string;
		links?: {
			_type: 'linkItem';
			_key?: string;
			linkType?: 'page' | 'post' | 'blog' | 'custom';
			label?: string;
			page?: Page;
			post?: Post;
			url?: string;
			newTab?: boolean;
		}[];
		children?: Array<
			| (CompStackResolved & { _type: 'compStack'; _key?: string })
			| (CompGridResolved & { _type: 'compGrid'; _key?: string })
			| (CompBoxResolved & { _type: 'compBox'; _key?: string })
			| (CompTabsResolved & { _type: 'compTabs'; _key?: string })
			| (CompAccordionResolved & { _type: 'compAccordion'; _key?: string })
			| (CompCarouselResolved & { _type: 'compCarousel'; _key?: string })
			| (CompMarqueeResolved & { _type: 'compMarquee'; _key?: string })
			| (CompLabel & { _type: 'compLabel'; _key?: string })
			| (CompHeading & { _type: 'compHeading'; _key?: string })
			| (CompText & { _type: 'compText'; _key?: string })
			| (CompImage & { _type: 'compImage'; _key?: string })
			| (CompPostsResolved & { _type: 'compPosts'; _key?: string })
			| (CompIcon & { _type: 'compIcon'; _key?: string })
			| (CompDivider & { _type: 'compDivider'; _key?: string })
			| (CompTable & { _type: 'compTable'; _key?: string })
			| (CompFormResolved & { _type: 'compForm'; _key?: string })
			| (CompMap & { _type: 'compMap'; _key?: string })
			| (CompVideo & { _type: 'compVideo'; _key?: string })
			| (CompEmbed & { _type: 'compEmbed'; _key?: string })
			| (CompButtonsResolved & { _type: 'compButtons'; _key?: string })
			| (CompList & { _type: 'compList'; _key?: string })
			| (CompStat & { _type: 'compStat'; _key?: string })
			| (CompQuote & { _type: 'compQuote'; _key?: string })
			| (CompRating & { _type: 'compRating'; _key?: string })
			| (CompShape & { _type: 'compShape'; _key?: string })
			| (CompLogos & { _type: 'compLogos'; _key?: string })
			| (CompCode & { _type: 'compCode'; _key?: string })
			| (CompSpace & { _type: 'compSpace'; _key?: string })
		>;
	}[];
	placement?: 'top' | 'side';
	look?: 'pill' | 'outline' | 'underline' | 'bar';
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompAccordionResolved {
	/** Object type discriminator */
	_type?: string;
	items?: {
		_type: 'compPanel';
		_key?: string;
		title: string;
		icon?: ImageValue;
		summary?: string;
		links?: {
			_type: 'linkItem';
			_key?: string;
			linkType?: 'page' | 'post' | 'blog' | 'custom';
			label?: string;
			page?: Page;
			post?: Post;
			url?: string;
			newTab?: boolean;
		}[];
		children?: Array<
			| (CompStackResolved & { _type: 'compStack'; _key?: string })
			| (CompGridResolved & { _type: 'compGrid'; _key?: string })
			| (CompBoxResolved & { _type: 'compBox'; _key?: string })
			| (CompTabsResolved & { _type: 'compTabs'; _key?: string })
			| (CompAccordionResolved & { _type: 'compAccordion'; _key?: string })
			| (CompCarouselResolved & { _type: 'compCarousel'; _key?: string })
			| (CompMarqueeResolved & { _type: 'compMarquee'; _key?: string })
			| (CompLabel & { _type: 'compLabel'; _key?: string })
			| (CompHeading & { _type: 'compHeading'; _key?: string })
			| (CompText & { _type: 'compText'; _key?: string })
			| (CompImage & { _type: 'compImage'; _key?: string })
			| (CompPostsResolved & { _type: 'compPosts'; _key?: string })
			| (CompIcon & { _type: 'compIcon'; _key?: string })
			| (CompDivider & { _type: 'compDivider'; _key?: string })
			| (CompTable & { _type: 'compTable'; _key?: string })
			| (CompFormResolved & { _type: 'compForm'; _key?: string })
			| (CompMap & { _type: 'compMap'; _key?: string })
			| (CompVideo & { _type: 'compVideo'; _key?: string })
			| (CompEmbed & { _type: 'compEmbed'; _key?: string })
			| (CompButtonsResolved & { _type: 'compButtons'; _key?: string })
			| (CompList & { _type: 'compList'; _key?: string })
			| (CompStat & { _type: 'compStat'; _key?: string })
			| (CompQuote & { _type: 'compQuote'; _key?: string })
			| (CompRating & { _type: 'compRating'; _key?: string })
			| (CompShape & { _type: 'compShape'; _key?: string })
			| (CompLogos & { _type: 'compLogos'; _key?: string })
			| (CompCode & { _type: 'compCode'; _key?: string })
			| (CompSpace & { _type: 'compSpace'; _key?: string })
		>;
	}[];
	firstOpen?: boolean;
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompCarouselResolved {
	/** Object type discriminator */
	_type?: string;
	children?: Array<
		| (CompStackResolved & { _type: 'compStack'; _key?: string })
		| (CompGridResolved & { _type: 'compGrid'; _key?: string })
		| (CompBoxResolved & { _type: 'compBox'; _key?: string })
		| (CompTabsResolved & { _type: 'compTabs'; _key?: string })
		| (CompAccordionResolved & { _type: 'compAccordion'; _key?: string })
		| (CompCarouselResolved & { _type: 'compCarousel'; _key?: string })
		| (CompMarqueeResolved & { _type: 'compMarquee'; _key?: string })
		| (CompLabel & { _type: 'compLabel'; _key?: string })
		| (CompHeading & { _type: 'compHeading'; _key?: string })
		| (CompText & { _type: 'compText'; _key?: string })
		| (CompImage & { _type: 'compImage'; _key?: string })
		| (CompPostsResolved & { _type: 'compPosts'; _key?: string })
		| (CompIcon & { _type: 'compIcon'; _key?: string })
		| (CompDivider & { _type: 'compDivider'; _key?: string })
		| (CompTable & { _type: 'compTable'; _key?: string })
		| (CompFormResolved & { _type: 'compForm'; _key?: string })
		| (CompMap & { _type: 'compMap'; _key?: string })
		| (CompVideo & { _type: 'compVideo'; _key?: string })
		| (CompEmbed & { _type: 'compEmbed'; _key?: string })
		| (CompButtonsResolved & { _type: 'compButtons'; _key?: string })
		| (CompList & { _type: 'compList'; _key?: string })
		| (CompStat & { _type: 'compStat'; _key?: string })
		| (CompQuote & { _type: 'compQuote'; _key?: string })
		| (CompRating & { _type: 'compRating'; _key?: string })
		| (CompShape & { _type: 'compShape'; _key?: string })
		| (CompLogos & { _type: 'compLogos'; _key?: string })
		| (CompCode & { _type: 'compCode'; _key?: string })
		| (CompSpace & { _type: 'compSpace'; _key?: string })
	>;
	perView?: number;
	perViewPhone?: number;
	gap?: 'none' | 'xs' | 's' | 'm' | 'l' | 'xl';
	arrows?: boolean;
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompMarqueeResolved {
	/** Object type discriminator */
	_type?: string;
	children?: Array<
		| (CompStackResolved & { _type: 'compStack'; _key?: string })
		| (CompGridResolved & { _type: 'compGrid'; _key?: string })
		| (CompBoxResolved & { _type: 'compBox'; _key?: string })
		| (CompTabsResolved & { _type: 'compTabs'; _key?: string })
		| (CompAccordionResolved & { _type: 'compAccordion'; _key?: string })
		| (CompCarouselResolved & { _type: 'compCarousel'; _key?: string })
		| (CompMarqueeResolved & { _type: 'compMarquee'; _key?: string })
		| (CompLabel & { _type: 'compLabel'; _key?: string })
		| (CompHeading & { _type: 'compHeading'; _key?: string })
		| (CompText & { _type: 'compText'; _key?: string })
		| (CompImage & { _type: 'compImage'; _key?: string })
		| (CompPostsResolved & { _type: 'compPosts'; _key?: string })
		| (CompIcon & { _type: 'compIcon'; _key?: string })
		| (CompDivider & { _type: 'compDivider'; _key?: string })
		| (CompTable & { _type: 'compTable'; _key?: string })
		| (CompFormResolved & { _type: 'compForm'; _key?: string })
		| (CompMap & { _type: 'compMap'; _key?: string })
		| (CompVideo & { _type: 'compVideo'; _key?: string })
		| (CompEmbed & { _type: 'compEmbed'; _key?: string })
		| (CompButtonsResolved & { _type: 'compButtons'; _key?: string })
		| (CompList & { _type: 'compList'; _key?: string })
		| (CompStat & { _type: 'compStat'; _key?: string })
		| (CompQuote & { _type: 'compQuote'; _key?: string })
		| (CompRating & { _type: 'compRating'; _key?: string })
		| (CompShape & { _type: 'compShape'; _key?: string })
		| (CompLogos & { _type: 'compLogos'; _key?: string })
		| (CompCode & { _type: 'compCode'; _key?: string })
		| (CompSpace & { _type: 'compSpace'; _key?: string })
	>;
	direction?: 'left' | 'right';
	speed?: 'slow' | 'normal' | 'fast';
	gap?: 'none' | 'xs' | 's' | 'm' | 'l' | 'xl';
	fade?: boolean;
	/**
	 * When this sits in a grid. Empty: one column.
	 */
	span?: number;
	/**
	 * Background, padding, corners, border, shadow, size, and custom CSS.
	 */
	style?: {
		tone?: 'none' | 'page' | 'surface' | 'accent' | 'highlight' | 'inverse';
		fill?: 'none' | 'linear' | 'radial';
		fillTo?: 'bg' | 'surface' | 'accent' | 'accentLight' | 'accentDark' | 'accent2' | 'inverse';
		angle?: number;
		grain?: boolean;
		grainStrength?: number;
		texture?: 'none' | 'grid' | 'dots' | 'lines';
		textureFade?: 'none' | 'edges' | 'down';
		image?: ImageValue;
		video?: FileValue;
		scrim?: 'dark' | 'light' | 'brand' | 'none';
		padding?: 'none' | 's' | 'm' | 'l' | 'xl';
		radius?: 'brand' | 'none' | 'large' | 'pill';
		border?: 'none' | 'line' | 'bold';
		shadow?: 'none' | 'soft' | 'hard';
		minHeight?: 'none' | 's' | 'm' | 'l' | 'screen';
		maxWidth?: 'none' | 'wide' | 'narrow';
		textAlign?: 'start' | 'center' | 'end';
		hideOn?: 'none' | 'phones' | 'desktop';
		exactWidth?: number;
		exactHeight?: number;
		enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
		hover?: 'none' | 'lift' | 'zoom' | 'reveal';
		css?: string;
	};
}

export interface CompPostsResolved {
	/** Object type discriminator */
	_type?: string;
	source?: 'latest' | 'category' | 'picked';
	category?: PostCategory;
	posts?: Post[];
	count?: number;
	look?: 'cards' | 'list';
	columns?: number;
}

export interface CompFormResolved {
	/** Object type discriminator */
	_type?: string;
	form: Form;
	/**
	 * Fields side by side where they fit, for a short form like an email sign-up.
	 */
	compact?: boolean;
}

export interface CompButtonsResolved {
	/** Object type discriminator */
	_type?: string;
	links?: {
		_type: 'linkItem';
		_key?: string;
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Page;
		post?: Post;
		url?: string;
		newTab?: boolean;
		appearance?: 'primary' | 'secondary' | 'link';
	}[];
}

export interface PageResolved {
	/** Document ID */
	id: string;
	title: string;
	/**
	 * Where the page is on your site: “about” is /about. The front page is “home”.
	 */
	slug: string;
	blocks?: Array<
		| {
				_type: 'hero';
				_key?: string;
				variant?:
					| 'centered'
					| 'split'
					| 'fullBleed'
					| 'overlay'
					| 'poster'
					| 'wordmark'
					| 'columns'
					| 'stream';
				movingStyle?: 'columns' | 'cards';
				wordStyle?: 'heading' | 'big';
				photos?: {
					_type: 'heroPhoto';
					_key?: string;
					image: ImageValue;
					framing?: {
						fit?: 'fill' | 'whole';
						backing?: 'frame' | 'none';
						focus?:
							| 'top left'
							| 'top'
							| 'top right'
							| 'left'
							| 'center'
							| 'right'
							| 'bottom left'
							| 'bottom'
							| 'bottom right';
						zoom?: number;
						tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
					};
					label?: string;
					note?: string;
				}[];
				eyebrow?: string;
				heading: string;
				intro?: string;
				subheading?: string;
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Page;
					post?: Post;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				media?: 'image' | 'video';
				image?: ImageValue;
				video?: FileValue;
				poster?: ImageValue;
				framing?: {
					fit?: 'fill' | 'whole';
					backing?: 'frame' | 'none';
					focus?:
						| 'top left'
						| 'top'
						| 'top right'
						| 'left'
						| 'center'
						| 'right'
						| 'bottom left'
						| 'bottom'
						| 'bottom right';
					zoom?: number;
					ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
					corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
					tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
				};
				hang?: 'none' | 's' | 'm' | 'l';
				form?: Form;
				trustPoints?: string[];
				rating?: {
					score?: number;
					count?: string;
					source?: string;
					url?: string;
				};
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'features';
				_key?: string;
				variant?:
					| 'grid'
					| 'tiles'
					| 'overlay'
					| 'reveal'
					| 'strip'
					| 'alternating'
					| 'bento'
					| 'tabs'
					| 'list';
				itemStyle?: 'plain' | 'cards';
				wordsAt?: 'bottom' | 'top';
				hoverStyle?: 'rise' | 'widen';
				listStyle?: 'simple' | 'big';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				columns?: number;
				imageStyle?: 'photos' | 'illustrations';
				iconPlace?: 'top' | 'corner';
				iconStyle?: 'tile' | 'plain';
				items?: {
					_type: 'featureItem';
					_key?: string;
					symbol?: {
						name?: string;
						weight?: 'regular' | 'bold' | 'fill' | 'duotone' | 'light' | 'thin';
						path?: string;
						shade?: string;
					};
					icon?: string;
					iconImage?: ImageValue;
					tag?: string;
					title: string;
					body?: string;
					image?: ImageValue;
					framing?: {
						fit?: 'fill' | 'whole';
						backing?: 'frame' | 'none';
						focus?:
							| 'top left'
							| 'top'
							| 'top right'
							| 'left'
							| 'center'
							| 'right'
							| 'bottom left'
							| 'bottom'
							| 'bottom right';
						zoom?: number;
						ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
						corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
						tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
					};
					link?: {
						linkType?: 'page' | 'post' | 'blog' | 'custom';
						label?: string;
						page?: Page;
						post?: Post;
						url?: string;
						newTab?: boolean;
					};
				}[];
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Page;
					post?: Post;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'mediaText';
				_key?: string;
				variant?: 'column' | 'bleed';
				side?: 'left' | 'right';
				eyebrow?: string;
				heading?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center';
					size?: 'normal' | 'large' | 'display';
				};
				body?: PortableTextBlock[];
				image: ImageValue;
				framing?: {
					fit?: 'fill' | 'whole';
					backing?: 'frame' | 'none';
					focus?:
						| 'top left'
						| 'top'
						| 'top right'
						| 'left'
						| 'center'
						| 'right'
						| 'bottom left'
						| 'bottom'
						| 'bottom right';
					zoom?: number;
					ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
					corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
					tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
				};
				hang?: 'none' | 's' | 'm' | 'l';
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Page;
					post?: Post;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'stats';
				_key?: string;
				variant?: 'row' | 'cards' | 'giant' | 'panel';
				image?: ImageValue;
				framing?: {
					fit?: 'fill' | 'whole';
					backing?: 'frame' | 'none';
					focus?:
						| 'top left'
						| 'top'
						| 'top right'
						| 'left'
						| 'center'
						| 'right'
						| 'bottom left'
						| 'bottom'
						| 'bottom right';
					zoom?: number;
					tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
				};
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				items?: {
					_type: 'statItem';
					_key?: string;
					value: string;
					label?: string;
					symbol?: {
						name?: string;
						weight?: 'regular' | 'bold' | 'fill' | 'duotone' | 'light' | 'thin';
						path?: string;
						shade?: string;
					};
					icon?: string;
					iconImage?: ImageValue;
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'logos';
				_key?: string;
				variant?: 'strip' | 'grid' | 'moving';
				rowCount?: 'one' | 'two';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				items?: {
					_type: 'logoItem';
					_key?: string;
					name: string;
					logo?: ImageValue;
					url?: string;
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'testimonials';
				_key?: string;
				variant?: 'cards' | 'spotlight' | 'wall' | 'rows';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				rating?: {
					score?: number;
					count?: string;
					source?: string;
					url?: string;
				};
				items?: {
					_type: 'testimonial';
					_key?: string;
					quote: string;
					name?: string;
					detail?: string;
					stars?: number;
					metric?: string;
					avatar?: ImageValue;
				}[];
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Page;
					post?: Post;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'pricing';
				_key?: string;
				variant?: 'cards' | 'single';
				tags?: {
					_type: 'pricingTag';
					_key?: string;
					label: string;
					image?: ImageValue;
				}[];
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				billingToggle?: boolean;
				yearlyNote?: string;
				plans?: {
					_type: 'plan';
					_key?: string;
					name: string;
					description?: string;
					price?: string;
					period?: string;
					yearlyPrice?: string;
					originalPrice?: string;
					badge?: string;
					highlighted?: boolean;
					featuresIntro?: string;
					features?: string[];
					link?: {
						linkType?: 'page' | 'post' | 'blog' | 'custom';
						label?: string;
						page?: Page;
						post?: Post;
						url?: string;
						newTab?: boolean;
						appearance?: 'primary' | 'secondary' | 'link';
					};
				}[];
				comparison?: {
					_type: 'comparisonRow';
					_key?: string;
					label: string;
					values?: string[];
				}[];
				footnote?: string;
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'priceList';
				_key?: string;
				variant?: 'columns' | 'list' | 'table' | 'split' | 'centred' | 'cards';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				categories?: {
					_type: 'priceCategory';
					_key?: string;
					name: string;
					intro?: string;
					items?: {
						_type: 'priceItem';
						_key?: string;
						name: string;
						description?: string;
						price?: string;
						duration?: string;
						tags?: string[];
						image?: ImageValue;
						framing?: {
							fit?: 'fill' | 'whole';
							backing?: 'frame' | 'none';
							focus?:
								| 'top left'
								| 'top'
								| 'top right'
								| 'left'
								| 'center'
								| 'right'
								| 'bottom left'
								| 'bottom'
								| 'bottom right';
							zoom?: number;
							tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
						};
					}[];
				}[];
				footnote?: string;
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Page;
					post?: Post;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'steps';
				_key?: string;
				variant?: 'columns' | 'timeline';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				items?: {
					_type: 'stepItem';
					_key?: string;
					title: string;
					body?: string;
					symbol?: {
						name?: string;
						weight?: 'regular' | 'bold' | 'fill' | 'duotone' | 'light' | 'thin';
						path?: string;
						shade?: string;
					};
					icon?: string;
					iconImage?: ImageValue;
				}[];
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Page;
					post?: Post;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'team';
				_key?: string;
				variant?: 'grid' | 'list';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				members?: {
					_type: 'teamMember';
					_key?: string;
					name: string;
					role?: string;
					bio?: string;
					photo?: ImageValue;
					framing?: {
						fit?: 'fill' | 'whole';
						backing?: 'frame' | 'none';
						focus?:
							| 'top left'
							| 'top'
							| 'top right'
							| 'left'
							| 'center'
							| 'right'
							| 'bottom left'
							| 'bottom'
							| 'bottom right';
						zoom?: number;
						ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
						corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
						tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
					};
					link?: {
						linkType?: 'page' | 'post' | 'blog' | 'custom';
						label?: string;
						page?: Page;
						post?: Post;
						url?: string;
						newTab?: boolean;
					};
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'gallery';
				_key?: string;
				variant?: 'grid' | 'masonry' | 'mosaic' | 'rows' | 'slideshow' | 'collage' | 'beforeAfter';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				images?: {
					_type: 'galleryImage';
					_key?: string;
					image: ImageValue;
					after?: ImageValue;
					framing?: {
						fit?: 'fill' | 'whole';
						backing?: 'frame' | 'none';
						focus?:
							| 'top left'
							| 'top'
							| 'top right'
							| 'left'
							| 'center'
							| 'right'
							| 'bottom left'
							| 'bottom'
							| 'bottom right';
						zoom?: number;
						ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
						corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
						tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
					};
					caption?: string;
				}[];
				hang?: 'none' | 's' | 'm' | 'l';
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'embed';
				_key?: string;
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				url: string;
				aspect?: 'auto' | 'video' | 'square' | 'tall';
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'faq';
				_key?: string;
				variant?: 'beside' | 'below' | 'twoColumns';
				answers?: 'open' | 'shown';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				items?: {
					_type: 'faqItem';
					_key?: string;
					question: string;
					answer?: string;
				}[];
				moreLine?: string;
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Page;
					post?: Post;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'contact';
				_key?: string;
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				showHours?: boolean;
				showMap?: boolean;
				form?: Form;
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'locations';
				_key?: string;
				variant?: 'cards' | 'rows';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				items?: {
					_type: 'location';
					_key?: string;
					name: string;
					address?: string;
					hours?: string[];
					status?: 'open' | 'soon';
					note?: string;
					image?: ImageValue;
					framing?: {
						fit?: 'fill' | 'whole';
						backing?: 'frame' | 'none';
						focus?:
							| 'top left'
							| 'top'
							| 'top right'
							| 'left'
							| 'center'
							| 'right'
							| 'bottom left'
							| 'bottom'
							| 'bottom right';
						zoom?: number;
						ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
						corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
						tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
					};
					links?: {
						_type: 'linkItem';
						_key?: string;
						linkType?: 'page' | 'post' | 'blog' | 'custom';
						label?: string;
						page?: Page;
						post?: Post;
						url?: string;
						newTab?: boolean;
						appearance?: 'primary' | 'secondary' | 'link';
					}[];
				}[];
				showDirections?: boolean;
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'cta';
				_key?: string;
				variant?: 'banner' | 'card' | 'split' | 'poster';
				image?: ImageValue;
				framing?: {
					fit?: 'fill' | 'whole';
					backing?: 'frame' | 'none';
					focus?:
						| 'top left'
						| 'top'
						| 'top right'
						| 'left'
						| 'center'
						| 'right'
						| 'bottom left'
						| 'bottom'
						| 'bottom right';
					zoom?: number;
					ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
					corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
					tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
				};
				eyebrow?: string;
				heading: string;
				head?: {
					layout?: 'auto' | 'left' | 'center';
					size?: 'normal' | 'large' | 'display';
				};
				intro?: string;
				body?: string;
				links?: {
					_type: 'linkItem';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Page;
					post?: Post;
					url?: string;
					newTab?: boolean;
					appearance?: 'primary' | 'secondary' | 'link';
				}[];
				form?: Form;
				points?: string[];
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'formBlock';
				_key?: string;
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center';
					size?: 'normal' | 'large' | 'display';
				};
				form: Form;
				symbol?: {
					name?: string;
					weight?: 'regular' | 'bold' | 'fill' | 'duotone' | 'light' | 'thin';
					path?: string;
					shade?: string;
				};
				icon?: string;
				iconImage?: ImageValue;
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'postsBlock';
				_key?: string;
				variant?: 'cards' | 'featured' | 'list';
				eyebrow?: string;
				heading?: string;
				intro?: string;
				head?: {
					layout?: 'auto' | 'left' | 'center' | 'split' | 'side';
					size?: 'normal' | 'large' | 'display';
				};
				source?: 'latest' | 'category' | 'picked';
				category?: PostCategory;
				posts?: Post[];
				count?: number;
				showLink?: boolean;
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'richText';
				_key?: string;
				variant?: 'narrow' | 'wide';
				content?: PortableTextBlock[];
				align?: 'left' | 'center';
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'divider';
				_key?: string;
				variant?: 'ribbon' | 'ticker' | 'ornament' | 'checks' | 'scallop' | 'stripes';
				words?: string[];
				ornament?: 'star' | 'diamond' | 'leaf' | 'rule';
				colour?: 'accent' | 'accent2' | 'ink';
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
		| {
				_type: 'composition';
				_key?: string;
				name?: string;
				columns?: {
					_type: 'compColumn';
					_key?: string;
					parts?: Array<
						| (CompStackResolved & { _type: 'compStack'; _key?: string })
						| (CompGridResolved & { _type: 'compGrid'; _key?: string })
						| (CompBoxResolved & { _type: 'compBox'; _key?: string })
						| (CompTabsResolved & { _type: 'compTabs'; _key?: string })
						| (CompAccordionResolved & { _type: 'compAccordion'; _key?: string })
						| (CompCarouselResolved & { _type: 'compCarousel'; _key?: string })
						| (CompMarqueeResolved & { _type: 'compMarquee'; _key?: string })
						| (CompLabel & { _type: 'compLabel'; _key?: string })
						| (CompHeading & { _type: 'compHeading'; _key?: string })
						| (CompText & { _type: 'compText'; _key?: string })
						| (CompImage & { _type: 'compImage'; _key?: string })
						| (CompPostsResolved & { _type: 'compPosts'; _key?: string })
						| (CompIcon & { _type: 'compIcon'; _key?: string })
						| (CompDivider & { _type: 'compDivider'; _key?: string })
						| (CompTable & { _type: 'compTable'; _key?: string })
						| (CompFormResolved & { _type: 'compForm'; _key?: string })
						| (CompMap & { _type: 'compMap'; _key?: string })
						| (CompVideo & { _type: 'compVideo'; _key?: string })
						| (CompEmbed & { _type: 'compEmbed'; _key?: string })
						| (CompButtonsResolved & { _type: 'compButtons'; _key?: string })
						| (CompList & { _type: 'compList'; _key?: string })
						| (CompStat & { _type: 'compStat'; _key?: string })
						| (CompQuote & { _type: 'compQuote'; _key?: string })
						| (CompRating & { _type: 'compRating'; _key?: string })
						| (CompShape & { _type: 'compShape'; _key?: string })
						| (CompLogos & { _type: 'compLogos'; _key?: string })
						| (CompCode & { _type: 'compCode'; _key?: string })
						| (CompSpace & { _type: 'compSpace'; _key?: string })
					>;
					span?: number;
					start?: number;
					row?: number;
					nudge?: number;
					front?: boolean;
					sticky?: boolean;
					enter?: 'none' | 'rise' | 'left' | 'right' | 'grow';
					hang?: 'none' | 's' | 'm' | 'l';
					align?: 'start' | 'center' | 'end';
					measure?: 'full' | 'wide' | 'narrow';
					textAlign?: 'start' | 'center' | 'end';
					panel?: 'none' | 'surface' | 'accent' | 'highlight' | 'inverse';
					texture?: 'none' | 'grid' | 'dots';
					spanTablet?: number;
					spanPhone?: 'full' | 'half';
					hideOnPhones?: boolean;
					mobileOrder?: number;
				}[];
				width?: 'page' | 'wide' | 'full';
				height?: 'auto' | 'tall' | 'screen';
				gap?: 'none' | 's' | 'm' | 'l';
				align?: 'start' | 'center' | 'end' | 'stretch';
				tone?: 'auto' | 'canvas' | 'surface' | 'accent' | 'highlight' | 'inverse';
				backgroundImage?: ImageValue;
				scrim?: 'dark' | 'light' | 'brand' | 'none';
				style?: {
					fill?: 'none' | 'linear' | 'radial';
					fillTo?:
						| 'bg'
						| 'surface'
						| 'accent'
						| 'accentLight'
						| 'accentDark'
						| 'accent2'
						| 'inverse';
					angle?: number;
					grain?: boolean;
					grainStrength?: number;
					texture?: 'none' | 'grid' | 'dots' | 'lines';
					textureFade?: 'none' | 'edges' | 'down';
					image?: ImageValue;
					video?: FileValue;
					scrim?: 'dark' | 'light' | 'brand' | 'none';
					css?: string;
				};
				spacing?: {
					top?: 'auto' | 'none' | 'small' | 'large';
					bottom?: 'auto' | 'none' | 'small' | 'large';
					width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
				};
				anchor?: string;
				hideOnPhones?: boolean;
		  }
	>;
	/**
	 * For this page only. Automatic follows your Site style.
	 */
	layout?: {
		width?: 'auto' | 'narrow' | 'regular' | 'wide' | 'full';
		spacing?: 'auto' | 'compact' | 'comfortable' | 'airy';
	};
	/**
	 * Applies to this page only, on top of the site’s own. Open “Selectors you can use” for the names to aim at.
	 */
	css?: string;
	feature?: string;
	/**
	 * Optional. Control how this appears in Google and on social media. Leave blank to use sensible defaults from the fields above.
	 */
	seo?: {
		metaTitle?: string;
		metaDescription?: string;
		ogImage?: ImageValue;
		noIndex?: boolean;
		seoPreview?: string;
	};
	/** Document metadata */
	_meta?: {
		type: string;
		status: 'draft' | 'published';
		organizationId: string;
		createdAt: Date | null;
		updatedAt: Date | null;
		createdBy?: string;
		updatedBy?: string;
		publishedAt?: Date | null;
		publishedHash?: string | null;
		/** Draft reads of a published document: the draft differs from what's live. */
		hasUnpublishedChanges?: boolean;
	};
}

export interface PostResolved {
	/** Document ID */
	id: string;
	title: string;
	/**
	 * The post’s address: /blog/our-spring-menu. “From title” fills it in.
	 */
	slug: string;
	/**
	 * Shown at the top of the post, on the blog’s list and when the link is shared.
	 */
	cover?: ImageValue;
	/**
	 * Crop, zoom, shape and colour for this photo.
	 */
	coverFraming?: {
		fit?: 'fill' | 'whole';
		backing?: 'frame' | 'none';
		focus?:
			| 'top left'
			| 'top'
			| 'top right'
			| 'left'
			| 'center'
			| 'right'
			| 'bottom left'
			| 'bottom'
			| 'bottom right';
		zoom?: number;
		ratio?: 'design' | '4 / 5' | '1 / 1' | '3 / 2' | '16 / 9' | '21 / 9';
		corners?: 'brand' | 'square' | 'round' | 'arch' | 'circle';
		tone?: 'brand' | 'natural' | 'mono' | 'warm' | 'tint';
	};
	body?: Array<
		| PortableTextBlock
		| PostImageBlock
		| PostGalleryBlock
		| PostEmbedBlock
		| PostBookmarkBlock
		| PostButtonBlock
		| PostCalloutBlock
		| PostCodeBlock
		| PostDividerBlock
	>;
	/**
	 * Where this post’s cover photo goes. The default is in Site settings, under Layouts.
	 */
	layout?: 'site' | 'title' | 'cover' | 'none';
	/**
	 * Applies to this post only, on top of the site’s own. Open “Selectors you can use” for the names to aim at.
	 */
	css?: string;
	/**
	 * A sentence or two, shown under the title and on the blog’s list. Also what Google shows.
	 */
	excerpt?: string;
	/**
	 * Shown on the post. Posts are listed newest first.
	 * @format ISO date string (YYYY-MM-DD) - displays as YYYY-MM-DD
	 */
	date?: string;
	/**
	 * Optional. Visitors can see all the posts in a category.
	 */
	category?: PostCategory;
	/**
	 * Optional. Their photo and name go under the title, and a few words about them at the end.
	 */
	writer?: PostAuthor;
	/**
	 * Optional. Control how this appears in Google and on social media. Leave blank to use sensible defaults from the fields above.
	 */
	seo?: {
		metaTitle?: string;
		metaDescription?: string;
		ogImage?: ImageValue;
		noIndex?: boolean;
		seoPreview?: string;
	};
	/** Document metadata */
	_meta?: {
		type: string;
		status: 'draft' | 'published';
		organizationId: string;
		createdAt: Date | null;
		updatedAt: Date | null;
		createdBy?: string;
		updatedBy?: string;
		publishedAt?: Date | null;
		publishedHash?: string | null;
		/** Draft reads of a published document: the draft differs from what's live. */
		hasUnpublishedChanges?: boolean;
	};
}

export interface SiteSettingsResolved {
	/** Document ID */
	id: string;
	/**
	 * Shown in the header when there’s no logo, and in browser tabs.
	 */
	name: string;
	tagline?: string;
	/**
	 * What search engines and link previews show for pages without their own.
	 */
	description?: string;
	/**
	 * The language your site is written in. Sets the words the theme adds itself (“Closed”, “Send”, weekday names) and tells search engines and screen readers.
	 */
	language?:
		| 'en'
		| 'es'
		| 'fr'
		| 'de'
		| 'it'
		| 'pt'
		| 'nl'
		| 'vi'
		| 'id'
		| 'zh-Hans'
		| 'ja'
		| 'ko'
		| 'ar';
	/**
	 * The blog’s heading, and the label of links to it. “News”, “Journal”, “Recipes”.
	 */
	blogTitle?: string;
	/**
	 * Where the blog lives on your site: “news” puts it at /news and posts at /news/your-post. Links to the old address keep working.
	 */
	blogPath?: string;
	/**
	 * A line under the heading: what you write about.
	 */
	blogIntro?: string;
	/**
	 * Stays at the top of the blog, ahead of newer posts. Leave it empty and the newest is on top.
	 */
	featuredPost?: Post;
	/**
	 * How the blog page lays out its posts. Newest first in every one, after a featured post (Blog tab).
	 */
	blogLayout?:
		| 'featured'
		| 'spotlight'
		| 'pair'
		| 'magazine'
		| 'grid'
		| 'panels'
		| 'ruled'
		| 'list';
	/**
	 * Where a post’s cover photo goes. A post can pick another for itself.
	 */
	postLayout?: 'title' | 'cover' | 'none';
	/**
	 * If you had a website before, or an Instagram. Your AI reads it to build this one. Not shown on your site.
	 */
	currentWebsite?: string;
	logo?: ImageValue;
	/**
	 * A light version, used where the header sits on the inverse colour.
	 */
	logoInverse?: ImageValue;
	favicon?: ImageValue;
	theme?:
		| 'cafe'
		| 'pizzeria'
		| 'diner'
		| 'tasting'
		| 'trade'
		| 'salon'
		| 'launch'
		| 'portfolio'
		| 'sheet'
		| 'photographer'
		| 'agency'
		| 'practice'
		| 'interiors'
		| 'plain';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	cafePreset?: 'market' | 'bistro' | 'shopfront' | 'sunday' | 'bone' | 'sand' | 'putty' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	pizzeriaPreset?: 'flyer' | 'basil' | 'oven' | 'trattoria' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	dinerPreset?: 'cherry' | 'navy' | 'counter' | 'late' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	tastingPreset?: 'candle' | 'tablecloth' | 'cellar' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	tradePreset?:
		| 'workwear'
		| 'trusted'
		| 'blueprint'
		| 'nightshift'
		| 'stone'
		| 'paper'
		| 'white'
		| 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	salonPreset?:
		| 'stillness'
		| 'blush'
		| 'noir'
		| 'plaster'
		| 'stones'
		| 'rose'
		| 'frost'
		| 'linen'
		| 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	launchPreset?: 'crisp' | 'midnight' | 'report' | 'lime' | 'biro' | 'frost' | 'stone' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	portfolioPreset?:
		| 'index'
		| 'sheet'
		| 'gallery'
		| 'broadsheet'
		| 'paper'
		| 'newsprint'
		| 'white'
		| 'poster'
		| 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	sheetPreset?: 'biro' | 'paper' | 'blueprint' | 'moss' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	photographerPreset?: 'wall' | 'darkroom' | 'print' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	agencyPreset?: 'signal' | 'cobalt' | 'olive' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	practicePreset?: 'slate' | 'timber' | 'clay' | 'evening' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	interiorsPreset?: 'plaster' | 'limewash' | 'linen' | 'aubergine' | 'shuffle';
	/**
	 * A starting point. Change any part of it under Fine-tune.
	 */
	plainPreset?: 'clean' | 'friendly' | 'dark' | 'biro' | 'warm' | 'moss' | 'walnut' | 'shuffle';
	/**
	 * Which random look. Set by the Style picker’s “Roll again”.
	 */
	shuffleSeed?: number;
	/**
	 * Change any part of the style. Anything left empty is the style’s own, and text colours are adjusted where needed so everything stays readable.
	 */
	look?: {
		background?: string;
		text?: string;
		accent?: string;
		fonts?:
			| 'geist'
			| 'host'
			| 'instrument'
			| 'hanken'
			| 'schibsted'
			| 'onest'
			| 'manrope'
			| 'outfit'
			| 'albert'
			| 'figtree'
			| 'work-sans'
			| 'nunito'
			| 'funnel'
			| 'bricolage'
			| 'red-hat'
			| 'fraunces'
			| 'newsreader'
			| 'instrument-serif'
			| 'lora'
			| 'besley'
			| 'literata'
			| 'zilla'
			| 'archivo'
			| 'epilogue'
			| 'garamond'
			| 'vollkorn'
			| 'cormorant'
			| 'shrikhand'
			| 'big-shoulders';
		corners?: 'square' | 'soft' | 'round' | 'pill';
		buttons?: 'solid' | 'tonal' | 'block' | 'outline' | 'text';
		surface?: string;
		onAccent?: string;
		accent2?: string;
		inverse?: string;
		headingFont?: string;
		bodyFont?: string;
		headingWeight?: '300' | '400' | '500' | '600' | '700' | '800' | '900';
		headings?: 'normal' | 'tight' | 'uppercase' | 'wide' | 'italic';
		scale?: 'quiet' | 'balanced' | 'bold' | 'huge';
		textSize?: 'small' | 'regular' | 'large';
		labels?: 'plain' | 'caps' | 'mono';
		heads?: 'left' | 'center' | 'split';
		buttonText?: 'plain' | 'heading';
		borders?: 'none' | 'hairline' | 'bold';
		borderStyle?: 'solid' | 'dashed' | 'dotted';
		lineColor?: 'soft' | 'ink' | 'accent';
		shadows?: 'none' | 'soft' | 'hard';
		shadowColor?: 'ink' | 'accent' | 'accent2';
		cardsOnColour?: 'tint' | 'page';
		spacing?: 'compact' | 'comfortable' | 'airy';
		width?: 'narrow' | 'regular' | 'wide' | 'full';
		rhythm?: 'flat' | 'banded' | 'contrast';
		divider?: 'none' | 'line' | 'slant' | 'wave' | 'swell';
		imageShape?: 'match' | 'square' | 'round' | 'arch';
		imageTone?: 'natural' | 'mono' | 'warm' | 'tint';
		pattern?: 'none' | 'dots' | 'grid' | 'lines' | 'grain';
		motion?: 'none' | 'subtle' | 'lively';
	};
	/**
	 * Your own font files (WOFF2 is best). Give each the name it has, then use that name as the heading or text font above. One entry per weight and style.
	 */
	brandFonts?: {
		_type: 'brandFont';
		_key?: string;
		family: string;
		file: FileValue;
		weight?: '300' | '400' | '500' | '600' | '700' | '800' | '900';
		italic?: boolean;
	}[];
	/**
	 * How you sound. Used when an assistant writes or edits copy for you.
	 */
	brandVoice?: {
		tone?: string;
		use?: string[];
		avoid?: string[];
	};
	/**
	 * Applies to every page of this site. Open “Selectors you can use” for the names to aim at.
	 */
	customCss?: string;
	/**
	 * A strip across the top of every page: an offer, a closure, news.
	 */
	announcement?: {
		text?: string;
		link?: {
			linkType?: 'page' | 'post' | 'blog' | 'custom';
			label?: string;
			page?: Page;
			post?: Post;
			url?: string;
			newTab?: boolean;
		};
	};
	/**
	 * New pages aren’t added here by themselves. Five or six at most.
	 */
	navItems?: {
		_type: 'navItem';
		_key?: string;
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Page;
		post?: Post;
		url?: string;
		newTab?: boolean;
		children?: Array<
			| {
					_type: 'navChild';
					_key?: string;
					linkType?: 'page' | 'post' | 'blog' | 'custom';
					label?: string;
					page?: Page;
					post?: Post;
					url?: string;
					newTab?: boolean;
					description?: string;
					image?: ImageValue;
			  }
			| {
					_type: 'navHeading';
					_key?: string;
					label: string;
			  }
		>;
		beside?: 'none' | 'posts';
	}[];
	/**
	 * Like “Book now”, or “Log in” and “Try it free”.
	 */
	headerButtons?: {
		_type: 'linkItem';
		_key?: string;
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Page;
		post?: Post;
		url?: string;
		newTab?: boolean;
		appearance?: 'primary' | 'secondary' | 'link';
	}[];
	/**
	 * One to three buttons kept at the bottom of the screen on phones: “Call”, “Order online”, “Book a table”. Empty: no bar.
	 */
	actionBar?: {
		_type: 'linkItem';
		_key?: string;
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Page;
		post?: Post;
		url?: string;
		newTab?: boolean;
		appearance?: 'primary' | 'secondary' | 'link';
	}[];
	/**
	 * Empty means your style’s own.
	 */
	headerLook?: {
		header?: 'simple' | 'split' | 'centered' | 'floating' | 'inverse';
		menu?: 'bar' | 'fullscreen' | 'button';
		menuColour?: 'page' | 'accent' | 'inverse';
		navText?: 'plain' | 'heading';
		navHover?: 'underline' | 'pill' | 'highlight' | 'dot';
		dropdown?: 'panel' | 'mega' | 'cards';
		headerScroll?: 'sticky' | 'hide' | 'static';
		logoSize?: 'small' | 'medium' | 'large';
	};
	/**
	 * Optional. A last line set large at the top of the footer, on every page: “Your next room starts here.”
	 */
	footerHeading?: string;
	/**
	 * Under the closing line: “Book a consultation”.
	 */
	footerButtons?: {
		_type: 'linkItem';
		_key?: string;
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Page;
		post?: Post;
		url?: string;
		newTab?: boolean;
		appearance?: 'primary' | 'secondary' | 'link';
	}[];
	/**
	 * Optional. The whole footer sits on it, darkened so the words read.
	 */
	footerImage?: ImageValue;
	footerColumns?: {
		_type: 'footerColumn';
		_key?: string;
		title?: string;
		links?: {
			_type: 'linkItem';
			_key?: string;
			linkType?: 'page' | 'post' | 'blog' | 'custom';
			label?: string;
			page?: Page;
			post?: Post;
			url?: string;
			newTab?: boolean;
		}[];
	}[];
	/**
	 * Copyright, a company or tax number, a disclaimer.
	 */
	footerText?: string;
	/**
	 * Privacy, terms.
	 */
	legalLinks?: {
		_type: 'linkItem';
		_key?: string;
		linkType?: 'page' | 'post' | 'blog' | 'custom';
		label?: string;
		page?: Page;
		post?: Post;
		url?: string;
		newTab?: boolean;
	}[];
	/**
	 * A small link in the footer, after your legal links. Thanks for leaving it on.
	 */
	showCredit?: boolean;
	/**
	 * Empty means your style’s own.
	 */
	footerLook?: {
		footer?: 'auto' | 'surface' | 'inverse';
	};
	/**
	 * Tells search engines what you are, so results can show your hours, phone and address. It doesn’t change how the site looks.
	 */
	businessType?:
		| 'LocalBusiness'
		| 'CafeOrCoffeeShop'
		| 'Restaurant'
		| 'Bakery'
		| 'BarOrPub'
		| 'HairSalon'
		| 'BeautySalon'
		| 'DaySpa'
		| 'ExerciseGym'
		| 'Plumber'
		| 'Electrician'
		| 'GeneralContractor'
		| 'RoofingContractor'
		| 'Locksmith'
		| 'HousePainter'
		| 'HomeAndConstructionBusiness'
		| 'AutoRepair'
		| 'MedicalClinic'
		| 'Dentist'
		| 'MedicalBusiness'
		| 'VeterinaryCare'
		| 'AccountingService'
		| 'LegalService'
		| 'RealEstateAgent'
		| 'Store'
		| 'Organization'
		| 'ProfessionalService';
	phone?: string;
	/**
	 * Shown on your site, and where form messages go. If it isn’t the one you sign in with, we email it first to check it’s yours.
	 */
	email?: string;
	/**
	 * Shown in the footer and the Contact block, with a link to directions.
	 */
	address?: string;
	/**
	 * Shown in the Contact block, and to search engines.
	 */
	openingHours?: {
		_type: 'openingHoursRow';
		_key?: string;
		day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
		closed?: boolean;
		opens?: string;
		closes?: string;
	}[];
	hoursNote?: string;
	socials?: {
		_type: 'social';
		_key?: string;
		platform?:
			| 'instagram'
			| 'facebook'
			| 'tiktok'
			| 'linkedin'
			| 'youtube'
			| 'x'
			| 'whatsapp'
			| 'google'
			| 'other';
		url: string;
	}[];
	appStoreUrl?: string;
	playStoreUrl?: string;
	/**
	 * Shown when a page is shared, if it has none of its own.
	 */
	shareImage?: ImageValue;
	/**
	 * To see how you show up on Google. In Search Console, add your site’s address as a “URL prefix” property, choose “HTML tag”, and paste the tag (or just its code) here. Publish, then press Verify there.
	 */
	googleVerification?: string;
	/**
	 * Bing also powers DuckDuckGo and Yahoo search. In Bing Webmaster Tools choose “HTML Meta Tag” and paste it here.
	 */
	bingVerification?: string;
	/**
	 * For Ahrefs Webmaster Tools (free): in its site verification choose “HTML tag” and paste it here. Semrush needs no code: it reads your site by itself.
	 */
	ahrefsVerification?: string;
	/**
	 * Paste the code your stats tool gives you, and publish. Google Analytics, Matomo, Plausible, Umami, Fathom, Cloudflare Web Analytics work, and more than one at once: paste each code under the other. Some tools, like Google Analytics, use cookies, so in some countries you need a cookie notice too.
	 */
	trackingCode?: string;
	/**
	 * From before the Tracking code box, and still working. To change it, clear it and paste your code in Tracking code instead.
	 */
	ga4?: string;
	/**
	 * From before the Tracking code box, and still working. To change it, clear it and the site ID, and paste your Matomo code in Tracking code instead.
	 */
	matomoUrl?: string;
	/**
	 * A number. In Matomo: Administration, then Websites, then Manage.
	 */
	matomoSiteId?: string;
	/** Document metadata */
	_meta?: {
		type: string;
		status: 'draft' | 'published';
		organizationId: string;
		createdAt: Date | null;
		updatedAt: Date | null;
		createdBy?: string;
		updatedBy?: string;
		publishedAt?: Date | null;
		publishedHash?: string | null;
		/** Draft reads of a published document: the draft differs from what's live. */
		hasUnpublishedChanges?: boolean;
	};
}

export interface FormSubmissionResolved {
	/** Document ID */
	id: string;
	form?: Form;
	summary?: string;
	/**
	 * @format ISO datetime string in UTC (YYYY-MM-DDTHH:mm:ssZ) - displays as YYYY-MM-DD HH:mm
	 */
	submittedAt?: string;
	submissionData?: {
		_type: 'answer';
		_key?: string;
		field?: string;
		value?: string;
	}[];
	notificationEmails?: {
		_type: 'submissionNotification';
		_key?: string;
		to?: string;
		replyTo?: string;
		subject?: string;
		message?: string;
	}[];
	/**
	 * The site’s name, in front of the address its emails come from.
	 */
	senderName?: string;
	confirmationEmail?: {
		to?: string;
		replyTo?: string;
		subject?: string;
		message?: string;
	};
	notificationFieldLabels?: {
		_type: 'submissionFieldLabel';
		_key?: string;
		field?: string;
		label?: string;
	}[];
	/** Document metadata */
	_meta?: {
		type: string;
		status: 'draft' | 'published';
		organizationId: string;
		createdAt: Date | null;
		updatedAt: Date | null;
		createdBy?: string;
		updatedBy?: string;
		publishedAt?: Date | null;
		publishedHash?: string | null;
		/** Draft reads of a published document: the draft differs from what's live. */
		hasUnpublishedChanges?: boolean;
	};
}

// ============================================================================
// Module Augmentation - Extends Collections interface globally
// ============================================================================

declare module '@aphexcms/cms-core/server' {
	interface Collections {
		page: CollectionAPI<Page>;
		post: CollectionAPI<Post>;
		postCategory: CollectionAPI<PostCategory>;
		postAuthor: CollectionAPI<PostAuthor>;
		siteSettings: SingletonCollection<SiteSettings>;
		form: CollectionAPI<Form>;
		formSubmission: CollectionAPI<FormSubmission>;
	}
}

declare module '@aphexcms/cms-core' {
	interface FieldTypeMap {
		postImage: ObjectTypeField<'postImage'>;
		postGallery: ObjectTypeField<'postGallery'>;
		postEmbed: ObjectTypeField<'postEmbed'>;
		postBookmark: ObjectTypeField<'postBookmark'>;
		postButton: ObjectTypeField<'postButton'>;
		postCallout: ObjectTypeField<'postCallout'>;
		postCode: ObjectTypeField<'postCode'>;
		postDivider: ObjectTypeField<'postDivider'>;
		compStack: ObjectTypeField<'compStack'>;
		compGrid: ObjectTypeField<'compGrid'>;
		compBox: ObjectTypeField<'compBox'>;
		compTabs: ObjectTypeField<'compTabs'>;
		compAccordion: ObjectTypeField<'compAccordion'>;
		compCarousel: ObjectTypeField<'compCarousel'>;
		compMarquee: ObjectTypeField<'compMarquee'>;
		compLabel: ObjectTypeField<'compLabel'>;
		compHeading: ObjectTypeField<'compHeading'>;
		compText: ObjectTypeField<'compText'>;
		compImage: ObjectTypeField<'compImage'>;
		compPosts: ObjectTypeField<'compPosts'>;
		compIcon: ObjectTypeField<'compIcon'>;
		compDivider: ObjectTypeField<'compDivider'>;
		compTable: ObjectTypeField<'compTable'>;
		compForm: ObjectTypeField<'compForm'>;
		compMap: ObjectTypeField<'compMap'>;
		compVideo: ObjectTypeField<'compVideo'>;
		compEmbed: ObjectTypeField<'compEmbed'>;
		compButtons: ObjectTypeField<'compButtons'>;
		compList: ObjectTypeField<'compList'>;
		compStat: ObjectTypeField<'compStat'>;
		compQuote: ObjectTypeField<'compQuote'>;
		compRating: ObjectTypeField<'compRating'>;
		compShape: ObjectTypeField<'compShape'>;
		compLogos: ObjectTypeField<'compLogos'>;
		compCode: ObjectTypeField<'compCode'>;
		compSpace: ObjectTypeField<'compSpace'>;
	}
}
