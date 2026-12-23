import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';

// The poll data changes every week, so these tests read seat counts from the page instead of
// hard-coding them.

const STORAGE_KEY = 'belgium-simulator.lang';

function party(page: Page, name: string): Locator {
	return page.getByRole('button', {
		name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)
	});
}

async function seatsOf(button: Locator): Promise<number> {
	const label = (await button.locator('.sr-only').last().textContent()) ?? '';
	return Number(/\d+/.exec(label)?.[0]);
}

/** The `s` parameter that gives these seats [nl, fr], and none to the other parties. */
function seatLink(seats: Record<string, [number, number]>): string {
	const ids = 'pvda-ptb ecolo groen ps vooruit defi le cdv anders mr nva vb others'.split(' ');
	return ids.map((id) => [id, ...(seats[id] ?? [0, 0])].join('_')).join('.');
}

const summary = (page: Page) => page.locator('#summary');

/** Links with all seats set, so that the coalition has a majority but too few seats in one group. */
const WEAK_NL = '?c=mr.nva&s=' + seatLink({ nva: [10, 0], vb: [50, 0], mr: [0, 90] });
const WEAK_FR = '?c=mr.nva&s=' + seatLink({ nva: [80, 0], mr: [0, 10], ps: [0, 60] });

const ALL_PARTIES = '?c=pvda-ptb.ecolo.groen.ps.vooruit.defi.le.cdv.anders.mr.nva.vb';

test.describe('language', () => {
	test.describe('with a French-speaking browser', () => {
		test.use({ locale: 'fr-BE' });

		test('the root redirects to the browser language', async ({ page }) => {
			await page.goto('./');
			await expect(page).toHaveURL(/\/fr\/$/);
			await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
			await expect(page.getByRole('heading', { level: 1 })).toHaveText('Simulateur de coalition');
		});
	});

	test('a stored choice wins over the browser language', async ({ page }) => {
		await page.addInitScript((key) => localStorage.setItem(key, 'nl'), STORAGE_KEY);
		await page.goto('./');
		await expect(page).toHaveURL(/\/nl\/$/);
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Coalitiesimulator');
	});

	test('switching language keeps the coalition and is remembered', async ({ page }) => {
		await page.goto('en/');
		await page.getByRole('button', { name: /^Arizona/ }).click();
		await expect(page).toHaveURL(/\?c=vooruit\.le\.cdv\.mr\.nva$/);

		await page.getByRole('link', { name: /Deutsch/ }).click();
		await expect(page).toHaveURL(/\/de\/\?c=vooruit\.le\.cdv\.mr\.nva$/);
		await expect(page.locator('html')).toHaveAttribute('lang', 'de');
		await expect(page.getByRole('heading', { level: 1 })).toHaveText('Koalitionssimulator');
		await expect(page.getByRole('button', { name: /^Arizona/ })).toHaveAttribute(
			'aria-pressed',
			'true'
		);

		await page.goto('./');
		await expect(page).toHaveURL(/\/de\/$/);
	});
});

