# Design: jykalabs.com

"Tactile industrial-tech" (founder's brief, 15 Nov 2026): crisp, architectural and high-contrast. 1px hairlines, generous whitespace and quiet surfaces instead of gradients, glows or heavy shadows. Light theme by default, with a dark theme the visitor can choose (kept in `localStorage` as `jyka-theme`; no cookies). Tokens live in `docs/styles.css` (`:root` light, `[data-theme="dark"]` dark); components use only tokens. `node tools/check-contrast.mjs` re-checks the colour pairs in both themes; `node tools/check-site.mjs` checks links, anchors, ids, the form and the approved head wording.

## Logo

"Progress Ring" (chosen by the founder, 16 Nov 2026, replacing "Joined JL"): a JL monogram inside a ring that is three-quarters complete. The JL and the ring are metal (polished silver on dark, gunmetal and steel on light); the arc is copper, with a small gap where it meets the ring. Beside or under it, "JYKALABS" in Plus Jakarta Sans: JYKA 800, LABS 500 in copper.

- `brand/logo-mark.svg`, `brand/logo-stacked.svg`, `brand/logo-horizontal.svg`: for light backgrounds.
- `brand/logo-*-on-dark.svg`: the same for dark backgrounds.
- `docs/favicon.svg` and `favicon.ico`: a bold, flat version on an obsidian tile (`brand/favicon-small.svg`) so it reads at 16 px. `apple-touch-icon.png`, `icon-192.png`, `icon-512.png` from `brand/app-icon.svg`.
- PNGs of every version are in `brand/png/`; `brand/README.md` explains which file to use where.
- The `#logo-mark` symbol in `index.html` takes its gradient stops from the `--logo-*` tokens, so it switches with the theme. The header wordmark is live text using `--logo-word` and `--logo-labs`.
- The wordmark in the SVG files is outlined (paths, no font needed); the header wordmark on the site stays live text. Before registering the logo, run a trademark search (classes 9 and 42 on ipindia.gov.in).

## Colour

Taken from the logo: obsidian, silver and copper in dark; warm white, gunmetal, steel and dark copper in light. `node tools/check-contrast.mjs` checks 27 pairs in each theme, including the wordmark, the logo's arc and ring, and the copper header text on the grey table header.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg-canvas` / `--bg-surface` / `--bg-subtle` | #F4F4F1 / #FFFFFF / #ECECE8 | #0A0A0C / #131316 / #1B1B20 | page / cards / quiet pills, table header, privacy strip, current nav item |
| `--border-hairline` / `--border-control` | #DDDDD8 / #7E848D | #26262C / #6B7079 | dividers / input edges (3:1) |
| `--text-primary` / `--text-secondary` | #16171B / #4E535B | #E9EBEF / #A3A8B1 | text |
| `--accent-primary` (+ `-hover`) | #8A4520 / #6B3214 | #CC7A47 / #DA8D5C | primary buttons, links, focus |
| `--on-accent` | #FFFFFF | #0A0A0C | text on the primary button |
| `--accent-highlight` | #9A4E24 | #C0703F | status dots |
| `--highlight-text` / `--highlight-soft` | #6B3214 / #F6ECE5 | #D88B5A / #24170F | status pill text and fill |
| `--logo-*` | gunmetal JL, steel ring, #6B3214 to #93491F arc | silver JL and ring (ring at 50%), #9A4E24 to #C0703F arc | the mark and wordmark |

The dark theme's links and buttons use a slightly lighter copper than the logo's arc so text meets 4.5:1 on obsidian.

## Type

Plus Jakarta Sans 600/700 at -0.03em for headings (hero -0.035em). Inter 400/500 for text. JetBrains Mono 500 only for status pills (0.75rem, uppercase) and the character counter (data, not decoration). Headings under about 24px use -0.01em. All OFL, self-hosted in `docs/fonts/` (not from Google Fonts, so visitors' addresses aren't sent to a third party).

## Imagery

No photographs, generated images or video (4 Dec 2026). Every visual is a diagram drawn from a real product flow, in 1px hairlines with 24px stroke icons from the inline sprite (`stroke: currentColor`, so they follow the theme): the before/after table, the OneMuster presence-check steps, the ThandiMandi four-step flow and the How we work sequence. These replace the Higgsfield still lifes and the ambient city band, which were removed with `docs/media/` (they remain in git history). Icons are always `aria-hidden`; the words carry the meaning.

Depth is borders only: `--bg-surface` on `--bg-canvas` with a hairline. The only shadow is `--shadow-card`, on the phone menu. Copper does real jobs only: the primary button, step numbers, the "with our product" dots, check marks, icons in lists and status pills.

Share image: `docs/og-image.png` (1200×630), rendered from `brand/og.html` (headline plus the product index). Bump the `?v=` query in both pages' `og:image` and `twitter:image` when it changes.

## Components

- **Header (every page):** sticky, translucent with blur where supported; wordmark, What we do · Products · About, theme toggle, and "Contact" as the one button. Up to 960px: wordmark, theme toggle and "Menu", a `<details>` inside its own `<nav aria-label="Main">` that opens without JavaScript (with JavaScript it also closes on a choice, on Escape, on a click outside and when focus leaves it). The desktop nav and the phone nav are never displayed together, so only one "Main" landmark is exposed at a time. The current page's link carries `aria-current="page"`.
- **Hero:** headline (max 4.5rem over 15ch), lede, "See our products" and "About the company". Right: the product index, a bordered panel listing each product with its status and one line.
- **Compare table (What we do):** a real `<table>` with caption and row headers: Today and With our product, one row per industry; grey dots before, copper dots after. Up to 760px each row becomes a block and the column names come from `data-label`.
- **Product row (Products):** identity on the left (status, name, who it is for, link), sticky on wide screens; on the right the problem, a "What is new" icon list, and a flow.
- **Flow:** an `<ol>` of steps joined by a hairline: across from 760px, down on phones. Inside OneMuster it sits in the presence-check panel (`.check`), which ends with the server line and a grey privacy strip.
- **Steps (How we work):** four numbered columns (two at 760–1099px, one on phones), each with a dashed rule and a OneMuster example.
- **Pair (Built for India, How we handle data):** two plain lists side by side, term and definition on the left, check marks on the right.
- **Company strip:** removed (4 Dec 2026, fix round). "We do not take on software projects for other companies" moved into the Products intro; investors and careers are reached through the contact cards and the About page.
- **Contact:** three audience cards (Product enquiries, Partnerships and investment, Careers; the same words as the form's topics) that pick the topic, bring the form into view and focus it; the chosen card is marked (`aria-current`) only when JavaScript runs. Without JavaScript the browser's own field checks apply (main.js sets `novalidate`); the form with a live character count, inline errors, "Sending…", email fallback and success in place.
- **About (`/about/`):** a sticky "On this page" list (hidden below 1000px; with JavaScript, a copper rule marks the section being read) beside one 46rem reading column; fact sheets (`dl.sheet`, two columns from 640px); a "Print or save as PDF" button (JavaScript only). The print stylesheet adds a print-only line (jykalabs.com · Jyka Labs LLP · support@jykalabs.com) above the title, hides the header, contents, buttons and footer links, prints black on white with the logo in its light colours, draws dots and status markers with borders so they print without backgrounds, and keeps the presence-check block and each fact-sheet row together.
- **Simple pages (`thanks.html`, `404.html`):** the same header and footer with links from the site root, since the 404 page is served at any depth.

Every bordered or tinted box keeps text at least 12px from its edges (status pills at least 8px across).

## Spacing

Sections are 3–5rem top and bottom (`--section`). On wide screens each section heading sits beside its intro text, so the width is used rather than leaving an empty column. Measured page height at 1440: home about 5,600 px, About about 4,400 px; the length is the product substance, not decoration.

## Motion

160 ms ease-out for state changes only (hover, theme, focus). No scroll reveals, wipes or video. Under `prefers-reduced-motion` smooth scrolling is off and transitions are instant. Without JavaScript, everything is visible, the menu opens and the form still posts to Web3Forms.
