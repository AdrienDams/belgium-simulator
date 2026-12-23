import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

// The poll data changes every week, so these tests read seat counts from the page instead of
// hard-coding them.

const ARIZONA = '?c=vooruit.le.cdv.mr.nva';

/** Links that set every seat, as [nl, fr], so that the coalition's result does not depend on the poll. */
function link(coalition: string, seats: Record<string, [number, number]>): string {
	const ids = 'pvda-ptb ecolo groen ps vooruit defi le cdv anders mr nva vb others'.split(' ');
	const all = ids.map((id) => [id, ...(seats[id] ?? [0, 0])].join('_'));
	return `?c=${coalition}&s=${all.join('.')}`;
}
const MAJORITY = link('mr.nva', { nva: [80, 0], mr: [0, 70] });
const WEAK_NL = link('mr.nva', { nva: [10, 0], vb: [50, 0], mr: [0, 90] });
const WEAK_FR = link('mr.nva', { nva: [80, 0], mr: [0, 10], ps: [0, 60] });

const party = (page: Page, name: string) =>
	page.getByRole('button', { name: new RegExp(`^${name}\\b`) });
const card = (page: Page, id: string) => page.locator(`li[data-party-id="${id}"]`);
const seats = (page: Page, id: string) => page.locator(`#summary circle[data-party="${id}"]`);
const summary = (page: Page) => page.locator('#summary');
const status = (page: Page) => page.locator('[data-majority-status]');

async function seatsOf(button: Locator): Promise<number> {
	return Number(/\d+/.exec((await button.locator('.sr-only').last().textContent()) ?? '')?.[0]);
}

test.describe('language', () => {
	test.use({ locale: 'fr-BE' });

	test('follows the browser, then the choice of the visitor', async ({ page }) => {
		await page.goto('./');
		await expect(page).toHaveURL(/\/fr\/$/);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Simulateur de coalition');

		await page.getByRole('button', { name: /^Arizona/ }).click();
		await page.getByRole('link', { name: /Deutsch/ }).click();
		await expect(page).toHaveURL(/\/de\/\?c=vooruit\.le\.cdv\.mr\.nva$/);
		await expect(page.locator('html')).toHaveAttribute('lang', 'de');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Koalitionssimulator');
		await expect(party(page, 'N-VA')).toHaveAttribute('aria-pressed', 'true');

		await page.goto('./');
		await expect(page).toHaveURL(/\/de\/$/);
	});
});

test.describe('coalition', () => {
	test('adds up the seats of the selected parties', async ({ page }) => {
		await page.goto('en/');
		const filled = page.locator('#summary circle.active');
		await expect(filled).toHaveCount(0);

		const nva = party(page, 'N-VA');
		const mr = party(page, 'MR');
		const total = (await seatsOf(nva)) + (await seatsOf(mr));
		await nva.click();
		await mr.click();
		await expect(filled).toHaveCount(total);
		await expect(page).toHaveURL(/\?c=mr\.nva$/);
		// The live status read to screen readers.
		await expect(summary(page)).toContainText(
			`${total} seats out of 150. ${76 - total} seats short of a majority.`
		);

		await page.getByRole('button', { name: 'Clear coalition' }).click();
		await expect(filled).toHaveCount(0);
		await expect(page).toHaveURL(/\/en\/$/);
		await expect(summary(page)).toContainText('0 seats out of 150.');
	});

	test('starts from a known coalition', async ({ page }) => {
		await page.goto('en/');
		const arizona = page.getByRole('button', { name: /^Arizona/ });
		await arizona.click();
		await expect(arizona).toHaveAttribute('aria-pressed', 'true');
		await expect(page).toHaveURL(new RegExp(ARIZONA.replace('?', '\\?')));

		await page.getByText('Start from a known coalition').click();
		await expect(arizona).toBeHidden();
	});

	const statuses = {
		en: ['No majority', 'Majority reached', 'Too few NL seats', 'Too few FR seats'],
		fr: ['Pas de majorité', 'Majorité atteinte', "Trop peu d'élus NL", "Trop peu d'élus FR"],
		nl: ['Geen meerderheid', 'Meerderheid bereikt', 'Te weinig NL-zetels', 'Te weinig FR-zetels'],
		de: ['Keine Mehrheit', 'Mehrheit erreicht', 'Zu wenige NL-Sitze', 'Zu wenige FR-Sitze']
	};
	for (const [lang, texts] of Object.entries(statuses)) {
		test(`shows the majority status with an icon and text (${lang})`, async ({ page }) => {
			const icons = ['x', 'check', 'triangle-alert', 'triangle-alert'];
			for (const [i, query] of ['', MAJORITY, WEAK_NL, WEAK_FR].entries()) {
				await page.goto(`${lang}/${query}`);
				await expect(status(page)).toHaveText(texts[i]!);
				await expect(status(page).locator(`svg.lucide-${icons[i]}`)).toHaveCount(1);
			}
		});
	}
});

