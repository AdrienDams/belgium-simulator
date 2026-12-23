# LLM prompts

The main prompts given to the LLM coding assistant for this project, in chronological order.

## Prompt 1 — 2026-12-21

````text
# Task

Build a static website, hosted on GitHub Pages, that lets users simulate possible government coalitions in Belgium. The reference is Le Monde's coalition simulator: https://www.lemonde.fr/en/les-decodeurs/article/2024/07/09/french-elections-build-your-own-majority-with-our-coalition-simulator_6679150_8.html

Before writing any code, read the reference page, then ask me all your clarifying questions in a single batch. After I answer, propose a short plan (architecture, data model, folder structure) and wait for my approval.

## Core features

1. **Seat distribution**
   - The default is the latest available poll, shown with a link to its source and its publication date.
   - Polls give vote percentages, not seats. Choose a documented, deterministic method for converting them to seats in the Chamber of Representatives (150 seats, majority = 76). Explain the method on the site, and propose options if the choice is non-trivial.
2. **Editable seats**
   - Users can change the number of seats of each party.
   - The total must stay consistent with the Chamber (150 seats), and the UI must make this clear.
   - Provide a "reset to latest poll" action.
3. **Coalition building**
   - Users select or deselect parties to form a coalition.
   - Show a live seat count against the majority threshold (76).
   - Also show the split by language group (Dutch-speaking and French-speaking). Belgian federal coalitions traditionally need a majority in both groups, so flag coalitions that lack one.
4. **Party logos**
   - Use each party's logo. Store logos locally in the repo and never hotlink them.
   - Document the source and licensing of every logo, and provide a coloured text-badge fallback.
