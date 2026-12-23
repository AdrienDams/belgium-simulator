<script lang="ts">
	import { LOCALES } from '#core/locales.ts';
	import LanguageSwitcher from '#lib/components/LanguageSwitcher.svelte';
	import { locale, t } from '#lib/i18n.ts';
	import { REPO_URL, SITE_URL } from '#lib/site.ts';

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
	class="sr-only z-50 rounded-md bg-primary px-4 py-2 text-surface-950 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
>
	{t('skip.toMain')}
</a>

<header class="border-b border-surface-800">
	<!-- On phones the language links get their own row: long titles ("Koalitionssimulator") need the width. -->
	<div
		class="mx-auto flex max-w-6xl flex-col-reverse gap-x-6 gap-y-1 px-4 pt-2 pb-5 sm:flex-row sm:items-start sm:justify-between sm:px-6 sm:pt-10 sm:pb-8"
	>
		<div class="min-w-0">
			<h1
				class="font-serif text-3xl leading-tight font-semibold hyphens-auto sm:text-4xl lg:text-5xl"
			>
				{t('header.title')}
			</h1>
			<p class="mt-2 max-w-3xl text-base muted sm:text-lg">{t('header.subtitle')}</p>
		</div>
		<div class="self-end sm:self-auto">
			<LanguageSwitcher />
		</div>
	</div>
</header>

<main id="main" tabindex="-1" class="outline-none">
	{@render children()}
</main>

<footer class="mt-16 border-t border-surface-800 pb-24 lg:pb-0">
	<div class="mx-auto max-w-6xl space-y-1 px-4 py-8 text-xs text-surface-300 sm:px-6">
		<p class="pb-2">
			<a href="{REPO_URL}#readme" rel="external" class="inline-flex items-center gap-1.5 py-1">
				<!-- The GitHub mark (Octicons, MIT licence). -->
				<svg viewBox="0 0 16 16" class="size-4 shrink-0" fill="currentColor" aria-hidden="true">
					<path
						d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
					/>
				</svg>{t('method.link')}
			</a>
		</p>
		<p>{t('footer.licence')}</p>
		<p>{t('footer.logos')}</p>
		<p>{t('footer.independent')}</p>
	</div>
</footer>
