<script lang="ts">
	import { onMount } from 'svelte';
	import { nearestSeat, SEAT_RADIUS, SEATS, VIEW_BOX } from '#core/chamber-layout.ts';
	import { CHAMBER_SEATS } from '#core/constants.ts';
	import { t } from '#lib/i18n.ts';
	import { partyColors } from '#lib/party-colors.ts';
	import type { Simulator } from '#lib/simulator.svelte.ts';
	import MajorityIcon from './MajorityIcon.svelte';

	let { sim }: { sim: Simulator } = $props();

	const summary = $derived(sim.summary);
	/** One entry per allocated seat, filled from left to right. */
	const occupants = $derived(
		sim.data.parties.flatMap((party) => Array.from({ length: sim.seatsOf(party.id) }, () => party))
	);
	const seats = $derived(
		SEATS.map((seat, i) => {
			const party = occupants[i];
			return { ...seat, party, active: party !== undefined && sim.has(party.id) };
		})
	);

	/** Height in pixels of the bar at the top of small screens that keeps the chamber in view. */
	const PINNED_HEIGHT = 120;

	let figure: HTMLElement;
	let svg: SVGSVGElement;

	/** True once the chamber is scrolled past. Only small screens then show it in the bar. */
	let pinned = $state(false);
	onMount(() => {
		// Pinned when the bar covers what is left of the chamber, so that the seat total never leaves
		// the screen. The large bottom margin is there because only leaving by the top counts.
		const observer = new IntersectionObserver(
			(entries) => (pinned = !entries.at(-1)!.isIntersecting),
			{ rootMargin: `-${PINNED_HEIGHT}px 0px 1000000px` }
		);
		observer.observe(figure);
		return () => observer.disconnect();
	});

	/**
	 * The party of the seat nearest to the pointer, if any. The nearest seat rather than the one under
	 * the pointer: the gaps between seats would make the highlight flicker, and a seat is a small
	 * target for a finger.
	 */
	function partyAt(event: PointerEvent): string | null {
		const matrix = svg.getScreenCTM();
		if (!matrix) return null;
		const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
		return occupants[nearestSeat(x, y)]?.id ?? null;
	}

	// A mouse or pen highlights the party it points at. Touch screens have no hover: there, a tap on
	// a seat highlights its party until the next tap, on the same party or anywhere else.
	function point(event: PointerEvent) {
		if (event.pointerType !== 'touch') sim.highlighted = partyAt(event);
	}

	function leave(event: PointerEvent) {
		if (event.pointerType !== 'touch') sim.highlighted = null;
	}

	/** Where the current touch started; null when there is none, or once it turned into a scroll. */
	let touch: PointerEvent | null = null;

	// From pointer events rather than click: iOS sends no click for a tap on a non-clickable element.
	function press(event: PointerEvent) {
		touch = event.pointerType === 'touch' ? event : null;
	}

	function release(event: PointerEvent) {
		if (!touch) return;
		const moved = Math.hypot(event.clientX - touch.clientX, event.clientY - touch.clientY);
		touch = null;
		if (moved > 10) return;
		const id = svg.contains(event.target as Node) ? partyAt(event) : null;
		sim.highlighted = id === sim.highlighted ? null : id;
	}
</script>

<svelte:document
	onpointerdown={press}
	onpointerup={release}
	onpointercancel={() => (touch = null)}
/>