test.describe('coalition', () => {
	test('adds up the seats of the selected parties', async ({ page }) => {
		await page.goto('en/');
		const nva = party(page, 'N-VA');
		const mr = party(page, 'MR');
		const total = (await seatsOf(nva)) + (await seatsOf(mr));

		await nva.click();
		await mr.click();
		await expect(nva).toHaveAttribute('aria-pressed', 'true');
		// The live status read to screen readers.
		await expect(summary(page)).toContainText(`${total} seats out of 150`);
		await expect(summary(page)).toContainText(`${76 - total} seats short of a majority`);
		await expect(page.locator('[data-majority-status]')).toHaveText('No majority');
		await expect(page).toHaveURL(/\?c=mr\.nva$/);

		await mr.click();
		await expect(mr).toHaveAttribute('aria-pressed', 'false');
		await expect(page).toHaveURL(/\?c=nva$/);
	});

	test('reports a majority in the Chamber and in both language groups', async ({ page }) => {
		await page.goto('en/');
		const buttons = page
			.getByRole('region', { name: 'Parties' })
			.getByRole('list')
			.getByRole('button');
		const count = await buttons.count();
		for (let i = 0; i < count; i++) await buttons.nth(i).click();
		await expect(summary(page)).toContainText('150 seats out of 150. Majority reached.');
		await expect(summary(page)).toContainText(/Dutch-speaking group: [^.]*, Majority\./);
		await expect(summary(page)).toContainText(/French-speaking group: [^.]*, Majority\./);
		await expect(page.locator('[data-majority-marker]')).toHaveText('76');
		await expect(page.locator('[data-majority-status]')).toHaveText('Majority reached');
	});

	test('shows the majority status with an icon, not colour alone, in every language', async ({
		page
	}) => {
		const statuses = {
			en: ['No majority', 'Majority reached', 'Too few NL seats', 'Too few FR seats'],
			fr: ['Pas de majorité', 'Majorité atteinte', "Trop peu d'élus NL", "Trop peu d'élus FR"],
			nl: ['Geen meerderheid', 'Meerderheid bereikt', 'Te weinig NL-zetels', 'Te weinig FR-zetels'],
			de: ['Keine Mehrheit', 'Mehrheit erreicht', 'Zu wenige NL-Sitze', 'Zu wenige FR-Sitze']
		};
		for (const [lang, [none, reached, weakNl, weakFr]] of Object.entries(statuses)) {
			await page.goto(`${lang}/`);
			const status = page.locator('[data-majority-status]');
			await expect(status).toHaveText(none!);
			await expect(status.locator('svg.lucide-x')).toHaveCount(1);
			await page.goto(`${lang}/${ALL_PARTIES}`);
			await expect(status).toHaveText(reached!);
			await expect(status.locator('svg.lucide-check')).toHaveCount(1);
			for (const [link, text] of [
				[WEAK_NL, weakNl],
				[WEAK_FR, weakFr]
			]) {
				await page.goto(`${lang}/${link}`);
				await expect(status).toHaveText(text!);
				await expect(status.locator('svg.lucide-triangle-alert')).toHaveCount(1);
			}
		}
	});

	test('announces a cleared coalition to screen readers', async ({ page }) => {
		await page.goto('en/');
		await party(page, 'N-VA').click();
		await page.getByRole('button', { name: 'Clear coalition' }).click();
		await expect(summary(page).locator('[aria-live]')).toContainText(
			'0 seats out of 150. 76 seats short of a majority.'
		);
	});

	test('applies and clears a preset', async ({ page }) => {
		await page.goto('en/');
		const arizona = page.getByRole('button', { name: /^Arizona/ });
		await arizona.click();
		await expect(arizona).toHaveAttribute('aria-pressed', 'true');
		for (const name of ['N-VA', 'MR', 'LE', 'Vooruit', 'CD&V']) {
			await expect(party(page, name)).toHaveAttribute('aria-pressed', 'true');
		}
		await page.getByRole('button', { name: 'Clear coalition' }).click();
		await expect(arizona).toHaveAttribute('aria-pressed', 'false');
		await expect(page).toHaveURL(/\/en\/$/);
	});

	test('lists "Others" only when it has seats', async ({ page }) => {
		// This site's calculation never gives "Others" a seat.
		await page.goto('en/?src=calc');
		await expect(party(page, 'N-VA')).toBeVisible();
		await expect(party(page, 'Others')).toHaveCount(0);

		await page.goto('en/?s=' + seatLink({ nva: [80, 0], mr: [0, 60], others: [0, 10] }));
		await expect(party(page, 'Others')).toBeVisible();
	});
});