test('seats can be edited and reset', async ({ page }) => {
	await page.goto('en/');
	await page.getByRole('button', { name: 'Edit seats' }).click();
	const nva = page.getByRole('spinbutton', { name: 'Seats for N-VA (Dutch-speaking group)' });
	const removeNva = page.getByRole('button', { name: 'Remove one seat from N-VA' });
	const addVb = page.getByRole('button', { name: 'Add one seat to VB' });
	const before = Number(await nva.inputValue());
	await expect(addVb).toBeDisabled();

	await removeNva.click();
	await expect(nva).toHaveValue(String(before - 1));
	await expect(summary(page)).toContainText('1 seat is unallocated.');
	await addVb.click();
	await expect(summary(page)).not.toContainText('seat is unallocated');
	await expect(page).toHaveURL(/s=/);

	// More seats than there are left: the field shows what was stored.
	await nva.fill('999');
	await nva.press('Tab');
	await expect(nva).toHaveValue(String(before - 1));

	await summary(page).getByRole('button', { name: 'Reset to latest poll' }).click();
	await expect(nva).toHaveValue(String(before));
	await expect(page).not.toHaveURL(/s=/);
});

test('a shared link reproduces the coalition and the seats', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	const stale = page.getByText('This link was made with an older poll.');
	await page.goto(`en/${ARIZONA}&s=nva_10_0`);
	await expect(party(page, 'N-VA')).toContainText('10');
	await expect(stale).toHaveCount(0);

	await page.getByRole('button', { name: 'Share' }).click();
	await expect(summary(page).getByRole('status')).toHaveText('Link copied');
	const copied = await page.evaluate(() => navigator.clipboard.readText());
	expect(copied).toContain(`en/${ARIZONA}&s=nva_10_0&p=`);

	await page.goto('en/?c=nva&s=nva_10_0&p=ipsos-2020-01-01');
	await expect(stale).toBeVisible();
});