<figure bind:this={figure}>
	<!-- svelte-ignore a11y_no_static_element_interactions (the pointer handlers only highlight;
	     keyboard users get the same by focusing a party in the list) -->
	<div
		class={['chamber', pinned && 'pinned']}
		style:--pinned-height="{PINNED_HEIGHT}px"
		onpointermove={point}
		onpointerleave={leave}
	>
		<svg
			bind:this={svg}
			viewBox={VIEW_BOX}
			role="img"
			aria-labelledby="chamber-title chamber-description"
			class="block h-auto w-full"
		>
			<title id="chamber-title">{t('chamber.title')}</title>
			<desc id="chamber-description">
				{t('chamber.description', {
					coalition: summary.seats,
					others: summary.others,
					unallocated: summary.unallocated
				})}
			</desc>

			<defs>
				<!-- Hatching for the parties that share their colour in the colour-blind palette. -->
				{#each sim.data.parties.filter((p) => p.colorBlind.hatched) as { id, colorBlind } (id)}
					<pattern
						id="hatch-{id}"
						width="1.6"
						height="1.6"
						patternUnits="userSpaceOnUse"
						patternTransform="rotate(45)"
					>
						<rect width="1.6" height="1.6" fill={colorBlind.color} />
						<rect width="0.6" height="1.6" fill={colorBlind.ink} fill-opacity="0.55" />
					</pattern>
				{/each}
			</defs>

			<!-- The floor. -->
			<path d="M -25.1 12.5 V 0 A 25.1 25.1 0 0 1 25.1 0 V 12.5 Z" class="fill-surface-900" />

			<!-- Only the coalition's seats are filled. The others show their party's colour faintly, so
			     that the chamber looks empty until a party is picked. -->
			{#each seats as seat, i (i)}
				{#if seat.party}
					<circle
						cx={seat.x}
						cy={seat.y}
						r={SEAT_RADIUS}
						data-party={seat.party.id}
						style="{partyColors(seat.party)}; --party-pattern: url(#hatch-{seat.party.id})"
						fill-opacity={seat.active ? 1 : 0.16}
						stroke-opacity={seat.active ? 0.4 : 0.6}
						stroke-width={seat.active ? 0.35 : 0.5}
						class={[
							'party seat',
							seat.active && 'active',
							seat.party.colorBlind.hatched && 'hatched',
							seat.party.id === sim.highlighted && 'highlighted'
						]}
					/>
				{:else}
					<circle
						cx={seat.x}
						cy={seat.y}
						r={SEAT_RADIUS - 0.2}
						fill="none"
						stroke-dasharray="1.1 0.8"
						stroke-width="0.45"
						class="stroke-surface-300"
					/>
				{/if}
			{/each}

			<g aria-hidden="true" class="tabular-nums" text-anchor="middle">
				<text x="0" y="-8.5" font-size="15" font-weight="700" class="total fill-surface-50">
					{summary.seats}
				</text>
				<text x="0" y="-2" font-size="4.6" class="size fill-surface-300">/ {CHAMBER_SEATS}</text>
			</g>
		</svg>
		<!-- Real text rather than SVG text, so that the icon and the words are centred together. -->
		<p
			data-majority-status
			class="status absolute left-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-[0.3em] leading-none font-semibold whitespace-nowrap text-surface-100"
		>
			<MajorityIcon {summary} />
			{#if summary.weakGroup}
				{t(`summary.weak.${summary.weakGroup}`)}
			{:else}
				{summary.hasMajority ? t('summary.reached') : t('summary.none')}
			{/if}
		</p>
	</div>
</figure>

<style>
	/* Keeps the chamber's place in the page while the chamber itself is pinned. */
	figure {
		max-width: 30rem;
		margin-inline: auto;
		aspect-ratio: 151.8 / 102.4;
	}

	.chamber {
		position: relative;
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
		/* Under the seat total: y = 6.4 in the diagram's coordinates. */
		top: calc((6.4 + 75.9) / 102.4 * 100%);
		font-size: clamp(0.625rem, 3.2cqw, 0.9375rem);
	}

	/* Next to the party list, the coalition panel is sticky: keep it within the viewport height. */
	@media (min-width: 64rem) {
		figure {
			max-width: clamp(16rem, calc((100dvh - 25.5rem) * 1.48), 28rem);
		}
	}

	/* On small screens, the chamber stays in view above the party list, in a bar. */
	@media (width < 64rem) {
		.pinned {
			position: fixed;
			inset: 0 0 auto;
			z-index: 40;
			display: flex;
			align-items: center;
			justify-content: center;
			gap: 1rem;
			height: var(--pinned-height);
			padding: 0.5rem 1rem;
			border-bottom: 1px solid var(--color-surface-700);
			background-color: var(--color-surface-950);
		}

		.pinned svg[role='img'] {
			width: auto;
			height: 100%;
		}

		/* The floor is too small for the size of the chamber and for the status, which goes next to it. */
		.pinned .total {
			font-size: 20px;
			transform: translateY(7px);
		}

		.pinned .size {
			display: none;
		}

		/* As wide as the longest status, so that the chamber stays put when the status changes. */
		.pinned .status {
			position: static;
			flex: 0 0 9.75rem;
			translate: none;
			font-size: var(--text-sm);
		}
	}
</style>
