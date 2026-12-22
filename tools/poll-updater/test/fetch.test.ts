import { describe, expect, it, vi } from 'vitest';
import { fetchPage, USER_AGENT } from '../src/fetch';

describe('fetchPage', () => {
	it('asks the API for the wikitext, following redirects, with a descriptive User-Agent', async () => {
		const fetchImpl = vi.fn(async () =>
			Response.json({ parse: { title: 'Target', revid: 42, wikitext: '== x ==' } })
		);
		const page = await fetchPage('Source', fetchImpl as unknown as typeof fetch);
		expect(page).toEqual({ title: 'Target', revisionId: 42, wikitext: '== x ==' });
		const [url, init] = fetchImpl.mock.calls[0] as unknown as [URL, RequestInit];
		expect(url.searchParams.get('redirects')).toBe('1');
		expect(url.searchParams.get('page')).toBe('Source');
		expect((init.headers as Record<string, string>)['User-Agent']).toBe(USER_AGENT);
	});

	it('throws on HTTP and API errors', async () => {
		const failing = vi.fn(async () => new Response('busy', { status: 429 }));
		await expect(fetchPage('x', failing as unknown as typeof fetch)).rejects.toThrow(/HTTP 429/);
		const apiError = vi.fn(async () =>
			Response.json({ error: { code: 'missingtitle', info: 'nope' } })
		);
		await expect(fetchPage('x', apiError as unknown as typeof fetch)).rejects.toThrow(
			/missingtitle/
		);
	});
});
