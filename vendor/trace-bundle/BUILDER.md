# Chrome & Collateral · Trace: builder brief

Start here. This bundle restyles the Chrome & Collateral blog (`FantasticRo/ChromeCollateral`, MkDocs on GitHub Pages) in the **Trace** direction: tactical cybernetic minimalism, a clinical telemetry terminal. Readers get a Night/Day switch. The theme is already built and tested; your job is to apply it, check it, and ship it.

| Folder | What's in it |
|---|---|
| `apply/trace-theme.patch` | One commit made on `main` at `c11e667`. Apply with `git am -3`. |
| `apply/files/` | The same change as plain files at their repo paths. Use these only if the patch won't apply (see the `mkdocs.yml` warning below). |
| `tokens/` | Every color, font, size and spacing value, for Night and Day, in JSON and CSS. |
| `reference/` | Screenshots of the finished site: desktop in both themes, plus phone. This is what "done" looks like. |

Design reference (the approved artboard): https://claude.ai/artifact/2CkYmN5pEihhTmFcKD4gBz#artboard-Trace

---

## 1. Ship it

```bash
git checkout main && git pull
git am -3 /path/to/apply/trace-theme.patch
pip install -r requirements.txt
mkdocs build --strict          # must pass; a "Material ... end of life" banner is normal
mkdocs serve                   # look at /weekly/2026-12-13/ in both themes (section 5)
git push origin main           # the existing Pages workflow deploys it
```

**`mkdocs.yml` is edited every week by the generator.** Each new issue adds lines under `nav:`. The patch only changes the top of the file (the `theme:` block and below, down to `markdown_extensions:`), so `git am -3` normally merges cleanly with a newer `nav:`. If it conflicts, keep the patch's version of everything above `markdown_extensions:` and keep `main`'s `nav:` exactly as it is. **Never copy `apply/files/mkdocs.yml` over the repo's file.** Doing that deletes every issue published since `c11e667`.

If an earlier "chrome" theme patch was ever applied, delete `docs/stylesheets/chrome.css`, `docs/javascripts/chrome.js` and the Tektur and IBM Plex font files first. As of 2026-12-13 it had not been pushed.

## 2. What changes

| File | Change |
|---|---|
| `mkdocs.yml` | Theme moves from `lux` (bootswatch) to `material`. Adds the Night/Day palette toggle, self-hosted fonts (`font: false`), `trace.css` and `trace.js`, and turns on Material's navigation features. `nav:` is untouched. |
| `requirements.txt` (new) | Pins `mkdocs==1.6.1` and `mkdocs-material==9.8.2`. MkDocs 2.0 does not work with Material. |
| `.github/workflows/deploy.yml` | Installs from `requirements.txt` on Python 3.12 with a pip cache. Drops `mkdocs-bootswatch`. |
| `overrides/main.html` (new) | Preloads the two fonts the first screen needs. |
| `docs/stylesheets/trace.css` (new) | The whole design: tokens, the Material mapping, and every component. |
| `docs/javascripts/trace.js` (new) | Turns the generator's Markdown into Trace components (see §4). The page still reads fine if it doesn't run. |
| `docs/stylesheets/fonts/` (new) | Inter (variable, regular and italic) and JetBrains Mono (variable), Latin subset, with their OFL licenses. |
| `.gitignore` (new) | Ignores `site/`. |

Nothing under `docs/` content changes. The charts aren't touched either.

## 3. The design, in rules

**Concept.** Treat the blog like a precision instrument, not a crypto casino. Use an obsidian ground, hairline structure, wide margins and two accents used sparingly. A one-pixel **trace** runs down the left of every page. Each section is a node on it, and the section being read lights green. The table of contents repeats the trace.

**Color** (full values in `tokens/`):

