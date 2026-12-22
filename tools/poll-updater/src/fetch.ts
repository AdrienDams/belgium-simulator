/** The page title the updater asks for; Wikipedia currently redirects it to the 2029 polling page. */
export const PAGE = 'Opinion polling for the next Belgian federal election';

/** Identifies the bot to Wikimedia, as its User-Agent policy requires. */
export const USER_AGENT = 'belgium-simulator (https://github.com/AdrienDams/belgium-simulator)';

const API = 'https://en.wikipedia.org/w/api.php';

export interface FetchedPage {
	title: string;
	revisionId: number;
	wikitext: string;
}

/** Downloads a page's current wikitext through the MediaWiki API, following redirects. */
export async function fetchPage(
	title: string,
	fetchImpl: typeof fetch = fetch
): Promise<FetchedPage> {
	const url = new URL(API);
	url.search = new URLSearchParams({
		action: 'parse',
		page: title,
		prop: 'wikitext|revid',
		redirects: '1',
		format: 'json',
		formatversion: '2'
	}).toString();
	const response = await fetchImpl(url, {
		headers: { 'User-Agent': USER_AGENT, 'Api-User-Agent': USER_AGENT }
	});
	if (!response.ok) throw new Error(`Wikipedia API returned HTTP ${response.status}`);
	const body = (await response.json()) as {
		error?: { code: string; info: string };
		parse?: { title: string; revid: number; wikitext: string };
	};
	if (body.error) throw new Error(`Wikipedia API error ${body.error.code}: ${body.error.info}`);
	if (!body.parse?.wikitext || !body.parse.revid)
		throw new Error('Wikipedia API returned no wikitext');
	return { title: body.parse.title, revisionId: body.parse.revid, wikitext: body.parse.wikitext };
}
