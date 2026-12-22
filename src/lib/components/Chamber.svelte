<script lang="ts">
	import { assignSeats, chamberLayout, nearestSeat } from '#core/chamber-layout.ts';
	import { CHAMBER_SEATS } from '#core/constants.ts';
	import { partySeats } from '#core/seat-map.ts';
	import { t } from '#lib/i18n/index.ts';
	import { colorBlindColors, partyVars } from '#lib/party-colors.ts';
	import type { Simulator } from '#lib/state/simulator.svelte.ts';
	import MajorityIcon from './MajorityIcon.svelte';

	let { sim }: { sim: Simulator } = $props();

	const uid = $props.id();
	const layout = chamberLayout();
	const { viewBox: box, desk, floorRadius: floor } = layout;
	/** Vertical centre of the majority status: under the seat total, above the President's desk. */
	const STATUS_Y = 3.4;
	const statusTop = `${((STATUS_Y - box.y) / box.height) * 100}%`;

	const patternId = (id: string) => `${uid}-hatch-${id}`;
	/** Hatching for the parties that share their colour in the colour-blind palette. */
	const patterns = $derived(
		sim.data.parties
			.filter((p) => p.colorBlind.hatched)
			.map((p) => ({ id: patternId(p.id), ...colorBlindColors(p) }))
	);
	const parties = $derived(
		new Map(
			sim.data.parties.map((p) => [
				p.id,
				{
					hatched: p.colorBlind.hatched,
					style: p.colorBlind.hatched
						? `${partyVars(p)}; --party-pattern: url(#${patternId(p.id)})`
						: partyVars(p)
				}
			])
		)
	);
	/** Party id (or null when unallocated) for each seat, filled left to right in chamber order. */
	const assignment = $derived(
		assignSeats(
			CHAMBER_SEATS,
			sim.data.parties.map((p) => ({ id: p.id, seats: partySeats(sim.seats, p.id) }))
		)
	);
	// Only the coalition's seats are filled. The others show their party's colour faintly, so that
	// the chamber looks empty until a party is picked.
	const seats = $derived(
		layout.seats.map((seat, i) => {
			const id = assignment[i] ?? null;
			const party = id === null ? undefined : parties.get(id);
			return { ...seat, id, party, active: id !== null && sim.has(id) };
		})
	);
	const summary = $derived(sim.summary);

	let svg: SVGSVGElement;

	/**
	 * The party of the seat nearest to the pointer, or null (unallocated seat, middle of the floor).
	 * The nearest seat rather than the one under the pointer: the gaps between seats would make
	 * the highlight flicker, and a seat is a small target for a finger.
	 */
	function partyAt(event: MouseEvent): string | null {
		const matrix = svg.getScreenCTM();
		if (!matrix) return null;
		const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
		const seat = nearestSeat(layout.seats, x, y);
		return seat === -1 ? null : (assignment[seat] ?? null);
	}

	// A mouse or pen highlights the party it points at. Touch screens have no hover: there, a tap on
	// a seat highlights its party until the next tap, on the same party or anywhere else.
	function point(event: PointerEvent) {
		if (event.pointerType !== 'touch') sim.highlighted = partyAt(event);
	}

	function leave(event: PointerEvent) {
		if (event.pointerType !== 'touch') sim.highlighted = null;
	}

	/** Where the current touch started; null once it moved too far, or turned into a scroll. */
	let touch: { x: number; y: number } | null = null;

	// From pointer events rather than click: iOS sends no click for a tap on a non-clickable element.
	function press(event: PointerEvent) {
		touch = event.pointerType === 'touch' ? { x: event.clientX, y: event.clientY } : null;
	}

	function tap(event: PointerEvent) {
		if (event.pointerType !== 'touch' || !touch) return;
		const moved = Math.hypot(event.clientX - touch.x, event.clientY - touch.y);
		touch = null;
		if (moved > 10) return;
		const inside = event.target instanceof Node && svg.contains(event.target);
		const id = inside ? partyAt(event) : null;
		sim.highlighted = id === sim.highlighted ? null : id;
	}
</script>

<svelte:document onpointerdown={press} onpointerup={tap} onpointercancel={() => (touch = null)} />

