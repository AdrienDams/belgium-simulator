<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import CoalitionSummary from '#lib/components/CoalitionSummary.svelte';
	import PartyList from '#lib/components/PartyList.svelte';
	import PollSource from '#lib/components/PollSource.svelte';
	import Presets from '#lib/components/Presets.svelte';
	import StatusBar from '#lib/components/StatusBar.svelte';
	import { locale, t } from '#lib/i18n/index.ts';
	import { Simulator } from '#lib/state/simulator.svelte.ts';

	let { data } = $props();

	// The data is identical in every language, so the state survives a language switch.
	const sim = new Simulator(untrack(() => data.simulator));

	let ready = $state(false);
	onMount(() => {
		sim.loadQuery(location.search);
		ready = true;
	});

	// Keep the address bar in sync, so the current coalition can be shared or bookmarked.
	$effect(() => {
		if (!ready) return;
		const query = sim.toQuery();
		const search = query ? `?${query}` : '';
		if (search === location.search) return;
		void goto(resolve(`${locale()}/${search}${location.hash}`), { replace: true, shallow: true });
	});
</script>

<div class="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-8">
	{#if sim.staleLink}
		<p role="status" class="mb-6 border-l-2 border-warning-500 pl-3 text-sm">
			{t('share.stale')}
		</p>
	{/if}

	<div class="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-start lg:gap-14">
		<!-- On large screens the coalition stays in view while parties are picked on the right. -->
		<div class="lg:sticky lg:top-6">
			<CoalitionSummary {sim} />
		</div>

		<div class="space-y-10">
			<div class="space-y-6">
				<PartyList {sim} />
				<Presets {sim} />
			</div>
			<PollSource {sim} />
		</div>
	</div>
</div>

<StatusBar {sim} watch="summary" />