test.describe('seat editing', () => {
	test('moves seats through the unallocated pool and resets to the poll', async ({ page }) => {
		await page.goto('en/');
		await page.getByRole('button', { name: 'Edit seats' }).click();
		const nva = page.getByRole('spinbutton', { name: 'Seats for N-VA (Dutch-speaking group)' });
		const before = Number(await nva.inputValue());
		const addVb = page.getByRole('button', { name: 'Add one seat to VB (Dutch-speaking group)' });
		await expect(addVb).toBeDisabled();

		await page
			.getByRole('button', { name: 'Remove one seat from N-VA (Dutch-speaking group)' })
			.click();
		await expect(nva).toHaveValue(String(before - 1));
		await expect(summary(page)).toContainText('1 seat is unallocated.');

		await addVb.click();
		await expect(summary(page)).not.toContainText('seat is unallocated');
		await expect(addVb).toBeDisabled();
		await expect(page).toHaveURL(/s=/);

		// Typing more seats than the pool holds is clamped.
		await nva.fill('999');
		await nva.press('Tab');
		await expect(nva).toHaveValue(String(before - 1));

		await summary(page).getByRole('button', { name: 'Reset to latest poll' }).click();
		await expect(nva).toHaveValue(String(before));
		await expect(page).not.toHaveURL(/s=/);
	});
});

test.describe('sharing', () => {
	test('opens a shared link with a coalition and edited seats', async ({ page }) => {
		await page.goto('en/?c=mr.nva&s=nva_10_0');
		await expect(party(page, 'N-VA')).toHaveAttribute('aria-pressed', 'true');
		await expect(party(page, 'MR')).toHaveAttribute('aria-pressed', 'true');
		await expect(party(page, 'N-VA')).toContainText('10');
		await expect(summary(page).getByRole('button', { name: 'Reset to latest poll' })).toBeVisible();
		await expect(page.getByText('This link was made with an older poll.')).toHaveCount(0);
	});

	test('warns when a link was made with an older poll', async ({ page }) => {
		await page.goto('en/?c=nva&s=nva_10_0&p=ipsos-2020-01-01');
		await expect(
			page.getByText('This link was made with an older poll.', { exact: false })
		).toBeVisible();
	});

	test('copies a link that reproduces the coalition', async ({ page, context }) => {
		await context.grantPermissions(['clipboard-read', 'clipboard-write']);
		await page.goto('en/');
		await page.getByRole('button', { name: /^Vivaldi/ }).click();
		await page.getByRole('button', { name: 'Share' }).click();
		await expect(summary(page).getByRole('status')).toHaveText('Link copied');
		const copied = await page.evaluate(() => navigator.clipboard.readText());
		expect(new URL(copied).search).toBe('?c=ecolo.groen.ps.vooruit.cdv.anders.mr');
	});
});

