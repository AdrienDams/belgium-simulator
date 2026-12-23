<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { DEFAULT_LOCALE, isLocale } from '#core/locales.ts';
	import { catalogues } from '#lib/messages.ts';

	// The error page can render outside a language route (e.g. the GitHub Pages 404 fallback),
	// so it picks the language from the URL itself.
	const lang = $derived(page.url.pathname.split('/').find(isLocale) ?? DEFAULT_LOCALE);
	const messages = $derived(catalogues[lang]);
</script>

<svelte:head>
	<title>{messages['error.title']}</title>
</svelte:head>

<main {lang} class="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
	<h1 class="text-2xl font-semibold">{page.status} · {messages['error.title']}</h1>
	<p><a href={resolve(`${lang}/`)}>{messages['error.back']}</a></p>
</main>
