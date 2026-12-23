<script lang="ts">
	import { CHAMBER_SEATS, MAJORITY } from '#core/constants.ts';
	import { partyColors } from '#lib/party-colors.ts';
	import type { Simulator } from '#lib/simulator.svelte.ts';
	import Check from 'lucide-svelte/icons/check';

	let { sim }: { sim: Simulator } = $props();

	const members = $derived(sim.partiesIn(sim.coalition).filter((p) => sim.seatsOf(p.id) > 0));
	const pct = (seats: number) => `${(seats / CHAMBER_SEATS) * 100}%`;
</script>

<!-- The coalition's seats, with a marker at the 76 needed. Screen readers get the status from the summary. -->
<div class="relative pt-6" aria-hidden="true">
	<span
		data-majority-marker
		class={[
			'absolute top-0 -translate-x-1/2 text-sm leading-5 font-semibold tabular-nums',
			sim.summary.hasMajority ? 'text-surface-50' : 'text-surface-200'
		]}
		style:left={pct(MAJORITY)}
	>
		{#if sim.summary.hasMajority}
			<Check size={14} strokeWidth={3} class="absolute top-0.5 right-full mr-0.5" />
		{/if}
		{MAJORITY}
	</span>
	<div class="flex h-4 bg-surface-800">
		{#each members as party (party.id)}
			<span
				class={[
					'party h-full border-r border-surface-950 bg-(--party) transition-[width] duration-300',
					party.colorBlind.hatched && 'party-hatch'
				]}
				style={partyColors(party)}
				style:width={pct(sim.seatsOf(party.id))}
			></span>
		{/each}
	</div>
	<span
		class="absolute top-5 -bottom-1 w-0.5 -translate-x-1/2 bg-surface-50"
		style:left={pct(MAJORITY)}
	></span>
</div>
