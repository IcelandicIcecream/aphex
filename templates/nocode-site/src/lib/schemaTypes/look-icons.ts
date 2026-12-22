import type { Component } from 'svelte';
import {
	AlignHorizontalSpaceBetween,
	ArrowUpToLine,
	Ban,
	Blend,
	CaseSensitive,
	CaseUpper,
	Circle,
	Columns2,
	Contrast,
	DoorClosed,
	Dot,
	Droplet,
	Film,
	FoldHorizontal,
	FoldVertical,
	Grid3x3,
	Grip,
	Heading,
	Heading1,
	Heading2,
	Heading3,
	Heading4,
	Highlighter,
	Images,
	Italic,
	Keyboard,
	Link2,
	Maximize,
	Menu,
	Minus,
	MoveDown,
	MoveHorizontal,
	PanelBottom,
	PanelTop,
	PanelTopOpen,
	Pause,
	Pill,
	Pin,
	RectangleEllipsis,
	RectangleHorizontal,
	RectangleVertical,
	Rows3,
	Slash,
	Sparkles,
	Spline,
	Square,
	SquareRoundCorner,
	Squircle,
	Sun,
	TextAlignCenter,
	TextAlignJustify,
	TextAlignStart,
	Type,
	Underline,
	UnfoldHorizontal,
	UnfoldVertical,
	Waves,
	Wind,
	Zap
} from '@lucide/svelte';
import type { Look } from '../themes/look';

type Icon = Component<{ class?: string }>;

/**
 * One icon per choice, shared by every place the same choice is offered: Site
 * style's Fine-tune, and a page's or a section's Width and spacing, so a choice
 * looks the same wherever an owner meets it.
 */

/** Automatic: no choice of its own, it follows the level above (Site style, the page). */
export const AUTOMATIC: Icon = Sparkles;

/**
 * A picture for each choice an icon can show, keyed by the stored value. Shown
 * beside the choice's name, never instead of it. A choice an icon can't depict
 * (button styles, colour roles, font pairings) is left as words.
 */
export const LOOK_ICONS: { [K in keyof Look]?: Partial<Record<Look[K], Icon>> } = {
	headings: {
		normal: Type,
		tight: FoldHorizontal,
		uppercase: CaseUpper,
		wide: UnfoldHorizontal,
		italic: Italic
	},
	scale: { quiet: Heading4, balanced: Heading3, bold: Heading2, huge: Heading1 },
	labels: { plain: CaseSensitive, caps: CaseUpper, mono: Keyboard },
	heads: { left: TextAlignStart, center: TextAlignCenter, split: Columns2 },
	corners: { square: Square, soft: SquareRoundCorner, round: Squircle, pill: Pill },
	buttonText: { plain: Type, heading: Heading },
	navText: { plain: Type, heading: Heading },
	spacing: { compact: FoldVertical, comfortable: TextAlignJustify, airy: UnfoldVertical },
	width: {
		narrow: RectangleVertical,
		regular: Square,
		wide: RectangleHorizontal,
		full: MoveHorizontal
	},
	rhythm: { flat: Minus, banded: Rows3, contrast: Contrast },
	divider: { none: Ban, line: Minus, slant: Slash, wave: Waves, swell: Spline },
	header: {
		simple: PanelTop,
		split: AlignHorizontalSpaceBetween,
		centered: TextAlignCenter,
		floating: RectangleEllipsis,
		inverse: Contrast
	},
	navHover: { underline: Underline, pill: Pill, highlight: Highlighter, dot: Dot },
	dropdown: { panel: PanelTopOpen, mega: Heading1, cards: Images },
	headerScroll: { sticky: Pin, hide: ArrowUpToLine, static: MoveDown },
	menu: { bar: PanelTop, fullscreen: Maximize, button: Menu },
	footer: { auto: Sparkles, surface: PanelBottom, inverse: Contrast },
	imageShape: { match: Link2, square: Square, round: Circle, arch: DoorClosed },
	imageTone: { natural: Sun, mono: Contrast, warm: Film, tint: Droplet },
	pattern: { none: Ban, dots: Grip, grid: Grid3x3, lines: Rows3, grain: Blend },
	motion: { none: Pause, subtle: Wind, lively: Zap }
};