5. **Automatic poll updates**
   - Build a tool, run as a scheduled GitHub Actions workflow, that fetches the latest poll from a documented source (e.g. the Wikipedia opinion-polling page or the pollsters' publications).
   - It validates the data against a schema and commits the result as a JSON file. If validation fails, the workflow must fail visibly and must not overwrite good data.
   - Keep the scraper decoupled from the front-end, with unit tests that use saved fixtures.
6. **Internationalisation and theme**
   - Four languages: English, French, Dutch and German. Detect the browser language, allow manual switching, and persist the choice.
   - Dark mode. Ask me whether it should be the only theme or the default with a toggle.
   - Party names, labels and all UI strings must be translated. No hard-coded strings in components.

## Engineering standards

- Use the same stack and conventions as my previous Svelte project: [attach the repo or paste its link/structure here]. If you can't see it, ask me for it rather than guessing.
- Assume SvelteKit with `adapter-static` (GitHub Pages) and strict TypeScript. Also assume ESLint, Prettier, and `svelte-check` in CI.
- Keep pure logic (seat conversion, coalition maths, validation) separate from UI, and cover it with unit tests (Vitest). Add a few end-to-end tests (Playwright) for the main flows.
- Meet accessibility basics: keyboard navigation, ARIA labels, sufficient contrast, and not relying on colour alone.
- Responsive and mobile-first.
- CI on GitHub Actions: lint, type-check, test, build and deploy.
- A clear README covering setup, architecture, data sources, how the poll updater works, and how to add a language or party.
- Small, focused commits with conventional commit messages.

## Transparency

- Cite the data sources on the site and in the README, and state the limitations clearly (polls are not seat forecasts, and the conversion method is an approximation).

## Questions

Ask me anything that is unclear or underspecified, including but not limited to: poll source, seat-conversion method, regional parliaments, party list and thresholds, logo licensing, theme behaviour, repo name and base URL. Be sure the website looks good on a laptop and on a smatphone.

Don't make any commits, I will review it first.
````

## Prompt 2 — 2026-12-22

````text
Can you check the code that have been written since the last commit to be sure it is concise, not extra code have been written (no reference to LLM or to the prompt that have been given, check https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb ), it is coherent with the rest of the code, produced the desired output and is ready for publication.

Also give me a one line commit message
````

## Prompt 3 — 2026-12-22

````text
Few simplifications:
- I don't need the adding language, there won't be any languages added.
- Don't put too much efforts with the logo credits, just say one line they are from the parties, I don't want a full section about it
````

## Prompt 4 — 2026-12-22

````text
# Task: Redesign the existing website

Redesign the current Belgian coalition simulator. The goal is a much cleaner, simpler, more editorial look, inspired by The New York Times election interactives. Reference: https://www.nytimes.com/interactive/2026/11/04/us/elections/midterms-senate-states.html (I've also attached screenshots, and my own screenshot of the current site with the issues marked).

Take inspiration from the layout, spacing, hierarchy and restraint only. Do not copy NYT code, assets or fonts. Use a different, freely licensed font pairing (for example a serif for headlines and a clean sans-serif for UI and numbers), self-hosted rather than loaded from a CDN. Propose the pairing and justify it briefly.

## Guiding principle

Wherever something is clear without explanation, remove the explanation. Prefer less text, fewer boxes and fewer labels. Do not remove functionality, only redundant words and chrome.

## Specific changes

### Text to remove
- The line "Seats based on the Ipsos poll (December 12 – 16, 2026)" under "Your coalition".
- The labels "In the coalition" and "Not in the coalition".
- The empty-state text "No party selected yet. Pick parties or start from a known coalition."
- "76 seats short of a majority".
- The sentence "Federal coalitions traditionally have a majority in both the Dutch-speaking and the French-speaking groups of the Chamber."
- The "Vote shares in the poll (%)" block.
- The "Seats by constituency (this site's calculation)" block.
- The "Starting point" title.

### Majority indicator
Keep a single, compact majority indicator showing that 76 seats are needed (for example a marker on the seat bar). Remove the other wordier majority messages, including any duplicate "76 seats needed for a majority" text. Make sure only one such indicator remains.

### Renames and replacements
- "Copy link to this coalition" becomes "Share".
- Replace the long methodology text with a small GitHub logo link labelled "Method, sources and limitations: GitHub", pointing to the README. Methods stay documented in the README.
- All of these strings must be translated in the four languages (EN/FR/NL/DE).

### Party rectangles
- Every party is shown as a rectangle in its own colour, with white text. All rectangles must be exactly the same size, and the text must be perfectly centred and symmetrical in each one.
- Use one short label per party. For example, drop the long "PVDA-PTB" text and show a single short label (ask me which if unclear).
- Ecolo currently looks different from the other parties (see my screenshot). Give it the same rectangle as every other party.
- Check contrast. If white text fails on a party colour, adjust the shade slightly rather than changing the text colour, and tell me which ones you changed.

### Known coalitions
- For each preset coalition, show only its name together with its parties as small coloured rectangles (same style as above). No extra descriptions.
- Remove the "Starting point" heading and make this block visibly smaller and quieter than the main coalition builder.

## Keep from the previous brief
- Latest poll as the default (with the source link), editable seats per party, automatic poll updates, 4 languages, dark mode, the Svelte/TypeScript code standards, tests and CI, and the maintained `LLM_PROMPTS.md`.

## Process
1. Look at the attached screenshots and the current site, then list the changes you plan to make. Ask me all clarifying questions in one batch before changing code.
2. Make the changes in small commits.
3. Check the result visually at mobile, tablet and desktop widths, in dark mode, and in all four languages (long German and Dutch strings must not break the layout). Tell me what you checked.
4. Update the README, tests and `LLM_PROMPTS.md`.
````

## Prompt 5 — 2026-12-22

````text
# Task: Refine the coalition simulator

Apply these changes and keep everything else as is. Reference for the colour-blind toggle and majority status: https://www.lemonde.fr/en/les-decodeurs/article/2024/07/09/french-elections-build-your-own-majority-with-our-coalition-simulator_6679150_8.html

## Layout
- **Share button:** make it smaller and move it somewhere secondary (icon plus "Share"). Propose a position.
- **Known coalitions:** move them below the party rectangles in a collapsible block (collapsed by default), keeping the compact style.
- **Footer:** move the "Method, sources and limitations: GitHub" link to the footer.

## Colours
- **Official colours:** use each party's official colour and document the source of each. Keep white text, and slightly darken any colour that fails contrast (list them).
- **Colour-blind mode:** add a toggle, as on Le Monde, that switches to a validated colour-blind-safe palette (e.g. Okabe-Ito). Add a secondary cue (pattern or label) if colour alone isn't enough. Persist the choice, and make sure it works in dark mode.

## Majority status
- Show "No majority" (under 76 seats) or "Majority reached" (76 or more) next to the seat total, in the Le Monde style.
- Don't rely on colour alone, announce changes to screen readers, and translate into EN/FR/NL/DE.

## Process
Ask any questions in one batch before coding. Check mobile and desktop, dark mode, all four languages and keyboard use. Update the README, tests and `LLM_PROMPTS.md`
````

## Prompt 6 — 2026-12-22

````text
Can you change the favicon logo so all colours have a white line around, not only black. And make it more symmetrical
````

## Prompt 7 — 2026-12-22

````text
# Task: Hover highlighting in the chamber chart

When hovering a seat dot in the chamber chart, highlight all dots of that party and its party rectangle on the right, and dim everything else. It must also work the other way round (hovering a party rectangle highlights its dots), and on keyboard focus and tap for mobile.

Requirements:
- Keep it subtle and smooth, with no layout shift.
- Don't rely on colour alone, and respect `prefers-reduced-motion`.
- It must work in dark and colour-blind modes.
- Share the highlighted party through a single piece of state.
````

## Prompt 8 — 2026-12-22

````text
Remove Bourguignone and tripartite classique
````

## Prompt 9 — 2026-12-23

````text
# Task: Simplify the codebase

The code is much larger than this app needs. Simplify it as much as possible while keeping every current feature and behaviour.

- Remove dead code, unused dependencies, duplicated logic, needless abstractions, and over-engineered config and tests.
- Prefer plain, readable code that a human can easily follow and change: few files, short functions, clear names, and little indirection.
- Don't lose functionality. Before and after, check the main flows (seats, coalitions, poll update, languages, dark and colour-blind modes), and keep only the tests that protect real logic.

First list what you plan to remove or merge and ask me any questions in one batch. Then make the changes in small commits, report the lines of code before and after, and append this prompt to `LLM_PROMPTS.md`
````
