<script lang="ts">
	import type { Party } from '#core/schema.ts';
	import { pick, tn } from '#lib/i18n/index.ts';
	import { partyVars } from '#lib/party-colors.ts';
	import type { Simulator } from '#lib/state/simulator.svelte.ts';
	import Check from 'lucide-svelte/icons/check';
	import PartyMark from './PartyMark.svelte';
	import SeatStepper from './SeatStepper.svelte';

	let { sim, party }: { sim: Simulator; party: Party } = $props();

	const selected = $derived(sim.has(party.id));
	const total = $derived(sim.seatsOf(party.id));
	const short = $derived(pick(party.short));
	const name = $derived(pick(party.name));
	// Pointed at here or in the chamber (see PartyList and Chamber): a ring around this card.
	const highlighted = $derived(sim.highlighted === party.id);
</script>

<li
	data-party-id={party.id}
	class={[
		'party border-b border-surface-800 outline-1 -outline-offset-1 transition-[background-color,outline-color] duration-200',
		selected && 'bg-surface-800',
		highlighted ? 'highlighted outline-surface-200' : 'outline-transparent'
	]}
	style={partyVars(party)}
	style:box-shadow={selected ? 'inset 3px 0 0 var(--party)' : undefined}
>
	<button
		type="button"
		aria-pressed={selected}
		onclick={() => sim.toggle(party.id)}
		class={[
			'flex w-full items-center gap-3 px-2 py-2 text-left transition-colors',
			!selected && 'hover:bg-surface-900'
		]}
	>
		<PartyMark {party} />
		<span class="min-w-0 flex-1 truncate font-semibold">
			{short}{#if name !== short}<span class="sr-only">, {name}</span>{/if}
		</span>
		<span class="text-2xl leading-none font-semibold tabular-nums" aria-hidden="true">{total}</span>
		<span class="sr-only">{tn('party.seats', total)}</span>
		<span
			class={[
				'flex size-5 shrink-0 items-center justify-center rounded-full border-2',
				selected ? 'border-surface-50 bg-surface-50 text-surface-950' : 'border-surface-500'
			]}
			aria-hidden="true"
		>
			{#if selected}<Check size={14} strokeWidth={3.5} />{/if}
		</span>
	</button>
	{#if sim.editing}
		<div class="flex flex-wrap gap-x-3 gap-y-2 px-2 pb-2.5">
			{#each party.groups as group (group)}
				<SeatStepper {sim} {party} {group} />
			{/each}
		</div>
	{/if}
</li>
