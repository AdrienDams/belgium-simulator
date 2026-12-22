<script lang="ts">
	import { LANGUAGE_GROUPS } from '#core/constants.ts';
	import { t } from '#lib/i18n/index.ts';
	import type { Simulator } from '#lib/state/simulator.svelte.ts';
	import Check from 'lucide-svelte/icons/check';
	import Minus from 'lucide-svelte/icons/minus';

	let { sim }: { sim: Simulator } = $props();

	const groups = $derived(
		LANGUAGE_GROUPS.map((group) => ({ group, status: sim.summary.groups[group] }))
	);
	const pct = (part: number, whole: number) => `${whole > 0 ? (part / whole) * 100 : 0}%`;
</script>

<!-- Visual only: the summary's live status reads these out. -->
<ul class="space-y-3" aria-hidden="true">
	{#each groups as { group, status } (group)}
		<li>
			<div class="flex items-baseline justify-between gap-3 text-sm">
				<span class="muted">{t(`group.${group}`)}</span>
				<span
					class={[
						'flex items-center gap-1 font-semibold tabular-nums',
						status.hasMajority ? 'text-surface-50' : 'text-surface-200'
					]}
				>
					<span>
						{status.seats}<span class="font-normal text-surface-300">/{status.size}</span>
					</span>
					{#if status.hasMajority}
						<Check size={14} strokeWidth={3} />
					{:else}
						<Minus size={14} class="text-surface-400" />
					{/if}
				</span>
			</div>
			<div class="relative mt-1.5 h-1.5 bg-surface-800">
				<div
					class={[
						'h-full transition-[width] duration-300',
						status.hasMajority ? 'bg-surface-50' : 'bg-surface-400'
					]}
					style:width={pct(status.seats, status.size)}
				></div>
				<span
					class="absolute -top-1 -bottom-1 w-px bg-surface-50"
					style:left={pct(status.needed, status.size)}
				></span>
			</div>
		</li>
	{/each}
</ul>
