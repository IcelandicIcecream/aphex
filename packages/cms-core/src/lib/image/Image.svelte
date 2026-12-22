<script lang="ts">
	import type { FocalPoint, ImageValue } from './types';
	import { findCrop } from './crops';

	/**
	 * Renders an Aphex image field as a single responsive `<img>`.
	 *
	 * Everything it needs — url, dimensions, srcset, default alt — is injected
	 * server-side by `assetService.injectAssetUrls`, so this component holds no
	 * knowledge of the width ladder, the config hash, or how a variant URL is
	 * built. That keeps one place responsible for addressing derivatives and
	 * ships nothing extra to the browser.
	 *
	 * Renders nothing at all when the value has no resolved url, rather than an
	 * `<img>` with an empty `src` — which browsers treat as a request for the
	 * current page and is a real, if quiet, waste of a round trip.
	 */
	interface Props {
		/** An image field value, after asset injection. */
		value: ImageValue | null | undefined;
		/**
		 * Overrides the alt text. Precedence is placement → asset → empty, so a
		 * decorative placement can pass `alt=""` and mean it.
		 */
		alt?: string;
		/**
		 * The `sizes` attribute. Without it a browser assumes the image occupies
		 * the full viewport width and will happily pick the largest candidate on
		 * a phone, which defeats the point of a srcset.
		 */
		sizes?: string;
		/**
		 * Above-the-fold hint. Switches off lazy loading and raises fetch
		 * priority — correct for an LCP image, wasteful for anything else.
		 */
		priority?: boolean;
		/**
		 * A named crop: `square`, `landscape`, `wide`, `portrait`, `banner`, `og`,
		 * or one from `images.crops` in `aphex.config.ts`. The photo fills that
		 * crop's shape at the width it's given, keeping the editor's focal point in
		 * view. Leave it off to show the whole photo.
		 */
		crop?: string;
		class?: string;
		[key: string]: unknown;
	}

	let {
		value,
		alt,
		sizes = '100vw',
		priority = false,
		crop,
		class: className,
		...rest
	}: Props = $props();

	const asset = $derived(value?.asset);
	const src = $derived(asset?.url);

	// Placement alt wins over the asset's default; an explicitly empty string is
	// preserved, since `alt=""` is the correct markup for a decorative image and
	// is meaningfully different from a missing alt.
	const resolvedAlt = $derived(alt ?? value?.alt ?? asset?.alt ?? '');

	function fraction(n: unknown): n is number {
		return typeof n === 'number' && Number.isFinite(n) && n >= 0 && n <= 1;
	}
	function point(p: { x?: unknown; y?: unknown } | null | undefined): FocalPoint | null {
		return p && fraction(p.x) && fraction(p.y) ? { x: p.x, y: p.y } : null;
	}

	// A named crop: the site's own, else a default, else none (the whole photo).
	const cropSize = $derived(findCrop(crop, asset?.crops));
	const aspectRatio = $derived(cropSize ? `${cropSize.width} / ${cropSize.height}` : undefined);

	// The focal point keeps what matters in view when the image is cropped
	// (`object-fit: cover`): this placement's own first, then the image's. Without
	// a crop, `object-position` changes nothing, so it's always safe to set.
	const focus = $derived(point(value?.hotspot) ?? point(asset?.focalPoint));
	const objectPosition = $derived(
		focus ? `${Math.round(focus.x * 1000) / 10}% ${Math.round(focus.y * 1000) / 10}%` : undefined
	);
</script>

{#if src}
	<img
		{src}
		alt={resolvedAlt}
		srcset={asset?.srcset || undefined}
		sizes={asset?.srcset ? sizes : undefined}
		width={cropSize?.width ?? (asset?.width || undefined)}
		height={cropSize?.height ?? (asset?.height || undefined)}
		loading={priority ? 'eager' : 'lazy'}
		fetchpriority={priority ? 'high' : undefined}
		decoding="async"
		class={className || undefined}
		{...rest}
		style:display={aspectRatio ? 'block' : undefined}
		style:aspect-ratio={aspectRatio}
		style:width={aspectRatio ? '100%' : undefined}
		style:height={aspectRatio ? 'auto' : undefined}
		style:object-fit={aspectRatio ? 'cover' : undefined}
		style:object-position={objectPosition}
	/>
{/if}
