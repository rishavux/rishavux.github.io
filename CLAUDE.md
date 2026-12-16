# CLAUDE.md — Portfolio (v1)

Standing brief for this repository: what exists now and how we work. Update it with every change Rishav asks for.

## How we work

- Rishav is a UX / interaction designer who directs; you implement. Explain changes in plain language.
- Take adjustments one at a time. Verify each in the browser preview and show a screenshot before reporting back.
- When a real design decision hasn't been answered, ask with 2–3 options rather than picking silently.
- When Rishav is unsure about an element, hide it behind a setting instead of deleting it.
- "Commit" means: commit, update this file in the same commit, then push.
- Plain HTML, CSS and a little JavaScript. No build step, no dependencies without asking.

## The vision

A one-page portfolio to land a first full-time product design role. Live at https://rishavux.github.io, served by GitHub Pages from `main` of `rishavux/rishavux.github.io` (folder `Documents/rishavux.github.io`). Work here from now on. The old site is kept on the `old-site` branch. v1 was first built in `Documents/portfolio` (private repo `rishavux/new-portfolio`), which is now only the starting point. Show the work and let the work speak; the voice is stern and mature. The visual system (black core, gold accent, Libre Caslon Text + Inter, restrained and ordered) lives in `../presentation-system/DESIGN.md`, which is the source of truth for color, type and tone.

## Files

| File | What it holds |
|---|---|
| `index.html` | The whole page, top to bottom: header, hero, I. Selected Work, II. About, III. Contact, footer. |
| `style.css` | Design tokens (copied from DESIGN.md) at the top, then layout. Breakpoints at 860px (stack columns) and 520px (phone). |
| `script.js` | `SETTINGS` at the top, each overridable from the URL (`?showHeadshot=false`, `?showSkills=false`). |
| `images/headshot.webp` | Formal headshot (black suit, gray background). |
| `images/cover-ez-brow.png`, `images/cover-propertypixel.webp` | Project covers, copied from the old site (`case-study-thumbnail.png`, `pp-mobile-mockup.webp`). |
| `Rishav-Gautam-Resume.pdf` | Résumé, linked from Contact. Copied from `Desktop/Resume 2026 New.pdf`; replace this file when the résumé changes. Note: it includes a phone number. |
| `tools/figma-capture.py` | Builds the per-width HTML used to capture the site into Figma (see Figma). |
| `tools/sync-preview.sh`, `tools/serve.py` | Preview. The browser pane can't read Documents, so `sync-preview.sh` mirrors this folder (`rishavux.github.io` now) to `~/.portfolio-preview/site` and `serve.py` serves it uncached on port 5176 (config "portfolio" in `Documents/.claude/launch.json`). Run the sync after every edit, then reload http://localhost:5176/. |

## Figma

Figma file "Portfolio v1 — Desktop, Tablet, Mobile": https://www.figma.com/design/7DY8xrAAFjf5SLpd9mpfWf

Page "Portfolio v1" holds three frames side by side: Desktop — 1440 (`1:2`), Tablet — 768 (`2:2`), Mobile — 375 (`3:2`). They are editable layers (not components, no variables or styles), captured from this site on 2026-10-31 with the Figma MCP `html_to_figma` tool: one self-contained HTML per width, with images inlined as base64 and each width's `clamp()` and `@media` rules resolved in advance. The file is a snapshot and does not update with the site; capture again after site changes.

Page "Portfolio v2" (`9:2`) holds the redesigned site, captured 2026-10-31 after it went live: Desktop — 1440 (`6:2`), Tablet — 768 (`7:2`), Mobile — 375 (`8:2`, with the nav folded behind "Menu"). The page "Portfolio v1" (`0:1`) is kept as a record of the first version. To capture again: `python3 tools/figma-capture.py <folder>` writes `desktop.html`, `tablet.html`, `mobile.html` (images inlined; media queries, `clamp()`, `vw` and `vh` resolved for each width; motion and page scripts removed so the settled page is captured), then send each to Figma with the `html_to_figma` tool. Known import fault: the case-study links' underline is a CSS background gradient that Figma fills across the whole link; after capturing, set those "Link" layers to no fill with a 1px gold-900 bottom border (done by hand on v2).

## Page content

- **Hero:** eyebrow "Product Designer | UX Strategy | AI Native"; name; intro "Design is my *sixth sense.*" (the gold word on the page); Based in San Francisco Bay Area; Open to Full-Time Product Design roles; headshot on the right (above the text on phones).
- **I. Selected Work:** 01 EZ Brow & Beauty (Design Lead, 2026, Solo) → rishavux.github.io/ez-case-study; 02 PropertyPixel (UX Designer, 2026, Solo) → rishavux.github.io/pp-case-study. Each: cover, facts, Problem, What I did, link. No outcomes, by request. Problem / What I did copy drafted by Claude from the case studies; Rishav will edit.
- **II. About:** "Born in Nepal. Raised in California." Double major, business problems with design as the medium. "Practice" skills line from the résumé (setting `showSkills`).
- **III. Contact:** email, LinkedIn, GitHub, résumé PDF.

