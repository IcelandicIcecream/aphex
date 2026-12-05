import { THEMES } from './catalog';
import { DIRECTIONS } from './directions';
import { PALETTES } from './palettes';

/**
 * Taste signals from reviewing the gallery (/themes/gallery): a thumbs up or down
 * and a note on each style, added up by direction, palette and theme. Stored in
 * docs/theme-feedback.json, in the repo, so the next round of theme work
 * (docs/THEMES.md, "Cadence") starts from what was liked and what wasn't.
 */
export type Vote = 'up' | 'down';

export interface StyleVerdict {
	vote: Vote | null;
	note: string;
	at: string;
}

export interface FeedbackFile {
	/** The current verdict per style, keyed `theme/style`. */
	styles: Record<string, StyleVerdict>;
	/** Every change, oldest first: how taste moved, not just where it ended. */
	log: ({ key: string } & StyleVerdict)[];
}

export const EMPTY_FEEDBACK: FeedbackFile = { styles: {}, log: [] };

export interface Tally {
	id: string;
	name: string;
	up: number;
	down: number;
}

/** Votes added up by what the styles share: their direction, palette and theme. */
export function signals(feedback: FeedbackFile): {
	directions: Tally[];
	palettes: Tally[];
	themes: Tally[];
} {
	const tallies = {
		directions: new Map<string, Tally>(),
		palettes: new Map<string, Tally>(),
		themes: new Map<string, Tally>()
	};
	const count = (map: Map<string, Tally>, id: string, name: string, vote: Vote) => {
		const tally = map.get(id) ?? { id, name, up: 0, down: 0 };
		tally[vote] += 1;
		map.set(id, tally);
	};
	for (const theme of THEMES) {
		for (const preset of theme.presets) {
			const vote = feedback.styles[`${theme.id}/${preset.id}`]?.vote;
			if (!vote) continue;
			count(tallies.themes, theme.id, theme.name, vote);
			if (preset.direction)
				count(
					tallies.directions,
					preset.direction,
					DIRECTIONS.find((d) => d.id === preset.direction)?.name ?? preset.direction,
					vote
				);
			if (preset.palette)
				count(
					tallies.palettes,
					preset.palette,
					PALETTES.find((p) => p.id === preset.palette)?.name ?? preset.palette,
					vote
				);
		}
	}
	const sorted = (map: Map<string, Tally>) =>
		[...map.values()].sort((a, b) => b.up - b.down - (a.up - a.down));
	return {
		directions: sorted(tallies.directions),
		palettes: sorted(tallies.palettes),
		themes: sorted(tallies.themes)
	};
}

/** A stored file as data we trust: anything malformed is dropped. */
export function parseFeedback(input: unknown): FeedbackFile {
	if (!input || typeof input !== 'object') return structuredClone(EMPTY_FEEDBACK);
	const raw = input as Partial<FeedbackFile>;
	const verdict = (value: unknown): StyleVerdict | null => {
		if (!value || typeof value !== 'object') return null;
		const v = value as Partial<StyleVerdict>;
		return {
			vote: v.vote === 'up' || v.vote === 'down' ? v.vote : null,
			note: typeof v.note === 'string' ? v.note.slice(0, 2000) : '',
			at: typeof v.at === 'string' ? v.at : ''
		};
	};
	const styles: Record<string, StyleVerdict> = {};
	for (const [key, value] of Object.entries(raw.styles ?? {})) {
		const parsed = verdict(value);
		if (parsed) styles[key] = parsed;
	}
	const log = (Array.isArray(raw.log) ? raw.log : []).flatMap((entry) => {
		const parsed = verdict(entry);
		const key = (entry as { key?: unknown })?.key;
		return parsed && typeof key === 'string' ? [{ key, ...parsed }] : [];
	});
	return { styles, log };
}
