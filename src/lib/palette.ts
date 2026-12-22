/**
 * The visitor's colour choice: the parties' official colours, or the colour-blind palette.
 * The choice is saved in the browser and set as `data-palette` on <html>. An inline script in
 * `src/app.html` applies a saved choice before the first paint, so the colours never flash.
 */
export const PALETTE_KEY = 'belgium-simulator.palette';
export const COLOR_BLIND = 'colour-blind';

export function isColorBlind(): boolean {
	return document.documentElement.dataset.palette === COLOR_BLIND;
}

export function setColorBlind(on: boolean): void {
	const root = document.documentElement;
	if (on) root.dataset.palette = COLOR_BLIND;
	else delete root.dataset.palette;
	try {
		if (on) localStorage.setItem(PALETTE_KEY, COLOR_BLIND);
		else localStorage.removeItem(PALETTE_KEY);
	} catch {
		// Storage can be unavailable (private mode, blocked cookies); the choice then lasts for the visit.
	}
}