| Token | Night | Day | Use |
|---|---|---|---|
| `--cc-canvas` | `#080A0C` | `#F4F6F8` | page ground |
| `--cc-surface` | `#101419` | `#FFFFFF` | header (82% with an 8px blur), footer, code, status, notices |
| `--cc-line` | `#1E2631` | `#D8DEE5` | every hairline, and the trace |
| `--cc-tick` | `#2A3544` | `#A3AEBB` | branches, control outlines, passed TOC nodes |
| `--cc-ink` | `#F0F4F8` | `#0A0D10` | headings, figures, bold |
| `--cc-body` | `#D5DCE4` | `#27303A` | running text |
| `--cc-label` | `#8E9BAE` | `#5A6573` | labels, metadata, hollow nodes |
| `--cc-green` | `#00FF9D` | `#007A4A` | the lit node, the current TOC item, gains. Keep it to 10–15% of what's on screen. |
| `--cc-cyan` | `#70F3FF` | `#006F7D` | links, routing, the `//` in labels, the start node |
| `--cc-red` | `#FF5D73` | `#C42B44` | losses (added; the brief has none) |
| `--cc-amber` | `#FFB547` | `#8A5A00` | flags, warnings (added) |

Night uses the brief's colors exactly. Day is derived from them. Every text color passes 4.5:1 on every background it sits on (see the table at the end).

**Type.** Inter for words and JetBrains Mono for data, both self-hosted. Use tabular figures (`tabular-nums`) on every financial number.
- Title: Inter 600, 40px/1.12, −0.02em, balanced wrapping (32px on phones).
- Section head: Inter 500, 24px. Asset head: Inter 600, 20px. Body text: Inter 16px/1.7 with lines no wider than 72 characters.
- **Micro-labels:** JetBrains Mono 11px, uppercase, 0.08em tracking, in `--cc-label`, with `//` in `--cc-cyan`. For example: `02 // MACRO_LIQUIDITY_TRIPWIRE`.
- Table heads: mono 10.5px uppercase. Table numbers: mono in `--cc-ink`.

**Geometry.** Use a 2px radius everywhere and never pill shapes. No drop shadows, no gradients, no glow. Lines are 1px.

**The trace.**
- **Line:** 1px of `--cc-line`, 14px from the content column's left edge. Content is indented 56px to make room (6px and 30px on phones).
- **Nodes:** a cyan 9px start node at the top and a hollow 9px end node at the bottom. Each section head (h2) gets a hollow 9px node in `--cc-label` with a 1px branch in `--cc-tick`. Each asset head (h3) gets a 5px node and a branch.
- **Lit node:** the section whose head has passed 30% of the viewport height is filled `--cc-green`.
- **Table of contents:** repeats the trace with 7px nodes. Material marks the current section (filled green) and passed sections (filled `--cc-tick`).
- **CSS only:** the line and the start and end nodes are background layers on `.md-content__inner`, and the section and asset nodes are `::before` and `::after` on the h2 and h3. The trace needs no extra markup or script. The script only lights the current node.

**Components.**
- **Header:** blurred `--cc-surface`, a hairline below, the chip glyph in cyan, and an outlined Night/Day switch labelled `NIGHT` or `DAY` in mono. Material's palette toggle remembers the choice, and the first visit follows the OS setting.
- **Tabs:** label-colored. The current tab gets a 1px cyan underline.
- **Masthead:** `// WEEKLY_REVIEW · ISSUE <date>` above the title, then the mono snapshot line under it.
- **Section heads:** a hairline above, the micro-label, then the title.
- **Asset heads:** name, ticker in mono, then price and signed change pushed right. A hairline closes the head, and an italic class note can follow.
- **Tables:** hairlines between rows only, mono uppercase heads, and right-aligned columns in mono. Gains are green, losses red, `-` cells dimmed, and values in a `flags` column become amber outlined chips. Wide tables scroll sideways, and the type never shrinks.
- **Figures:** each chart sits in a 1px frame with 6px padding, opens full size when clicked, and gets a caption like `FIG 02 // BTC_STRUCTURE  Bitcoin 90-Day Structure…`.
- **Status lines** from the pipeline go in a mono block on `--cc-surface`. The **closing calls** are numbered 01, 02, 03 in cyan mono between hairlines. The **fine print** is italic in `--cc-label` under a hairline.
- **Notices** (admonitions): a hairline frame with a mono uppercase title. The icon color carries the type: cyan for note, green for tip, amber for warning, red for danger.
- **Blockquotes** are mono `--cc-label` text led by a cyan `//`.

**Don't:** recolor or filter the charts, add shadows or gradients, use green as decoration, round corners past 2px, put emoji in the interface, or add motion. The lit node switching is the only change that isn't a direct response to the reader.

## 4. The generator contract

`trace.js` restyles the weekly Markdown by matching these shapes. Keep the generator writing them, and if one changes, update the matching regex in `trace.js`. When nothing matches, that part simply stays plain.

