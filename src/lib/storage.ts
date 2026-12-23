/** Choices saved in the browser. The storage can be unavailable (private mode, blocked cookies). */
export const LANGUAGE_KEY = 'belgium-simulator.lang';
/** Also read by the inline script in `src/app.html`. */
export const PALETTE_KEY = 'belgium-simulator.palette';

export function readStored(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

export function store(key: string, value: string): void {
	try {
		localStorage.setItem(key, value);
	} catch {
		// The choice then only lasts for the visit.
	}
}
