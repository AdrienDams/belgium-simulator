<script lang="ts">
	import type { LanguageGroup } from '#core/constants.ts';
	import { t, tn } from '#lib/i18n.ts';
	import type { Simulator } from '#lib/simulator.svelte.ts';
	import RotateCcw from 'lucide-svelte/icons/rotate-ccw';
	import X from 'lucide-svelte/icons/x';
	import Chamber from './Chamber.svelte';
	import GroupMeters from './GroupMeters.svelte';
	import MajorityMeter from './MajorityMeter.svelte';
	import PaletteToggle from './PaletteToggle.svelte';
	import ShareButton from './ShareButton.svelte';

	let { sim }: { sim: Simulator } = $props();

	const summary = $derived(sim.summary);
	const groupText = (group: LanguageGroup) => {
		const { seats, size, needed, hasMajority } = summary.groups[group];
		return `${t('group.count', { seats, size, needed })}, ${hasMajority ? t('group.ok') : t('group.missing')}`;
	};
	/** Announced to screen readers after each change: the bars and the hemicycle are visual only. */
	const status = $derived(
		t('summary.status', {
			seats: summary.seats,
			majority: summary.hasMajority ? t('summary.reached') : tn('summary.missing', summary.missing),
			nl: groupText('nl'),
			fr: groupText('fr')
		})
	);
	// Silent until a first party is picked, then also announces a cleared coalition.
	let announcing = false;
	const live = $derived.by(() => {
		if (sim.coalition.length > 0) announcing = true;
		return announcing ? status : '';
	});
</script>

<section id="summary" aria-labelledby="summary-heading" class="space-y-6">
	<!-- First, so that this out-of-flow element does not add space below the last block. -->
	<p class="sr-only" aria-live="polite">{live}</p>
	<div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
		<h2 id="summary-heading" class="font-serif text-2xl leading-tight font-semibold sm:text-3xl">
			{t('summary.heading')}
		</h2>
		<button
			type="button"
			class="btn preset-outlined-surface-500 btn-sm"
			onclick={() => sim.setCoalition([])}
			disabled={sim.coalition.length === 0}
		>
			<X size={16} />{t('presets.clear')}
		</button>
	</div>
	<Chamber {sim} />
	<MajorityMeter {sim} />
	<GroupMeters {sim} />
	<div class="-mt-3 -mr-2 flex flex-wrap items-center justify-end gap-x-1">
		<PaletteToggle />
		<ShareButton {sim} />
	</div>
	{#if sim.modified}
		<div
			class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-surface-800 pt-4 text-sm"
		>
			{#if summary.unallocated > 0}
				<p class="tabular-nums">{tn('edit.unallocated', summary.unallocated)}</p>
			{/if}
			<button
				type="button"
				class="btn preset-outlined-surface-500 btn-sm"
				onclick={() => sim.reset()}
			>
				<RotateCcw size={16} />{t('edit.reset')}
			</button>
		</div>
	{/if}
</section>
