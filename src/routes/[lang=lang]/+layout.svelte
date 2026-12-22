<script lang="ts">
	import { LOCALES } from '#core/locales.ts';
	import Footer from '#lib/components/Footer.svelte';
	import Header from '#lib/components/Header.svelte';
	import { locale, t } from '#lib/i18n/index.ts';
	import { SITE_URL } from '#lib/site.ts';

	let { children } = $props();

	// <html lang> is set at build time; keep it right after a client-side language switch.
	$effect(() => {
		document.documentElement.lang = locale();
	});
</script>

<svelte:head>
	<title>{t('meta.title')}</title>
	<meta name="description" content={t('meta.description')} />
	<meta property="og:title" content={t('meta.title')} />
	<meta property="og:description" content={t('meta.description')} />
	<meta property="og:type" content="website" />
	<link rel="canonical" href="{SITE_URL}/{locale()}/" />
	{#each LOCALES as lang (lang)}
		<link rel="alternate" hreflang={lang} href="{SITE_URL}/{lang}/" />
	{/each}
	<link rel="alternate" hreflang="x-default" href="{SITE_URL}/" />
</svelte:head>

<a
	href="#main"
	class="sr-only z-50 rounded-md preset-filled-primary-500 px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
>
	{t('skip.toMain')}
</a>

<Header />
<main id="main" tabindex="-1" class="outline-none">
	{@render children()}
</main>
<Footer />
