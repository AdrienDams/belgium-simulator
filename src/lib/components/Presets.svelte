<script lang="ts">
	import { pick, t } from '#lib/i18n/index.ts';
	import type { Simulator } from '#lib/state/simulator.svelte.ts';
	import ChevronRight from 'lucide-svelte/icons/chevron-right';
	import PartyChip from './PartyChip.svelte';

	let { sim }: { sim: Simulator } = $props();

	const presets = $derived(
		sim.data.presets.map((preset) => ({
			preset,
			active: sim.isPreset(preset),
			parties: preset.parties.flatMap((id) => sim.party(id) ?? [])
		}))
	);
</script>

<!-- Open by default, so that the known coalitions are seen at once; the list can be collapsed. -->
<details id="presets" class="group" open>
	<summary
		class="flex min-h-9 w-fit cursor-pointer list-none items-center gap-1 subhead transition-colors hover:text-surface-50 [&::-webkit-details-marker]:hidden"
	>
		<ChevronRight
			size={16}
			aria-hidden="true"
			class="shrink-0 transition-transform group-open:rotate-90"
		/>
		{t('presets.heading')}
	</summary>
	<ul class="mt-1 border-t border-surface-800">
		{#each presets as { preset, active, parties } (preset.id)}
			<li class="border-b border-surface-800">
				<button
					type="button"
					aria-pressed={active}
					onclick={() => sim.applyPreset(preset)}
					class={[
						'grid w-full gap-x-3 gap-y-1.5 px-2 py-2 text-left text-sm transition-colors sm:grid-cols-[9rem_1fr] sm:items-center',
						active ? 'bg-surface-800' : 'hover:bg-surface-900'
					]}
				>
					<span class={active ? 'font-semibold text-surface-50' : 'text-surface-100'}>
						{pick(preset.name)}
					</span>
					<span class="flex flex-wrap gap-1">
						{#each parties as party (party.id)}
							<PartyChip {party} />
						{/each}
					</span>
				</button>
			</li>
		{/each}
	</ul>
</details>
