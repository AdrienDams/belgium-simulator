<script lang="ts">
	import { asset } from '$app/paths';
	import type { AssetPath } from '$app/types';
	import type { Party } from '#core/schema.ts';
	import { pick, tn } from '#lib/i18n.ts';
	import { partyColors } from '#lib/party-colors.ts';
	import type { Simulator } from '#lib/simulator.svelte.ts';
	import Check from 'lucide-svelte/icons/check';
	import SeatStepper from './SeatStepper.svelte';

	let { sim, party }: { sim: Simulator; party: Party } = $props();

	const selected = $derived(sim.has(party.id));
	const total = $derived(sim.seatsOf(party.id));
	const short = $derived(pick(party.short));
	const name = $derived(pick(party.name));
	const highlighted = $derived(sim.highlighted === party.id);

	// A mouse or pen over this card, or keyboard focus in it, highlights the party in the chamber. The
	// list ends the hover, so that the gap between its two columns does not make it flicker. A tap
	// only selects the party, which already fills its seats in the chamber.
	function enter(event: PointerEvent) {
		if (event.pointerType !== 'touch') sim.highlighted = party.id;
	}

	function focus(event: FocusEvent) {
		// Not the focus that a mouse click gives a button.
		if ((event.target as Element).matches(':focus-visible')) sim.highlighted = party.id;
	}

	function blur(event: FocusEvent & { currentTarget: HTMLElement }) {
		const stays = event.currentTarget.contains(event.relatedTarget as Node | null);
		if (highlighted && !stays) sim.highlighted = null;
	}
</script>

<li
	data-party-id={party.id}
	class={[
		'party border-b border-surface-800 outline-1 -outline-offset-1 transition-[background-color,outline-color] duration-200',
		selected && 'bg-surface-800',
		highlighted ? 'highlighted outline-surface-200' : 'outline-transparent'
	]}
	style={partyColors(party)}
	style:box-shadow={selected ? 'inset 3px 0 0 var(--party)' : undefined}
	onpointerenter={enter}
	onfocusin={focus}
	onfocusout={blur}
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
		<!-- Decorative: the party's name is written next to its logo. -->
		{#if party.logo}
			<span class="flex h-10 w-20 shrink-0 items-center justify-center rounded-sm bg-white p-1.5">
				<img
					src={asset(party.logo.file as AssetPath)}
					alt=""
					class="max-h-full max-w-full object-contain"
					decoding="async"
				/>
			</span>
		{:else}
			<span
				aria-hidden="true"
				class="flex h-10 w-20 shrink-0 items-center justify-center rounded-sm bg-(--party) text-sm leading-none font-bold text-(color:--party-ink)"
				data-party-mark
			>
				<span class="trim-cap">{short}</span>
			</span>
		{/if}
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