<figure>
	<!-- svelte-ignore a11y_no_static_element_interactions (the pointer handlers only highlight;
	     keyboard users get the same by focusing a party in the list) -->
	<div class="chamber mx-auto w-full" onpointermove={point} onpointerleave={leave}>
		<svg
			bind:this={svg}
			viewBox="{box.x} {box.y} {box.width} {box.height}"
			role="img"
			aria-labelledby="{uid}-title {uid}-desc"
			class="block h-auto w-full"
		>
			<title id="{uid}-title">{t('chamber.title')}</title>
			<desc id="{uid}-desc">
				{t('chamber.description', {
					coalition: summary.seats,
					others: summary.allocated - summary.seats,
					unallocated: summary.unallocated
				})}
			</desc>

			<defs>
				{#each patterns as pattern (pattern.id)}
					<pattern
						id={pattern.id}
						width="1.6"
						height="1.6"
						patternUnits="userSpaceOnUse"
						patternTransform="rotate(45)"
					>
						<rect width="1.6" height="1.6" fill={pattern.color} />
						<rect width="0.6" height="1.6" fill={pattern.ink} fill-opacity="0.55" />
					</pattern>
				{/each}
			</defs>

			<path
				d="M {-floor} {desk.y + desk.height} V 0 A {floor} {floor} 0 0 1 {floor} 0 V {desk.y +
					desk.height} Z"
				class="fill-surface-900"
			/>

			{#each seats as seat, i (i)}
				{#if seat.party}
					<circle
						cx={seat.x}
						cy={seat.y}
						r={layout.seatRadius}
						data-party={seat.id}
						style={seat.party.style}
						fill-opacity={seat.active ? 1 : 0.16}
						stroke-opacity={seat.active ? 0.4 : 0.6}
						stroke-width={seat.active ? 0.35 : 0.5}
						class={[
							'party seat',
							seat.active && 'active',
							seat.party.hatched && 'hatched',
							seat.id === sim.highlighted && 'highlighted'
						]}
					/>
				{:else}
					<circle
						cx={seat.x}
						cy={seat.y}
						r={layout.seatRadius - 0.2}
						fill="none"
						stroke-dasharray="1.1 0.8"
						stroke-width="0.45"
						class="stroke-surface-300"
					/>
				{/if}
			{/each}

			<rect
				x={desk.x}
				y={desk.y}
				width={desk.width}
				height={desk.height}
				rx="1.2"
				class="fill-surface-700 stroke-surface-500"
				stroke-width="0.4"
			>
				<title>{t('chamber.president')}</title>
			</rect>

			<g aria-hidden="true" class="tabular-nums" text-anchor="middle">
				<text x="0" y="-8.5" font-size="15" font-weight="700" class="fill-surface-50">
					{summary.seats}
				</text>
				<text x="0" y="-2" font-size="4.6" class="fill-surface-300">/ {CHAMBER_SEATS}</text>
			</g>
		</svg>
		<!-- Real text rather than SVG text, so that the icon and the words are centred together. -->
		<p
			data-majority-status
			class="status absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-[0.3em] leading-none font-semibold whitespace-nowrap text-surface-100"
			style:top={statusTop}
		>
			<MajorityIcon {summary} size="1.15em" />
			{#if summary.weakGroup}
				{t(`summary.weak.${summary.weakGroup}`)}
			{:else}
				{summary.hasMajority ? t('summary.reached') : t('summary.none')}
			{/if}
		</p>
	</div>
</figure>

<style>
	.chamber {
		position: relative;
		max-width: 30rem;
		container-type: inline-size;
	}

	.seat {
		fill: var(--party);
		stroke: var(--party);
	}

	.seat.active {
		stroke: #ffffff;
	}

	/* Smooth, but instant with reduced motion (see app.css). Only paint changes: no layout shift. */
	.seat {
		transition-property: fill-opacity, stroke-opacity, stroke-width;
		transition-duration: 200ms;
	}

	/* The highlighted party (pointed at here or in the party list) stands out by a white ring as
	   well as by its colour, so that it can be told apart in either palette. */
	.seat.highlighted {
		fill-opacity: 1;
		stroke: #ffffff;
		stroke-opacity: 1;
		stroke-width: 0.7;
	}

	:global([data-palette='colour-blind']) .seat.hatched {
		fill: var(--party-pattern);
	}

	/* Scales with the diagram, like the seat total, so that the longest status ("Meerderheid
	   bereikt") stays inside the floor. */
	.status {
		font-size: clamp(0.625rem, 3.2cqw, 0.9375rem);
	}

	/* Next to the party list, the coalition panel is sticky: keep it within the viewport height. */
	@media (min-width: 64rem) {
		.chamber {
			max-width: clamp(16rem, calc((100dvh - 25.5rem) * 1.48), 28rem);
		}
	}
</style>