test.describe('design', () => {
	test('lists the known coalitions open below the parties, and lets you collapse them', async ({
		page
	}) => {
		await page.goto('en/');
		const arizona = page.getByRole('button', { name: /^Arizona/ });
		await expect(arizona).toBeVisible();
		const presets = page.locator('#presets').boundingBox();
		const parties = page.getByRole('region', { name: 'Parties' }).boundingBox();
		expect((await presets)!.y).toBeGreaterThan((await parties)!.y);

		await page.getByText('Start from a known coalition').click();
		await expect(arizona).toBeHidden();
	});

	test('draws every preset party as an identical badge with a centred label', async ({ page }) => {
		await page.goto('en/');
		const chips = page.locator('[data-party-chip]');
		await expect(chips.first()).toBeVisible();
		const boxes = await chips.evaluateAll((elements) =>
			elements.map((chip) => {
				const outer = chip.getBoundingClientRect();
				const inner = chip.firstElementChild!.getBoundingClientRect();
				return {
					width: outer.width,
					height: outer.height,
					dx: inner.left + inner.width / 2 - (outer.left + outer.width / 2),
					dy: inner.top + inner.height / 2 - (outer.top + outer.height / 2),
					fits: chip.scrollWidth <= chip.clientWidth
				};
			})
		);
		for (const box of boxes) {
			expect(box.width).toBe(boxes[0]!.width);
			expect(box.height).toBe(boxes[0]!.height);
			expect(Math.abs(box.dx)).toBeLessThanOrEqual(0.5);
			expect(Math.abs(box.dy)).toBeLessThanOrEqual(0.5);
			expect(box.fits).toBe(true);
		}
	});

	test('shows an empty chamber until a party is picked', async ({ page }) => {
		await page.goto('en/');
		const filled = page.locator('#summary circle.active');
		await expect(filled).toHaveCount(0);
		await expect(page.locator('#summary circle[data-party]').first()).toHaveCSS(
			'fill-opacity',
			'0.16'
		);

		const nva = party(page, 'N-VA');
		await nva.click();
		await expect(filled).toHaveCount(await seatsOf(nva));
		await expect(page.locator('#summary circle.active:not([data-party="nva"])')).toHaveCount(0);
	});

	test('links the poll only to the Wikipedia revision it was read from', async ({ page }) => {
		await page.goto('en/');
		const links = page.locator('#poll a');
		await expect(links).toHaveCount(1);
		await expect(links).toHaveText('Wikipedia polling table (revision used)');
		await expect(links).toHaveAttribute('href', /^https:\/\/en\.wikipedia\.org\/.*&oldid=\d+$/);
	});

	test('links to the method in the README from the footer', async ({ page }) => {
		await page.goto('en/');
		await expect(
			page
				.getByRole('contentinfo')
				.getByRole('link', { name: 'Method, sources and limitations: GitHub' })
		).toHaveAttribute('href', /github\.com\/.+#readme$/);
	});
});

test.describe('highlighting', () => {
	const ARIZONA = 'en/?c=vooruit.le.cdv.mr.nva';
	const seats = (page: Page, id: string) => page.locator(`#summary circle[data-party="${id}"]`);
	const card = (page: Page, id: string) => page.locator(`li[data-party-id="${id}"]`);
	const highlights = (page: Page) => page.locator('#summary circle.highlighted, li.highlighted');

	/**
	 * How every seat and card other than those of `id` looks, to check that they do not change.
	 * Read once the coalition from the link is shown and its transitions are over.
	 */
	const others = async (page: Page, id: string) => {
		await expect(party(page, 'N-VA')).toHaveAttribute('aria-pressed', 'true');
		await page.waitForFunction(() =>
			document.getAnimations().every((a) => a.playState !== 'running')
		);
		return page.evaluate((id) => {
			const look = (el: Element) => {
				const style = getComputedStyle(el);
				return [style.opacity, style.fillOpacity, style.strokeOpacity, style.color, style.filter];
			};
			const seats = [...document.querySelectorAll(`#summary circle:not([data-party="${id}"])`)];
			const cards = [
				...document.querySelectorAll(`li[data-party-id]:not([data-party-id="${id}"])`)
			];
			return [...seats, ...cards, ...cards.map((c) => c.querySelector('button > span')!)].map(look);
		}, id);
	};

	async function centre(locator: Locator) {
		const box = (await locator.boundingBox())!;
		return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
	}

	async function moveTo(page: Page, locator: Locator) {
		const { x, y } = await centre(locator);
		await page.mouse.move(x, y);
	}

	/** Positions of the cards and the chamber, to check that highlighting moves nothing. */
	const layout = (page: Page) =>
		page.evaluate(() =>
			[...document.querySelectorAll('li[data-party-id], #summary svg')].map((el) => {
				const { x, y, width, height } = el.getBoundingClientRect();
				return [x, y, width, height].map(Math.round).join(' ');
			})
		);

	/** Every seat of `id`, and its card, stand out; nothing else does. */
	async function expectHighlighted(page: Page, id: string) {
		const count = await seats(page, id).count();
		expect(count).toBeGreaterThan(0);
		await expect(page.locator('#summary circle.highlighted')).toHaveCount(count);
		await expect(seats(page, id).and(page.locator('.highlighted'))).toHaveCount(count);
		await expect(card(page, id)).toHaveClass(/\bhighlighted\b/);
		await expect(page.locator('li.highlighted')).toHaveCount(1);
	}

	test('hovering a seat highlights its party, and its card', async ({ page, isMobile }) => {
		test.skip(isMobile, 'no hover on a touch screen');
		await page.goto(ARIZONA);
		const before = await layout(page);
		const rest = await others(page, 'vb');

		// VB is not in the coalition: its seats are shown in full while highlighted.
		await moveTo(page, seats(page, 'vb').nth(3));
		await expectHighlighted(page, 'vb');
		await expect(seats(page, 'vb').first()).toHaveCSS('fill-opacity', '1');
		expect(await layout(page)).toEqual(before);
		// The other seats and cards are not dimmed.
		expect(await others(page, 'vb')).toEqual(rest);

		// In the gap between two neighbouring seats, the nearest seat counts: no flicker.
		const gap = await seats(page, 'nva').evaluateAll((circles) => {
			const centres = circles.map((c) => {
				const r = c.getBoundingClientRect();
				return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
			});
			let best = { x: 0, y: 0, d: Infinity };
			for (const a of centres)
				for (const b of centres) {
					const d = Math.hypot(a.x - b.x, a.y - b.y);
					if (a !== b && d < best.d) best = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d };
				}
			return best;
		});
		expect(
			await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, gap)
		).not.toBe('circle');
		await page.mouse.move(gap.x, gap.y);
		await expectHighlighted(page, 'nva');

		// The middle of the floor, with the seat total, highlights nothing.
		await moveTo(page, page.locator('[data-majority-status]'));
		await expect(highlights(page)).toHaveCount(0);
	});

	test('hovering a card highlights its seats', async ({ page, isMobile }) => {
		test.skip(isMobile, 'no hover on a touch screen');
		await page.goto(ARIZONA);
		const before = await layout(page);
		const rest = await others(page, 'mr');
		await card(page, 'mr').hover();
		await expectHighlighted(page, 'mr');
		expect(await layout(page)).toEqual(before);
		expect(await others(page, 'mr')).toEqual(rest);

		await card(page, 'ps').hover();
		await expectHighlighted(page, 'ps');
		await page.mouse.move(1, 1);
		await expect(highlights(page)).toHaveCount(0);

		// A click focuses the button, but the highlight still ends with the hover.
		await party(page, 'N-VA').click();
		await page.mouse.move(1, 1);
		await expect(party(page, 'N-VA')).toBeFocused();
		await expect(highlights(page)).toHaveCount(0);
	});

	test('keyboard focus on a card highlights its seats', async ({ page }) => {
		await page.goto(ARIZONA);
		await page.getByRole('button', { name: 'Edit seats' }).focus();
		await page.keyboard.press('Tab');
		await expect(party(page, 'PVDA-PTB')).toBeFocused();
		await expectHighlighted(page, 'pvda-ptb');
		await page.keyboard.press('Tab');
		await expectHighlighted(page, 'ecolo');
		await page.keyboard.press('Shift+Tab');
		await page.keyboard.press('Shift+Tab');
		await expect(page.getByRole('button', { name: 'Edit seats' })).toBeFocused();
		await expect(highlights(page)).toHaveCount(0);
	});

	test('a tap on a seat highlights its party until the next tap', async ({ page, isMobile }) => {
		test.skip(!isMobile, 'taps are tested on the phone');
		await page.goto(ARIZONA);
		const nva = await centre(seats(page, 'nva').nth(5));
		await page.touchscreen.tap(nva.x, nva.y);
		await expectHighlighted(page, 'nva');
		await page.touchscreen.tap(nva.x, nva.y);
		await expect(highlights(page)).toHaveCount(0);

		await page.touchscreen.tap(nva.x, nva.y);
		await expectHighlighted(page, 'nva');
		const vb = await centre(seats(page, 'vb').first());
		await page.touchscreen.tap(vb.x, vb.y);
		await expectHighlighted(page, 'vb');
		await page.getByRole('heading', { name: 'Your coalition' }).tap();
		await expect(highlights(page)).toHaveCount(0);

		// A tap on a card only selects the party.
		await party(page, 'VB').tap();
		await expect(party(page, 'VB')).toHaveAttribute('aria-pressed', 'true');
		await expect(highlights(page)).toHaveCount(0);
	});

	test('keeps the hatching in colour-blind mode', async ({ page, isMobile }) => {
		test.skip(isMobile, 'no hover on a touch screen');
		await page.addInitScript(() =>
			localStorage.setItem('belgium-simulator.palette', 'colour-blind')
		);
		await page.goto(ARIZONA);
		await card(page, 'vb').hover();
		await expectHighlighted(page, 'vb');
		const vb = seats(page, 'vb').first();
		expect(await vb.evaluate((el) => getComputedStyle(el).fill)).toMatch(/^url\(/);
		await expect(vb).toHaveCSS('stroke', 'rgb(255, 255, 255)');
	});

	test('changes instantly when the visitor prefers reduced motion', async ({ page }) => {
		await page.goto(ARIZONA);
		const seat = seats(page, 'nva').first();
		await expect(seat).toHaveCSS('transition-duration', '0.2s');
		await page.emulateMedia({ reducedMotion: 'reduce' });
		const duration = await seat.evaluate((el) => getComputedStyle(el).transitionDuration);
		expect(parseFloat(duration)).toBeLessThan(0.001);
		const transition = await card(page, 'nva').evaluate(
			(el) => getComputedStyle(el).transitionDuration
		);
		expect(parseFloat(transition)).toBeLessThan(0.001);
	});
});

