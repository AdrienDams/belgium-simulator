<script lang="ts">
	import { t, tn } from '#lib/i18n/index.ts';
	import type { Simulator } from '#lib/state/simulator.svelte.ts';
	import RotateCcw from 'lucide-svelte/icons/rotate-ccw';

	let { sim }: { sim: Simulator } = $props();
</script>

{#if sim.modified}
	<div
		class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-surface-800 pt-4 text-sm"
	>
		{#if sim.unallocated > 0}
			<p class="tabular-nums">{tn('edit.unallocated', sim.unallocated)}</p>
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
