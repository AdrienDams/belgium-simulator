<script lang="ts">
	import { date, dateRange, list, t } from '#lib/i18n.ts';
	import type { SeatSource, Simulator } from '#lib/simulator.svelte.ts';

	let { sim }: { sim: Simulator } = $props();

	const poll = $derived(sim.data.poll);

	const choices: SeatSource[] = ['projection', 'calc'];
</script>

<div id="poll" class="space-y-2 border-t border-surface-800 pt-4 text-sm muted">
	<p>
		<span class="font-semibold text-surface-100">
			{t('poll.summary', { pollster: poll.pollster, clients: list(poll.clients) })}
		</span>
		<br />
		{t('poll.fieldwork', { dates: dateRange(poll.fieldwork.start, poll.fieldwork.end) })}
		<span aria-hidden="true"> · </span>
		{poll.published
			? t('poll.published', { date: date(poll.published) })
			: t('poll.publishedFallback', { date: date(poll.fieldwork.end) })}
	</p>

	{#if poll.projection}
		<fieldset>
			<legend class="sr-only">{t('source.legend')}</legend>
			<div class="flex flex-wrap gap-x-4 gap-y-1">
				{#each choices as choice (choice)}
					<label class="flex min-h-9 cursor-pointer items-center gap-2 text-surface-100">
						<input
							type="radio"
							name="seat-source"
							value={choice}
							checked={sim.source === choice}
							onchange={() => sim.setSource(choice)}
							class="accent-surface-50"
						/>
						{choice === 'projection'
							? t('source.projection', { pollster: poll.pollster })
							: t('source.calc')}
					</label>
				{/each}
			</div>
			{#if sim.source === 'projection'}
				<p>
					{t('source.projectionNote', {
						pollster: poll.pollster,
						date: date(poll.projection.published)
					})}
				</p>
			{/if}
		</fieldset>
	{:else}
		<p>{t('source.noProjection')}</p>
	{/if}

	<p>
		{t('poll.source')}
		<a href={poll.wikipedia} rel="external">{t('poll.wikipedia')}</a>
	</p>
</div>
