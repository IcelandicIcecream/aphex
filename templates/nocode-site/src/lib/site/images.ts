/** Whether an image field holds a photograph that resolved to a file. */
export function hasImage(value: { asset?: { url?: string } | null } | null | undefined): boolean {
	return Boolean(value?.asset?.url);
}
