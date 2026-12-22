/**
 * A heading with part of it in the accent: `We help artists find their footing in
 * their *musical journey*`. Asterisks, because an owner can type them in a plain
 * field and an agent writes them without being told about markup. Unpaired
 * asterisks are left as they are.
 */
export interface Segment {
	text: string;
	mark: boolean;
}

export function highlight(text: string | null | undefined): Segment[] {
	if (!text) return [];
	const segments: Segment[] = [];
	const pattern = /\*([^*]+)\*/g;
	let last = 0;
	for (const match of text.matchAll(pattern)) {
		if (match.index > last) segments.push({ text: text.slice(last, match.index), mark: false });
		segments.push({ text: match[1], mark: true });
		last = match.index + match[0].length;
	}
	if (last < text.length) segments.push({ text: text.slice(last), mark: false });
	return segments;
}
