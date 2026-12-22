<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { negotiateLocale } from '#core/locales.ts';
	import { readStoredLocale } from '#lib/i18n/preference.ts';
	import { SITE_URL } from '#lib/site.ts';

	let { data } = $props();

	// The root has no content of its own: send visitors to their language, keeping any shared state.
	onMount(() => {
		const locale =
			readStoredLocale() ??
			negotiateLocale(navigator.languages?.length ? navigator.languages : [navigator.language]);
		void goto(resolve(`${locale}/${location.search}${location.hash}`), { replace: true });
	});
</script>

<svelte:head>
	<title>{data.choices.map((c) => c.title).join(' · ')}</title>
	{#each data.choices as choice (choice.locale)}
		<link rel="alternate" hreflang={choice.locale} href="{SITE_URL}/{choice.locale}/" />
	{/each}
	<link rel="alternate" hreflang="x-default" href="{SITE_URL}/" />
</svelte:head>

<main class="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
	{#each data.choices as choice (choice.locale)}
		<p lang={choice.locale} class="text-lg">
			<a href={resolve(`${choice.locale}/`)} hreflang={choice.locale}>{choice.label}</a>
			<span class="block text-sm muted">{choice.title}</span>
		</p>
	{/each}
</main>