| Markdown the generator writes | Becomes |
|---|---|
| `## 2. Macro & Liquidity Tripwire` | micro-label `02 // MACRO_LIQUIDITY_TRIPWIRE` above "Macro & Liquidity Tripwire". The number stays readable to screen readers. |
| `### Bitcoin (BTC) · $47,937 (+3.24% 7d)` | asset head: name, ticker, price, change (green or red), window |
| `*Data snapshot: 2026-12-13T21:35:13Z · …*` right after the title | snapshot line, plus `// WEEKLY_REVIEW · ISSUE 2026-12-13` above the title |
| an all-italic line right after an asset head | class note |
| a line starting with a `snake_case:` key | status block (line breaks kept) |
| an all-italic line that ends the page | fine print |
| a table column aligned right (`---:`) | mono figures |
| a cell that is one signed number (`+6.17`, `-5.54%`) | green or red |
| a column headed `flags` | amber chips (`-` stays dim) |
| `![alt](….svg)` on its own line | numbered figure with caption, opens full size |
| `## …` followed directly by a numbered list | closing calls |

Section numbers are only shown where the author wrote them.

## 5. Acceptance checks

- [ ] `mkdocs build --strict` passes.
- [ ] The header switch reads `NIGHT` or `DAY`, flips the theme, and keeps the choice after a reload. A first visit follows the OS setting.
- [ ] On `/weekly/<date>/`: the trace runs from a cyan start node to a hollow end node. Every section head has a node and a micro-label. Scrolling to section 5 lights its node green, and the TOC shows sections 1–4 as passed.
- [ ] Asset heads show the price and change on the right, in green or red. Weekly tables show mono figures, colored signed values and amber flag chips. All four charts are framed, captioned, and open full size.
- [ ] At 390px wide, the trace is a thin rail, tables scroll sideways, and nothing overflows the screen.
- [ ] The browser console shows no errors. A failing `api.github.com/…/releases/latest` request is normal, because the repo has no releases.
- [ ] Home and KB pages keep the same look (prompt-style blockquotes, labels from their headings).

Compare against `reference/`.

## 6. Optional follow-ups

1. **Generator text:** section 5 ends with `+14 more pools (say "full").`. That's a chat prompt that does nothing on a static page, so drop it or turn it into a link.
2. **Chart palette:** the charts still use their own GitHub-dark palette. If the chart generator is ever updated, map it to the tokens: ground `#0D1117`→`#101419`, grid `#21262D`→`#1E2631`, text `#E6EDF3`→`#F0F4F8`, muted `#8B949E`→`#8E9BAE`, green `#3FB950`→`#00FF9D`, cyan `#39C5CF`→`#70F3FF`, red `#F85149`→`#FF5D73`, amber `#D29922`→`#FFB547`. Keep the 1px lines and drop the filled areas.
3. **Material end of life:** Material for MkDocs gets fixes only until May 5, 2027. Its successor, Zensical, builds existing Material projects, so try `trace.css` and `trace.js` there before then.
4. **Old design system:** an earlier "Chrome & Collateral" design system artifact describes the rejected chrome direction. Ignore it.

## Contrast (text color against canvas, surface, hovered row)

| Theme | Token | on canvas | on surface | on hover |
|---|---|---|---|---|
| Night | `cc-ink` | 17.9 | 16.7 | 16.0 |
| Night | `cc-body` | 14.3 | 13.4 | 12.8 |
| Night | `cc-label` | 7.0 | 6.6 | 6.3 |
| Night | `cc-green` | 14.9 | 13.9 | 13.3 |
| Night | `cc-cyan` | 15.1 | 14.0 | 13.5 |
| Night | `cc-red` | 6.7 | 6.2 | 6.0 |
| Night | `cc-amber` | 11.3 | 10.5 | 10.1 |
| Day | `cc-ink` | 18.0 | 19.5 | 16.5 |
| Day | `cc-body` | 12.3 | 13.4 | 11.4 |
| Day | `cc-label` | 5.5 | 5.9 | 5.0 |
| Day | `cc-green` | 5.0 | 5.4 | 4.6 |
| Day | `cc-cyan` | 5.4 | 5.9 | 5.0 |
| Day | `cc-red` | 5.1 | 5.6 | 4.7 |
| Day | `cc-amber` | 5.5 | 5.9 | 5.0 |
