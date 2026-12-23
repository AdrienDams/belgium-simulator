<script lang="ts">
	import { t } from '#lib/i18n.ts';
	import type { Simulator } from '#lib/simulator.svelte.ts';
	import Pencil from 'lucide-svelte/icons/pencil';
	import RotateCcw from 'lucide-svelte/icons/rotate-ccw';
	import PartyCard from './PartyCard.svelte';

	let { sim }: { sim: Simulator } = $props();

	function leave(event: PointerEvent) {
		if (event.pointerType !== 'touch') sim.highlighted = null;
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
	{#if sim.editing && sim.summary.unallocated === 0}
		<p class="mt-2 text-sm muted">{t('edit.full')}</p>
	{/if}
	<ul
		class="mt-3 grid border-t border-surface-800 sm:grid-cols-2 sm:gap-x-6"
		onpointerleave={leave}
	>
		{#each sim.listedParties as party (party.id)}
			<PartyCard {sim} {party} />
		{/each}
	</ul>
</section>