test('links to the poll page and to the method', async ({ page }) => {
	await page.goto('en/');
	await expect(page.locator('#poll a')).toHaveCount(1);
	await expect(page.locator('#poll a')).toHaveAttribute('href', /wikipedia\.org\/.*&oldid=\d+$/);
	await expect(page.getByRole('contentinfo').getByRole('link')).toHaveAttribute('href', /#readme$/);
});

test.describe('highlighting', () => {
	/** Every seat of the party, and its card, stand out, and nothing else does. */
	async function expectHighlighted(page: Page, id: string | null) {
		const count = id ? await seats(page, id).count() : 0;
		await expect(page.locator('#summary circle.highlighted')).toHaveCount(count);
		await expect(page.locator('li.highlighted')).toHaveCount(id ? 1 : 0);
		if (!id) return;
		await expect(seats(page, id).and(page.locator('.highlighted'))).toHaveCount(count);
		await expect(card(page, id)).toHaveClass(/\bhighlighted\b/);
	}

	test('follows the mouse in the chamber and in the list', async ({ page, isMobile }) => {
		test.skip(isMobile, 'no hover on a touch screen');
		await page.goto(`en/${ARIZONA}`);
		await expect(seats(page, 'nva').first()).toHaveCSS('fill-opacity', '1');

		// VB is not in the coalition: its seats are filled while highlighted. The others stay as they are.
		await seats(page, 'vb').nth(3).hover();
		await expectHighlighted(page, 'vb');
		await expect(seats(page, 'vb').first()).toHaveCSS('fill-opacity', '1');
		await expect(seats(page, 'nva').first()).toHaveCSS('fill-opacity', '1');
		await expect(seats(page, 'ps').first()).toHaveCSS('fill-opacity', '0.16');
		await status(page).hover();
		await expectHighlighted(page, null);

		await card(page, 'mr').hover();
		await expectHighlighted(page, 'mr');
		// A click focuses the button, but the highlight still ends with the hover.
		await party(page, 'MR').click();
		await page.mouse.move(1, 1);
		await expectHighlighted(page, null);
	});

	test('follows the keyboard focus', async ({ page }) => {
		await page.goto(`en/${ARIZONA}`);
		await page.getByRole('button', { name: 'Edit seats' }).focus();
		await page.keyboard.press('Tab');
		await expectHighlighted(page, 'pvda-ptb');
		await page.keyboard.press('Tab');
		await expectHighlighted(page, 'ecolo');
		await page.keyboard.press('Shift+Tab');
		await page.keyboard.press('Shift+Tab');
		await expectHighlighted(page, null);
	});

	test('lasts from one tap to the next', async ({ page, isMobile }) => {
		test.skip(!isMobile, 'taps are tested on the phone');
		await page.goto(`en/${ARIZONA}`);
		await seats(page, 'nva').nth(5).tap();
		await expectHighlighted(page, 'nva');
		await seats(page, 'vb').first().tap();
		await expectHighlighted(page, 'vb');
		await page.getByRole('heading', { name: 'Your coalition' }).tap();
		await expectHighlighted(page, null);
		// A tap on a card only selects the party.
		await party(page, 'VB').tap();
		await expect(party(page, 'VB')).toHaveAttribute('aria-pressed', 'true');
		await expectHighlighted(page, null);
	});
});

test('the colour-blind mode changes the palette, adds hatching and is remembered', async ({
	page
}) => {
	await page.goto('en/');
	const toggle = page.getByRole('switch', { name: 'Colour-blind mode' });
	const fill = () =>
		seats(page, 'vb')
			.first()
			.evaluate((el) => getComputedStyle(el).fill);
	await expect(toggle).toHaveAttribute('aria-checked', 'false');
	expect(await fill()).toBe('rgb(255, 229, 0)');

	await toggle.click();
	await expect(toggle).toHaveAttribute('aria-checked', 'true');
	expect(await fill()).toMatch(/^url\(.*hatch-vb/);
	await page.reload();
	await expect(toggle).toHaveAttribute('aria-checked', 'true');
	expect(await fill()).toMatch(/^url\(.*hatch-vb/);

	await toggle.click();
	await page.reload();
	await expect(toggle).toHaveAttribute('aria-checked', 'false');
	expect(await fill()).toBe('rgb(255, 229, 0)');
});

test.describe('accessibility', () => {
	test('can be used with the keyboard', async ({ page }) => {
		await page.goto('en/');
		await page.keyboard.press('Tab');
		await expect(page.getByRole('link', { name: 'Skip to the simulator' })).toBeFocused();

		for (const control of [party(page, 'N-VA'), page.getByRole('button', { name: /^Arizona/ })]) {
			await control.focus();
			await page.keyboard.press('Enter');
			await expect(control).toHaveAttribute('aria-pressed', 'true');
		}
		const toggle = page.getByRole('switch', { name: 'Colour-blind mode' });
		await toggle.focus();
		await page.keyboard.press('Space');
		await expect(toggle).toHaveAttribute('aria-checked', 'true');
	});

	// White text on several official party colours falls short of 4.5:1. They are shown as is, so the
	// party badges are only checked in the colour-blind mode.
	const excluded = { official: ['[data-party-chip]', '[data-party-mark]'], 'colour-blind': [] };
	for (const [palette, selectors] of Object.entries(excluded)) {
		test(`has no detectable violations with the ${palette} palette`, async ({ page }) => {
			await page.addInitScript(
				(palette) => localStorage.setItem('belgium-simulator.palette', palette),
				palette
			);
			// Without transitions: a button that is still changing colour would fail the contrast check.
			await page.emulateMedia({ reducedMotion: 'reduce' });
			await page.goto(`en/${ARIZONA}&s=nva_10_0`);
			await page.getByRole('button', { name: 'Edit seats' }).click();
			const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']);
			for (const selector of selectors) builder.exclude(selector);
			const { violations } = await builder.analyze();
			expect(violations.map((v) => `${v.help}: ${v.nodes.map((n) => n.target)}`)).toEqual([]);
		});
	}
});

test.describe('layout', () => {
	for (const lang of ['en', 'fr', 'nl', 'de']) {
		test(`fits phone, tablet and desktop widths (${lang})`, async ({ page, isMobile }) => {
			test.skip(isMobile, 'widths are set explicitly');
			for (const width of [360, 768, 1280]) {
				await page.setViewportSize({ width, height: 900 });
				await page.goto(`${lang}/${WEAK_NL}`);
				await expect(status(page).locator('.lucide-triangle-alert')).toBeVisible();
				await page.locator('button:has(.lucide-pencil)').click();
				const findProblems = () => {
					const found: string[] = [];
					const overlap = (a: Element, b: Element) => {
						const [p, q] = [a.getBoundingClientRect(), b.getBoundingClientRect()];
						return p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom;
					};
					const all = (selector: string) => [...document.querySelectorAll(selector)];
					const [root, title, nav, status] = ['html', 'h1', 'nav', '[data-majority-status]'].map(
						(selector) => document.querySelector(selector)!
					);

					if (root!.scrollWidth > root!.clientWidth) found.push('the page scrolls horizontally');
					for (const el of all('h1, h2, button, label, [data-party-chip]')) {
						if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
							found.push(`text overflows: ${el.textContent?.trim()}`);
					}
					if (overlap(title!, nav!)) found.push('the title overlaps the language links');
					if (all('#summary circle').some((seat) => overlap(seat, status!)))
						found.push('the majority status overlaps a seat');
					const chamber = document.querySelector('.chamber')!;
					if (chamber.scrollWidth > chamber.clientWidth) found.push('the chamber overflows');
					return found;
				};
				await page.evaluate(() => window.scrollTo(0, 0));
				await expect(page.locator('.pinned')).toHaveCount(0);
				expect(await page.evaluate(findProblems), `at ${width}px`).toEqual([]);
				if (width >= 1024) continue;
				await page.evaluate(() => window.scrollTo(0, 10_000));
				await expect(page.locator('.pinned')).toHaveCount(1);
				expect(await page.evaluate(findProblems), `at ${width}px, scrolled`).toEqual([]);
			}
		});
	}

	test('keeps a smaller chamber in view on small screens', async ({ page, isMobile }) => {
		test.skip(!isMobile, 'only on small screens');
		await page.goto('en/');
		const chamber = page.locator('.chamber');
		const meters = page.locator('[data-majority-marker]');
		const box = async () => (await chamber.locator('svg[role="img"]').boundingBox())!;
		const full = await box();

		const scrollTo = (y: number) => page.evaluate((y) => window.scrollTo(0, y), y);
		await scrollTo(10_000);
		await expect(chamber).toHaveClass(/\bpinned\b/);
		await expect(chamber).toBeInViewport({ ratio: 1 });
		await expect(meters).not.toBeInViewport();
		const small = await box();
		expect(small.height).toBeLessThan(full.height / 2);

		// It follows the choice of parties and stays where it is, whatever the length of the status.
		await party(page, 'VB').tap();
		await expect(chamber.locator('circle.active')).toHaveCount(await seatsOf(party(page, 'VB')));
		for (const query of [MAJORITY, WEAK_NL]) {
			await page.goto(`en/${query}`);
			await scrollTo(10_000);
			await expect(chamber).toHaveClass(/\bpinned\b/);
			expect(await box()).toEqual(small);
		}

		// Back at the top, the chamber has its full size and its place in the page again.
		await scrollTo(0);
		await expect(chamber).not.toHaveClass(/\bpinned\b/);
		expect(await box()).toEqual(full);
	});
});
