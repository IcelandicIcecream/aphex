/** How far through a moving picture to stop: past its empty start, before it starts over. */
const SETTLED = 0.75;

/** A video stopped partway, with what it shows there ready to draw. */
export async function settledVideo(video: HTMLVideoElement): Promise<void> {
	video.autoplay = false;
	video.preload = 'auto';
	if (video.readyState < HTMLMediaElement.HAVE_METADATA) {
		await new Promise((resolve, reject) => {
			video.addEventListener('loadedmetadata', resolve, { once: true });
			video.addEventListener('error', reject, { once: true });
		});
	}
	video.pause();
	if (!Number.isFinite(video.duration)) return;
	const there = new Promise((resolve) => video.addEventListener('seeked', resolve, { once: true }));
	video.currentTime = video.duration * SETTLED;
	await there;
}

/**
 * A moving picture (an animated WebP or GIF) drawn as one settled frame, as a still to
 * put in its place, or null when it doesn't move. Left alone it's caught wherever it
 * happens to be, often on an empty first frame. Chromium only, which is what
 * photographs a page.
 */
export async function settledFrame(url: string): Promise<string | null> {
	if (!('ImageDecoder' in globalThis)) return null;
	const response = await fetch(url);
	const type = (response.headers.get('content-type') ?? '').split(';')[0].trim();
	if (!response.ok || !response.body || !/^image\/(webp|gif|avif|png)$/.test(type)) return null;
	const decoder = new ImageDecoder({ type, data: await response.arrayBuffer() });
	try {
		await decoder.tracks.ready;
		const track = decoder.tracks.selectedTrack;
		if (!track?.animated || track.frameCount < 2) return null;
		const { image } = await decoder.decode({
			frameIndex: Math.floor((track.frameCount - 1) * SETTLED)
		});
		const canvas = document.createElement('canvas');
		canvas.width = image.displayWidth;
		canvas.height = image.displayHeight;
		canvas.getContext('2d')?.drawImage(image, 0, 0);
		image.close();
		return canvas.toDataURL('image/png');
	} finally {
		decoder.close();
	}
}
