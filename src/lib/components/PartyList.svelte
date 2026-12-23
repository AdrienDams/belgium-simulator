<script lang="ts">
	import { t } from '#lib/i18n/index.ts';
	import type { Simulator } from '#lib/state/simulator.svelte.ts';
	import Pencil from 'lucide-svelte/icons/pencil';
	import RotateCcw from 'lucide-svelte/icons/rotate-ccw';
	import PartyCard from './PartyCard.svelte';

	let { sim }: { sim: Simulator } = $props();

	/** The party of the card that contains `target`, if any. */
	function partyOf(target: EventTarget | null): string | null {
		return target instanceof Element
			? (target.closest<HTMLElement>('[data-party-id]')?.dataset.partyId ?? null)
			: null;
	}

	// A mouse or pen over a card highlights its party in the chamber. In the gap between the two
	// columns the highlight stays, so that it does not flicker. A tap only selects the party: touch
	// screens have no hover, and the chamber may be scrolled out of view.
	function point(event: PointerEvent) {
		const id = partyOf(event.target);
		if (event.pointerType !== 'touch' && id) sim.highlighted = id;
	}

	function leave(event: PointerEvent) {
		if (event.pointerType !== 'touch') sim.highlighted = null;
	}

	// Keyboard focus does the same, but not the focus that a mouse click gives a button.
	function focus(event: FocusEvent) {
		if (event.target instanceof Element && event.target.matches(':focus-visible')) {
			sim.highlighted = partyOf(event.target);
		}
	}

	function blur(event: FocusEvent) {
		const list = event.currentTarget as HTMLElement;
		const next = event.relatedTarget;
		const stays = next instanceof Node && list.contains(next);
		if (!stays && sim.highlighted === partyOf(event.target)) sim.highlighted = null;
	}
</script>

<section aria-labelledby="parties-heading">
	<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
		<h2 id="parties-heading" class="font-serif text-2xl leading-tight font-semibold">
			{t('parties.heading')}
		</h2>
		<div class="flex flex-wrap gap-2">
			{#if sim.editing}
				<button
					type="button"
					class="btn preset-outlined-surface-500 btn-sm"
					onclick={() => sim.reset()}
					disabled={!sim.modified}
				>
					<RotateCcw size={16} />{t('edit.reset')}
				</button>
			{/if}
			<button
				type="button"
				aria-pressed={sim.editing}
				class={[
					'btn btn-sm',
					sim.editing ? 'preset-filled-primary-500' : 'preset-outlined-surface-500'
				]}
				onclick={() => (sim.editing = !sim.editing)}
			>
				<Pencil size={16} />{t('edit.toggle')}
			</button>
		</div>
	</div>
	{#if sim.editing && sim.unallocated === 0}
		<p class="mt-2 text-sm muted">{t('edit.full')}</p>
	{/if}
	<ul
		class="mt-3 grid border-t border-surface-800 sm:grid-cols-2 sm:gap-x-6"
		onpointerover={point}
		onpointerleave={leave}
		onfocusin={focus}
		onfocusout={blur}
	>
		{#each sim.listedParties as party (party.id)}
			<PartyCard {sim} {party} />
		{/each}
	</ul>
</section>
