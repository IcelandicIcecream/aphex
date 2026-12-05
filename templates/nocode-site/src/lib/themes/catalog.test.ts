import { describe, expect, it } from 'vitest';
import { THEMES, presetFieldName, presetIdOf, resolveLook, shuffleLook } from './catalog';
import { DIRECTIONS } from './directions';
import { PALETTES } from './palettes';
import { PAIRINGS } from './fonts';
import { LOOK_KEYS, contrast, pickLook } from './look';

/**
 * The rules a theme, style, direction or palette must meet to ship
 * (docs/THEMES.md). They're what keeps the set from drifting back into one page
 * in different paint as it grows.
 */

const pairings = new Set(PAIRINGS.map((pairing) => pairing.id));

describe('directions', () => {
	it('have unique ids and only name pairings that exist', () => {
		expect(new Set(DIRECTIONS.map((d) => d.id)).size).toBe(DIRECTIONS.length);
		for (const direction of DIRECTIONS) {
			expect(direction.fonts.length, direction.id).toBeGreaterThan(0);
			for (const font of direction.fonts)
				expect(pairings.has(font), `${direction.id}: ${font}`).toBe(true);
		}
	});

	it('set only valid tokens', () => {
		for (const direction of DIRECTIONS) {
			const look = direction.look as Record<string, string>;
			expect(Object.keys(pickLook(look)).length, direction.id).toBe(Object.keys(look).length);
		}
	});

	it('each have at least one palette for their grounds', () => {
		for (const direction of DIRECTIONS) {
			expect(
				PALETTES.some((palette) => direction.grounds.includes(palette.ground)),
				direction.id
			).toBe(true);
		}
	});
});

describe('palettes', () => {
	it('have unique ids and readable text on both grounds', () => {
		expect(new Set(PALETTES.map((p) => p.id)).size).toBe(PALETTES.length);
		for (const { id, colours } of PALETTES) {
			expect(
				contrast(colours.text, colours.background),
				`${id}: text on background`
			).toBeGreaterThanOrEqual(4.5);
			expect(
				contrast(colours.text, colours.surface),
				`${id}: text on surface`
			).toBeGreaterThanOrEqual(4.5);
		}
	});
});

describe('themes', () => {
	it('have ids that can name a settings field (`<id>Preset`)', () => {
		for (const theme of THEMES)
			expect(theme.id, 'lowercase letters and digits only').toMatch(/^[a-z][a-z0-9]*$/);
	});

	it('offer at least three styles, each a whole, valid look', () => {
		for (const theme of THEMES) {
			expect(theme.presets.length, theme.id).toBeGreaterThanOrEqual(3);
			for (const preset of theme.presets) {
				const look = pickLook(preset.look);
				expect(Object.keys(look).sort(), `${theme.id}/${preset.id}`).toEqual(
					LOOK_KEYS.filter(
						(key) => preset.look[key] !== undefined && preset.look[key] !== ''
					).sort()
				);
				expect(preset.direction, `${theme.id}/${preset.id} has a direction`).toBeTruthy();
				expect(preset.palette, `${theme.id}/${preset.id} has a palette`).toBeTruthy();
			}
		}
	});

	it('spread their styles over at least three directions, and never repeat a direction and palette', () => {
		for (const theme of THEMES) {
			const directions = new Set(theme.presets.map((preset) => preset.direction));
			expect(directions.size, theme.id).toBeGreaterThanOrEqual(3);
			const pairs = theme.presets.map((preset) => `${preset.direction}+${preset.palette}`);
			expect(new Set(pairs).size, theme.id).toBe(pairs.length);
		}
	});

	it('give every style a different ground or accent from the others in its theme', () => {
		for (const theme of THEMES) {
			const paints = theme.presets.map(
				(preset) => `${preset.look.background}/${preset.look.accent}`
			);
			expect(new Set(paints).size, theme.id).toBe(paints.length);
		}
	});

	it('never reuse a style id, offered or retired', () => {
		for (const theme of THEMES) {
			const ids = [...theme.presets, ...theme.retired].map((preset) => preset.id);
			expect(new Set(ids).size, theme.id).toBe(ids.length);
		}
	});

	it('keep a retired style looking as it did for the sites that chose it', () => {
		for (const theme of THEMES) {
			for (const preset of theme.retired) {
				const settings = { theme: theme.id, [presetFieldName(theme.id)]: preset.id };
				expect(presetIdOf(settings), `${theme.id}/${preset.id}`).toBe(preset.id);
				const look = resolveLook(settings);
				expect(look.background).toBe(preset.look.background);
				expect(look.accent).toBe(preset.look.accent);
				expect(look.fonts).toBe(preset.look.fonts);
			}
		}
	});

	it('fall back to the first style for an unknown one', () => {
		const theme = THEMES[0];
		expect(presetIdOf({ theme: theme.id, [presetFieldName(theme.id)]: 'no-such-style' })).toBe(
			theme.presets[0].id
		);
	});
});

describe('shuffle', () => {
	it('is repeatable, valid, and pairs a direction with a palette made for it', () => {
		for (let seed = 1; seed <= 60; seed++) {
			const look = shuffleLook(seed);
			expect(shuffleLook(seed)).toEqual(look);
			expect(Object.keys(pickLook(look)).length).toBe(
				LOOK_KEYS.filter((key) => look[key] !== '').length
			);
			const palette = PALETTES.find(
				(p) => p.colours.background === look.background && p.colours.accent === look.accent
			);
			expect(palette, `seed ${seed}`).toBeTruthy();
			const direction = DIRECTIONS.find((d) =>
				Object.entries(d.look).every(([key, value]) => look[key as keyof typeof look] === value)
			);
			expect(direction && direction.grounds.includes(palette!.ground), `seed ${seed}`).toBe(true);
		}
	});
});
