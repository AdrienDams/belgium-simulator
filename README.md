# Belgian coalition simulator

Build your own majority in the Belgian Chamber of Representatives, starting from the latest poll.

**Live site:** <https://adriendams.github.io/belgium-simulator/>

- The default seats come from the latest federal poll. The site shows the pollster, the fieldwork dates, the publication date and a link to the Wikipedia revision the figures come from.
- Pick parties, or start from a known coalition (Arizona, Vivaldi, …) in the collapsible list under the parties. The site counts the seats against the 76 needed for a majority in the 150-seat Chamber, and in the Dutch-speaking and French-speaking language groups. Under the seat total, it writes "No majority" (✕), "Majority reached" (✓), or "Too few NL seats" / "Too few FR seats" (⚠) when the coalition has at least 76 seats but no majority in that language group.
- Point at a seat in the chamber, or at a party in the list, to highlight that party's seats and card. Keyboard focus on a party does the same. On a touch screen, a tap on a seat highlights its party until the next tap. The highlighted seats get a white ring, so the highlight never depends on colour alone. With reduced motion turned on in the system, the highlight appears without a transition.
- Edit the seat counts yourself. The Chamber always has 150 seats: seats you take from a party wait in an "unallocated" pool until you give them to another party. "Reset to latest poll" restores the poll.
- Every state can be shared: the coalition and any seat edits are kept in the URL. "Share" copies the link.
- A colour-blind mode switches the party colours to a colour-blind-safe palette (see [Colours](#colours)). The browser remembers the choice.
- Parties that rule each other out (a cordon sanitaire) can be declared in a data file. The site then warns when both are in the coalition.

The site is static: it is built with SvelteKit and served by GitHub Pages. A weekly GitHub Actions job fetches the latest poll, validates it, commits it and redeploys the site.

## How seats are calculated

Polls measure vote shares by region (Flanders, Wallonia, Brussels). They do not give seats. Chamber seats are allocated in 11 constituencies with the D'Hondt method and a 5% threshold in each constituency. The site converts poll shares into seats with a **proportional swing** from the 2024 election:

1. For each region and party, `ratio = poll share / party's 2024 share in that region`.
2. The party's 2024 share in each constituency of that region is multiplied by `ratio`.
3. The constituency's shares are rescaled to 100%.
4. Seats are allocated with D'Hondt, using the 5% threshold, in each constituency.

Details:

- Parties a poll does not report in a region are counted under "others" there. "Others" counts toward the threshold but cannot win seats, because it is not a real list.
- A party with no 2024 result in a region gets its poll share in every constituency of that region.
- If the poll gives no figure for "others", the remainder up to 100% is used.
- Ties go to the list with more votes, then to the party whose id comes first alphabetically, so the result is deterministic.

When the pollster publishes its own seat projection for the same poll, that projection is shown by default, and the site's calculation is available as an alternative.

**Language groups.** Members elected in Flanders sit in the Dutch-speaking group (87 seats). Members elected in Wallonia sit in the French-speaking group (47 seats). The 16 members elected in Brussels are counted in their party's language group (`brusselsGroup` in `data/parties.json`), so PVDA-PTB's Brussels members are counted in the French-speaking group. A majority in a group is more than half of its current members.

The code is in `core/swing.ts` and `core/dhondt.ts`. The unit tests reproduce the official 2024 result in all 11 constituencies from the official vote counts.

## Data sources

- **Polls** (`data/poll.json`): from Wikipedia, [Opinion polling for the 2029 Belgian elections](https://en.wikipedia.org/wiki/Opinion_polling_for_the_2029_Belgian_elections) (CC BY-SA 4.0), read with the MediaWiki API. The page revision is recorded in the file.
- **2024 results** (`data/baseline-2024.json`): from the FPS Interior, [official results of 9 June 2024](https://elections.fgov.be/elections-du-9-juin-2024-tableaux-des-resultats). The source spreadsheet, `CK_CEListes_2024.xlsx`, and its sha256 are recorded in the file.
- **Constituencies** (`data/constituencies.json`): 150 seats in 11 constituencies, using the 2024 apportionment.
- **Parties, colours and logos** (`data/parties.json`, `static/logos/`): the logos belong to their parties. The colours and their sources are listed under [Colours](#colours).
- **Presets** (`data/presets.json`): past federal governments (Arizona, Vivaldi, Swedish coalition).
- **Exclusions** (`data/exclusions.json`): empty: no exclusion is declared.

The "latest poll" is the most recent poll that gives a figure for every party that won a Chamber seat in each region in 2024. Polls that leave out such a party are skipped, and the job log says why. The publication date comes from the article that Wikipedia cites for the poll. The cited articles are kept in `data/poll.json` but not linked from the site. When no article date is available, the site uses the fieldwork end date and says so.

## Colours

### Official colours

Each party is shown in its official colour, taken from the party's own website or logo. `colorSource` in `data/parties.json` records the source of each one. The colours were retrieved on 22 December 2026.

| Party    | Colour    | Source                                                                                                                                      | White text |
| -------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| PVDA-PTB | `#EF4135` | Main colour of the [pvda.be](https://www.pvda.be/) and ptb.be stylesheets, and the red of the logo                                          | 3.8:1 ✗    |
| Ecolo    | `#09B876` | `--primary` in the [ecolo.be](https://ecolo.be/) stylesheet                                                                                 | 2.6:1 ✗    |
| Groen    | `#00A34C` | Main colour of the [groen.be](https://www.groen.be/) stylesheet                                                                             | 3.3:1 ✗    |
| PS       | `#FF0000` | The red of the logo, also used on [ps.be](https://www.ps.be/)                                                                               | 4.0:1 ✗    |
| Vooruit  | `#FF2900` | Main colour of the [vooruit.org](https://www.vooruit.org/) stylesheet, and the colour of the logo                                           | 3.8:1 ✗    |
| DéFI     | `#EC017F` | Main colour of the [defi.be](https://www.defi.be/) stylesheet                                                                               | 4.3:1 ✗    |
| LE       | `#00E6D2` | Main colour of the [lesengages.be](https://www.lesengages.be/) stylesheet, and the turquoise of the logo                                    | 1.6:1 ✗    |
| CD&V     | `#FF6000` | The orange of the [cdenv.be](https://www.cdenv.be/) stylesheet, and the colour of the logo                                                  | 3.0:1 ✗    |
| Anders   | `#4038FF` | Main colour of the [anders.be](https://www.anders.be/) stylesheet, and the colour of the logo                                               | 6.5:1 ✓    |
| MR       | `#002EFF` | Main colour of the [mr.be](https://www.mr.be/) stylesheet, and the blue of the logo                                                         | 7.4:1 ✓    |
| N-VA     | `#FCBD1B` | The yellow of the [logo](https://commons.wikimedia.org/wiki/File:Logo_of_the_New_Flemish_Alliance.svg) (n-va.be refuses automated requests) | 1.7:1 ✗    |
| VB       | `#FFE500` | The yellow of the logo on [vlaamsbelang.org](https://www.vlaamsbelang.org/), also `--color2` in its stylesheet                              | 1.3:1 ✗    |
| Others   | `#707782` | No official colour: a neutral grey chosen by this site                                                                                      | 4.5:1 ✓    |

**Known contrast problems.** The official colours are used unchanged, even where their contrast is low:

- White text falls short of the 4.5:1 that WCAG AA asks for on 10 colours: PVDA-PTB, Ecolo, Groen, PS, Vooruit, DéFI, LE, CD&V, N-VA and VB. This affects the party badges (the known coalitions, and the VB badge in the party list). It is worst on LE, N-VA and VB, where the text is hard to read.
- MR (2.3:1) and Anders (2.6:1) fall short of 3:1 against the dark page, so their seats are dim in the chamber.
- Some neighbours in the chamber look alike: PS and Vooruit (red), Ecolo and Groen (green), MR and Anders (blue), N-VA and VB (yellow).

A unit test lists these colours, so that a new one is not added by accident. The axe check in the end-to-end tests leaves the party badges out of the official palette and checks the colour-blind palette in full.

### Colour-blind mode

The switch under the language-group bars replaces the official colours with the [Okabe-Ito palette](https://jfly.uni-koeln.de/color/), which stays distinct with every common colour-vision deficiency. Its black is left out, because it disappears on the dark page. That leaves 7 colours for 12 parties, so 5 parties reuse a colour and are **hatched** in the chamber and in the seat bar. The party badges keep their written labels. Neighbours in the chamber never share a colour.

| Colour         | Hex       | Plain  | Hatched  |
| -------------- | --------- | ------ | -------- |
| Vermillion     | `#D55E00` | PS     | PVDA-PTB |
| Yellow         | `#F0E442` | N-VA   | Ecolo    |
| Bluish green   | `#009E73` | Groen  | LE       |
| Orange         | `#E69F00` | CD&V   | Vooruit  |
| Blue           | `#0072B2` | MR     | VB       |
| Sky blue       | `#56B4E9` | Anders |          |
| Reddish purple | `#CC79A7` | DéFI   |          |
| Grey           | `#A0A0A0` | Others |          |

In this mode, badge text is black or white, whichever reads better: every badge reaches at least 5.2:1, and every seat at least 3.3:1 against the dark page. Unit tests check these ratios and the rules above. The majority status uses a different shape for each state (✕, ⚠ and ✓) as well as words, so it never depends on colour; in this mode its icons use Okabe-Ito vermillion, yellow and bluish green.

The choice is saved in the browser (`localStorage`) and set as `data-palette` on `<html>`. An inline script in `src/app.html` applies it before the first paint, so the colours never flash. Coloured elements get both colours as CSS custom properties (`src/lib/party-colors.ts`), and the `party` class in `src/app.css` picks one.

## Limitations

- A poll is a snapshot of voting intentions with a margin of error. It is not a forecast, and neither are the seats shown here.
- The proportional swing is an approximation. It assumes a party's support changes by the same proportion in every constituency of a region, and it ignores candidates, alliances and turnout.
- Brussels samples are small, and pollsters do not always report every party.
- Federal elections only (no regional parliaments or Senate).

## Development

Requirements: [Bun](https://bun.sh) 1.x (package manager, poll updater) and Node.js 22.17 or later (SvelteKit, Vite, Playwright).

The project was built with an LLM coding assistant. Every prompt given to it is logged verbatim in [`LLM_PROMPTS.md`](LLM_PROMPTS.md).

```sh
bun install
bun run dev          # development server on http://localhost:5173/
```

| Command               | What it does                                                                                                                                                                                                                                                |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run dev`         | Development server                                                                                                                                                                                                                                          |
| `bun run build`       | Static build into `build/` (set `BASE_PATH=/belgium-simulator` for GitHub Pages)                                                                                                                                                                            |
| `bun run preview`     | Serves the build                                                                                                                                                                                                                                            |
| `bun run test`        | Unit tests (Vitest): core logic, poll updater, i18n catalogues, state                                                                                                                                                                                       |
| `bun run test:e2e`    | End-to-end tests (Playwright), at laptop (1366×768) and phone (Pixel 7) sizes, including axe accessibility checks (with both palettes) and a layout check at 360, 768 and 1280 px in all four languages. Run `bunx playwright install chromium` once first. |
| `bun run lint`        | Prettier check and ESLint                                                                                                                                                                                                                                   |
| `bun run format`      | Formats every file with Prettier                                                                                                                                                                                                                            |
| `bun run check`       | Type-checks TypeScript and Svelte (`svelte-check`)                                                                                                                                                                                                          |
| `bun run update-poll` | Runs the poll updater (see below)                                                                                                                                                                                                                           |

### Architecture

```
core/                 Pure TypeScript, no framework: schemas, D'Hondt, swing, coalition summary,
                      seat pool, URL encoding, chamber layout, data validation. Fully unit-tested.
data/                 JSON data files, validated against core/schema.ts at build time.
messages/             UI strings, one flat JSON catalogue per language (en is the reference).
src/
  routes/
    +page.svelte      "/" redirects to the saved language, then the browser language, then English.
    [lang=lang]/      The simulator, prerendered once per language (/en/, /fr/, /nl/, /de/).
  lib/
    components/       Svelte 5 components (chamber diagram, meters, party cards, …).
    state/            Simulator class (runes) holding the coalition and seats; delegates to core/.
    i18n/             Typed message lookup, plurals and date/number formatting (Intl).
    server/           Build-time only: loads and validates the data, computes both seat scenarios.
tools/poll-updater/   The weekly poll updater (wikitext parser, selection, validation, CLI).
e2e/                  Playwright tests.
```

Notes:

- **Data is validated at build time.** `src/lib/server/dataset.ts` parses every data file with zod and checks the links between them. An invalid file fails the build instead of shipping a broken page. The validation library is not shipped to the browser.
- **i18n.** The project uses a small typed module rather than a library. Each page ships only its own catalogue. Message keys are type-checked against `messages/en.json`, and a unit test checks that every catalogue has the same keys and placeholders.
- **Imports.** The project uses Node subpath imports (`#lib/…`, `#core/…`, `#data/…`, `#messages/…`), declared in `package.json`.
- **Theme.** Tailwind CSS 4 and Skeleton. `src/app.css` replaces the "mint" theme's colours with neutral greys, so the only colours on the page are the party colours and the red ✕, amber ⚠ and green ✓ of the majority status. The site has a dark theme only.
- **Fonts.** Newsreader for headlines, Source Sans 3 for the interface and numbers. Both are under the SIL Open Font License, installed from the Fontsource packages and served with the site, not from a font CDN.

## Poll updater

`.github/workflows/update-poll.yml` runs every Monday at 06:00 UTC, and can also be started by hand from the Actions tab. It:

1. fetches the Wikipedia polling page with the MediaWiki API, following redirects (`tools/poll-updater/src/fetch.ts`);
2. parses the Flanders, Wallonia, Brussels and seat projection tables (`wikitext.ts`, `polls.ts`). Column headers are mapped to parties through `pollLabels` in `data/parties.json`;
3. selects the latest complete poll and the projection from the same pollster and fieldwork, if any (`select.ts`);
4. validates the poll against the schema and sanity checks: dates, known parties, regional shares that do not exceed 100%, and a 150-seat projection (`core/validate-poll.ts`). It refuses a poll older than the current one (`update.ts`);
5. writes `data/poll.json` only if something changed. The unit tests and the build then run before the file is committed as `chore(data): update poll to <id>`;
6. calls the CI workflow, which tests and deploys the site.

**Failures are visible and harmless.** On any fetch, parsing or validation problem, the updater exits with an error annotation and a job summary. It writes nothing. GitHub reports the failed scheduled run, and the site keeps the last good poll. A common cause is a new column header on Wikipedia: the error says which header is unknown. Add it to the right party's `pollLabels`.

The updater has no dependency on the front end. It has its own fixture-based tests: `tools/poll-updater/test/fixtures/` holds a verbatim copy of the page (see the README there for attribution).

```sh
bun run update-poll                                   # fetch and update data/poll.json
bun run update-poll -- --dry-run                      # fetch and validate, write nothing
bun run update-poll -- --fixture tools/poll-updater/test/fixtures/polling-2029-rev1392667863.wikitext
```

The updater identifies itself to Wikipedia with the User-Agent `belgium-simulator (https://github.com/AdrienDams/belgium-simulator)`.

## Deployment

`.github/workflows/ci.yml` runs lint, type-check and unit tests, then the end-to-end tests and the build, on every push and pull request. On `main`, it deploys `build/` to GitHub Pages.

One-time setup: in the repository settings, open **Pages** and set **Source** to **GitHub Actions**. The site is built with `BASE_PATH=/belgium-simulator`. For a fork, change `BASE_PATH` in the workflow and the URLs in `src/lib/site.ts`.

## Adding a party

1. Add an entry to `data/parties.json`:
   - `id`: lower-case kebab-case;
   - `short` and `name` in every language. `short` is the label in the badges: keep it as short as the others (at most "PVDA-PTB");
   - `color`: the party's official colour, and `colorSource`: where it comes from (`url`, `note`, `retrieved`). If white text on it falls short of 4.5:1, a test fails until the party is added to its list of known low-contrast colours;
   - `colorBlind`: its colour in the colour-blind palette (`core/palette.ts`), and whether it is `hatched`. Tests check that no two parties have the same combination and that neighbours never share a colour;
   - `groups`: the language groups it can have members in;
   - `brusselsGroup`;
   - `order`: its left-to-right position in the chamber;
   - `pollLabels`: the column headers Wikipedia uses for it;
   - `logo`, or `null` with a `logoNote`.
2. If it has a logo, save it under `static/logos/<id>.svg` and fill in its `logo` entry. Never hotlink.
3. If it won seats in 2024, its votes are already in `data/baseline-2024.json` under "others". Move them to the new id only if the official results list it separately.
4. Run `bun run test`.

**Presets and exclusions.** Presets live in `data/presets.json`. To declare that two parties exclude each other, add an entry to `data/exclusions.json`:

```json
{
	"parties": ["party-a", "party-b"],
	"kind": "cordon-sanitaire",
	"note": { "en": "…", "fr": "…", "nl": "…", "de": "…" },
	"source": "https://…"
}
```

`kind` is `cordon-sanitaire` or `stated-refusal`. `note` and `source` are optional. Such coalitions stay possible; the site shows a warning.

## Licence

The code is released under the [MIT licence](LICENSE). This does not cover:

- the party logos in `static/logos/`, which belong to their parties;
- the fonts (Newsreader, Source Sans 3), which are under the SIL Open Font License;
- the poll data, which comes from Wikipedia (CC BY-SA 4.0) and the sources it cites;
- the 2024 results, which are published by the FPS Interior.
