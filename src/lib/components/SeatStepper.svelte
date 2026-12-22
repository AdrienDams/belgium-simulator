<script lang="ts">
	import type { LanguageGroup } from '#core/constants.ts';
	import type { Party } from '#core/schema.ts';
	import { maxSeatsFor } from '#core/seat-pool.ts';
	import { pick, t } from '#lib/i18n/index.ts';
	import type { Simulator } from '#lib/state/simulator.svelte.ts';
	import Minus from 'lucide-svelte/icons/minus';
	import Plus from 'lucide-svelte/icons/plus';

	let { sim, party, group }: { sim: Simulator; party: Party; group: LanguageGroup } = $props();

	const value = $derived(sim.seats[party.id]?.[group] ?? 0);
	const max = $derived(maxSeatsFor(sim.seats, party.id, group));
	const labels = $derived({ party: pick(party.short), group: t(`group.${group}`) });

	function commit(input: HTMLInputElement) {
		sim.setSeats(party.id, group, input.valueAsNumber);
		// The value may have been clamped: show what was actually stored.
		input.value = String(sim.seats[party.id]?.[group] ?? 0);
	}
</script>

<div class="flex items-center gap-1">
	<span class="w-5 text-xs font-semibold muted" aria-hidden="true">
		{t(`group.${group}.short`)}
	</span>
	<button
		type="button"
		class="btn-icon size-9 preset-tonal btn-icon-sm"
		aria-label={t('edit.decrease', labels)}
		disabled={value <= 0}
		onclick={() => sim.setSeats(party.id, group, value - 1)}
	>
		<Minus size={16} />
	</button>
	<input
		type="number"
		inputmode="numeric"
		min="0"
		{max}
		step="1"
		{value}
		aria-label={t('edit.input', labels)}
		onchange={(event) => commit(event.currentTarget)}
		class="input h-9 w-12 px-1 text-center tabular-nums"
	/>
	<button
		type="button"
		class="btn-icon size-9 preset-tonal btn-icon-sm"
		aria-label={t('edit.increase', labels)}
		disabled={sim.unallocated <= 0}
		onclick={() => sim.setSeats(party.id, group, value + 1)}
	>
		<Plus size={16} />
	</button>
</div>