## Current state

- 2026-10-31: v1 built and checked at desktop (1440px) and phone (375px) widths.
- 2026-10-31: v1 replaced the old site at rishavux.github.io. Old site, plus its last uncommitted edits, saved on branch `old-site`.
- 2026-10-31: Desktop, tablet and mobile versions captured into Figma (see Figma).
- 2026-10-31: Design improvements made on branch `design-improvements`, following Rishav's PORTFOLIO-DESIGN-IMPROVEMENTS brief in 6 phases, one at a time, with Rishav's review after each. `main` (the live site) is unchanged until the work is approved and merged. Phase 1 (foundations) done: type scale, spacing scale, 12px minimum text, muted text raised to ink/300, 2px gold focus outline, 1120px content width. Checked at 1440, 768, 390 and 320: no text under 12px, no sideways scroll; the only text under 4.5:1 is the decorative "|" dividers in the title line (to become gold in Phase 2). Known: at 320px the header name wraps to two lines, to be fixed with the nav in Phase 4. Phase 2 (hero) done: see Page content. The offset gold frame may appear at most once more on the page (one case-study cover). Phase 3 (Selected Work) done: see Page content. "01 / 02" kept (no "Exhibit" labels). Phase 4 (About, Contact, header, footer) done: see Page content; the 320px header wrap is fixed by the phone menu. Phase 5 (motion) done: on load the hero name fades up 12px over 500ms and the portrait 100ms later; section heads, both cases, the About block and the three Contact blocks fade up once as they scroll in (400ms, IntersectionObserver in script.js, class `reveal` / `is-visible`). All motion sits inside `prefers-reduced-motion: no-preference` and needs JavaScript, so nothing can stay hidden; with reduced motion set, all transitions and animations are off. Remaining spacing moved onto the 8px scale. Phase 6 (QA) done. Added a "Skip to content" link (first Tab stop; `main` is its focusable target) and raised the header name, email and contact links to a 44px tap height. Results: at 320, 390, 768, 1024, 1440 and 1920 (and with the phone menu open) no text under 12px, no text below WCAG contrast (lowest 7.33:1), no sideways scroll, every link and button at least 44px tall. Headings in order (h1, h2, h3, h4), alt text on all three images, header/nav/main/footer landmarks, each section labelled by its heading, no duplicate ids. Reduced motion checked in headless Chrome with `--force-prefers-reduced-motion`: the page renders fully at once and no scroll-reveal classes are added (0, against 9 normally). Links: case studies, GitHub, the résumé PDF, every image and every in-page anchor return 200 or resolve; LinkedIn answers 999 (it blocks automated checks), so it was not verified by script. Lighthouse not run: it isn't installed and needs a download from npm, pending Rishav's OK. Note: the preview pane slows animations while it is in the background, so screenshots taken there right after load can catch the hero mid-fade; that is the pane, not the site. The Figma frames on page "Portfolio v1" show the v1 design; see "Portfolio v2" for this one.
- 2026-10-31: Rishav approved; `design-improvements` merged into `main` and live at rishavux.github.io.
- 2026-10-31: Redesign captured into Figma, page "Portfolio v2" (see Figma).
- 2026-12-16: At Rishav's request the live site was restored to v1 as it was before the redesign (`index.html`, `style.css`, `script.js` from commit `8dfeee6`). The redesign is kept on branch `design-improvements` and in Figma page "Portfolio v2"; Figma page "Portfolio v1" matches the live site again.

## Decisions

- 2026-10-31: Base is black (ink/900). Everything else is tentative.
- 2026-10-31: Projects: EZ Brow & Beauty and PropertyPixel only. No outcomes shown.
- 2026-10-31: Sections numbered with Roman numerals (I., II., III.) for the ordered, legal feel.
- 2026-12-16: Redesign reverted, so the two decisions below no longer apply to the live site; gold is back on "sixth sense.", the numerals, the case-study links and the short rule under the headshot.
- 2026-10-31: Gold budget (from the improvements brief): hero rule and offset frame, the availability dot, the eyebrow dividers, section and case-study numerals, link underlines and hover states, the active nav item. Never body text, fills or backgrounds; at most one gold rule per screen. "sixth sense." is no longer gold.
- 2026-10-31: Tagline "Design is my sixth sense." kept in place for now (pending decision in the brief).
- 2026-10-31: Nothing kept from the old site (stupa light, name dock animation, travel photos dropped).