test.describe('colour-blind mode', () => {
	const background = (locator: Locator) =>
		locator.evaluate((el) => getComputedStyle(el).backgroundColor);

	test('switches to the Okabe-Ito palette with hatching, and is remembered', async ({ page }) => {
		await page.goto('en/');
		const toggle = page.getByRole('switch', { name: 'Colour-blind mode' });
		const vb = page.locator('[data-party-mark]').first();
		await expect(toggle).toHaveAttribute('aria-checked', 'false');
		expect(await background(vb)).toBe('rgb(255, 229, 0)');

		await toggle.click();
		await expect(toggle).toHaveAttribute('aria-checked', 'true');
		await expect(page.locator('html')).toHaveAttribute('data-palette', 'colour-blind');
		expect(await background(vb)).toBe('rgb(0, 114, 178)');
		// A party that shares its colour is hatched in the chamber.
		const hatched = page.locator('#summary circle.hatched').first();
		expect(await hatched.evaluate((el) => getComputedStyle(el).fill)).toMatch(/^url\(/);

		await page.reload();
		await expect(page.locator('html')).toHaveAttribute('data-palette', 'colour-blind');
		await expect(toggle).toHaveAttribute('aria-checked', 'true');
		expect(await background(vb)).toBe('rgb(0, 114, 178)');

		await toggle.click();
		await page.reload();
		await expect(page.locator('html')).not.toHaveAttribute('data-palette', /./);
		expect(await background(vb)).toBe('rgb(255, 229, 0)');
	});
});

test.describe('accessibility', () => {
	test('can be used with the keyboard', async ({ page }) => {
		await page.goto('en/');
		await page.keyboard.press('Tab');
		await expect(page.getByRole('link', { name: 'Skip to the simulator' })).toBeFocused();

		const nva = party(page, 'N-VA');
		await nva.focus();
		await page.keyboard.press('Space');
		await expect(nva).toHaveAttribute('aria-pressed', 'true');
		await page.keyboard.press('Enter');
		await expect(nva).toHaveAttribute('aria-pressed', 'false');

		const toggle = page.getByRole('switch', { name: 'Colour-blind mode' });
		await toggle.focus();
		await page.keyboard.press('Space');
		await expect(toggle).toHaveAttribute('aria-checked', 'true');

		// The known coalitions are open: Enter collapses them, and opens them again.
		await page.locator('#presets > summary').focus();
		const arizona = page.getByRole('button', { name: /^Arizona/ });
		await page.keyboard.press('Enter');
		await expect(arizona).toBeHidden();
		await page.keyboard.press('Enter');
		await expect(arizona).toBeVisible();
		await arizona.focus();
		await page.keyboard.press('Enter');
		await expect(arizona).toHaveAttribute('aria-pressed', 'true');
	});

	async function violations(page: Page, exclude: string[] = []) {
		await page.goto('en/');
		await page.getByRole('button', { name: /^Arizona/ }).click();
		await page.getByRole('button', { name: 'Edit seats' }).click();
		await page
			.getByRole('button', { name: 'Remove one seat from N-VA (Dutch-speaking group)' })
			.click();
		const builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']);
		for (const selector of exclude) builder.exclude(selector);
		const results = await builder.analyze();
		return results.violations.map(
			(v) => `${v.id} (${v.help}): ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`
		);
	}

	test('has no detectable accessibility violations', async ({ page }) => {
		// White text on several official party colours falls short of 4.5:1. They are shown as is, so
		// the party badges are left out of this check. The colour-blind palette below is checked in
		// full.
		expect(await violations(page, ['[data-party-chip]', '[data-party-mark]'])).toEqual([]);
	});

	test('has no detectable accessibility violations in colour-blind mode', async ({ page }) => {
		await page.addInitScript(() =>
			localStorage.setItem('belgium-simulator.palette', 'colour-blind')
		);
		expect(await violations(page)).toEqual([]);
	});
});

test.describe('layout', () => {
	const widths = [360, 768, 1280];
	const editLabel = {
		en: 'Edit seats',
		fr: 'Modifier les sièges',
		nl: 'Zetels aanpassen',
		de: 'Sitze bearbeiten'
	};

	for (const [lang, edit] of Object.entries(editLabel)) {
		test(`fits phone, tablet and desktop widths (${lang})`, async ({ page, isMobile }) => {
			test.skip(isMobile, 'widths are set explicitly');
			for (const width of widths) {
				await page.setViewportSize({ width, height: 900 });
				await page.goto(`${lang}/${WEAK_NL}`);
				await expect(page.locator('[data-majority-status] .lucide-triangle-alert')).toBeVisible();
				await page.getByRole('button', { name: edit }).click();
				const problems = await page.evaluate(() => {
					const found: string[] = [];
					const root = document.documentElement;
					if (root.scrollWidth > root.clientWidth) found.push('page scrolls horizontally');
					// Text wider than its own box (e.g. a long German word in a heading or button).
					for (const el of document.querySelectorAll<HTMLElement>(
						'h1, h2, button, label, [data-party-chip]'
					)) {
						if (el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
							found.push(`overflows: ${el.textContent?.trim()}`);
					}
					const title = document.querySelector('h1')!.getBoundingClientRect();
					const nav = document.querySelector('header nav')!.getBoundingClientRect();
					const overlap =
						title.left < nav.right &&
						nav.left < title.right &&
						title.top < nav.bottom &&
						nav.top < title.bottom;
					if (overlap) found.push('title overlaps the language links');
					// The majority status must stay inside the floor of the chamber.
					const status = document.querySelector('[data-majority-status]')!.getBoundingClientRect();
					for (const seat of document.querySelectorAll('#summary circle')) {
						const r = seat.getBoundingClientRect();
						if (
							r.left < status.right &&
							status.left < r.right &&
							r.top < status.bottom &&
							status.top < r.bottom
						) {
							found.push(`majority status overlaps a seat: ${status.width}px wide`);
							break;
						}
					}
					return found;
				});
				expect(problems, `${lang} at ${width}px`).toEqual([]);
			}
		});
	}

	test('keeps the summary in view on small screens', async ({ page, isMobile }) => {
		test.skip(!isMobile, 'the status bar is only used on small screens');
		await page.goto('en/');
		const bar = page.locator('div[aria-hidden="true"].fixed');
		await expect(bar).not.toBeInViewport();
		// Picking parties further down the list.
		await party(page, 'VB').scrollIntoViewIfNeeded();
		await expect(bar).toBeInViewport();
	});
});
