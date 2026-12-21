# CLAUDE.md — Choonie Portfolio Site

## What This Is
Static portfolio site for Choonie Chang (Product Designer / Design Leader), built with **Eleventy (11ty)** and deployed to GitHub Pages. No frameworks, no build pipeline beyond 11ty.

## Source File Map

```
choonie/
├── .eleventy.js          # Config: passthrough css/js/images, input=src, output=_site
├── src/
│   ├── _includes/
│   │   ├── base.njk      # Inner page shell: loads shared.css + transition.css + pageCss, includes nav.njk + project-nav.njk + ba-slider.js + transition.js
│   │   ├── home.njk      # Homepage shell: canvas-based, overflow:hidden, loads home.js
│   │   ├── nav.njk       # Shared top nav: name on the left, site-actions.njk on the right
│   │   ├── site-actions.njk  # Round controls: home (inner pages only), LinkedIn, email, language toggle 中 / EN. Used by nav.njk and both homepages
│   │   ├── case-summary.njk # Summary card under a case-study title (product, role, challenge, impact), filled from the page's `summary` frontmatter
│   │   └── project-nav.njk  # Bottom prev/next case study nav
│   ├── pages/
│   │   ├── index.njk     # Homepage (layout: home.njk)
│   │   ├── viscovery.njk # Case study (layout: base.njk, pageCss: viscovery)
│   │   ├── hangie.njk    # Case study (layout: base.njk, pageCss: hangie)
│   │   ├── ics.njk       # Case study (layout: base.njk, pageCss: ics)
│   │   └── accupass.njk  # Case study (layout: base.njk, pageCss: accupass)
│   ├── css/
│   │   ├── shared.css    # All inner pages: layout, typography, components (case summary, contents list, ba-slider, etc.)
│   │   ├── home.css      # Homepage only: canvas, hero text, showcase cards
│   │   ├── actions.css   # Look of the controls in site-actions.njk (loaded by base.njk and home.njk); position and size are set in home.css and shared.css
│   │   ├── transition.css # Page transition overlay (clip-path, .transition-leaving, .transition-arriving)
│   │   ├── viscovery.css # Viscovery-specific overrides
│   │   ├── hangie.css    # Hangie-specific overrides
│   │   ├── ics.css       # ICS-specific overrides
│   │   └── accupass.css  # Accupass-specific overrides
│   ├── js/
│   │   ├── transition.js # Page transition logic (clip-path from left, "Choonie Chang" text, 400ms hold, sessionStorage flag)
│   │   ├── ba-slider.js  # Before/After image slider (drag handle, clip-path reveal)
│   │   └── home.js       # Canvas particle animation on homepage
│   └── images/           # Static assets, subfolders per project
└── _site/                # Build output — DO NOT edit directly
```

## Key Patterns

### Adding a New Case Study Page
1. Create `src/pages/{name}.njk` with frontmatter:
   ```
   ---
   layout: base.njk
   title: Page Title
   pageCss: {name}
   permalink: /{name}/
   nextTitle: "Next Case Study"
   nextHref: "/{next}/"
   nextImg: "/images/{next}/hero.jpg"
   ---
   ```
2. Create `src/css/{name}.css` for page-specific styles
3. Add images to `src/images/{name}/`
4. Update `project-nav.njk` if nav order changes

### Homepage (2026-12)
- The files of the previous homepage are still in the repo and no page uses them: `_includes/home.njk`, `_includes/home-showcase.njk`, `css/home.css`, `js/home.js`, `js/home-showcase.js`. They can be removed once the new homepage is live.
- Project clips: `images/showcase/<project>-v<N>.mp4` with `-poster.webp` beside each (720 × 1080). The version is in the file name, so a new cut gets a new name and the path in both `index.njk` files changes with it.
- URLs: `/` and `/zh/` (`pages/index.njk`, `pages/zh/index.njk`). Each page holds data (`whoRole`, `about`, and `cards` with `note`, the highlight in the koala's bubble) and one include.
- `_includes/home-v2.njk` is the shell (fonts: Lobster Two for the name, League Gothic for titles; an inline script sizes the page before first paint). `_includes/home-v2-body.njk` is the markup. `css/home-v2.css`, `js/home-v2.js`.
- The layout is drawn for 1920 × 1080 and scaled by `--u` (one design pixel). Type sizes are separate variables, rounded down to even pixels. Windows that are narrow, taller than wide, or under 560px high get the stacked layout (`html.is-compact`).
- Centre: five project clips along a J (`PATH` in `home-v2.js`): the front one faces the viewer, the others trail down and hook left, smaller each time. One number, `pos`, drives everything; the timer, dragging the stack, pointing at a list entry or clicking a clip behind all just change `target`. While `pos` moves the clips lean and stretch with the speed.
- Text that a clip may cross (title, about, the list) is white with `mix-blend-mode: difference`. It must come after the stack in the markup, and nothing between it and `.stage` may create a stacking context (no `z-index`, `transform`, `translate` or `opacity` on `.who`, `.works` or `.work`).
- Koala: sits behind the first "o" of the name. Its box and `clip-path` were measured from Lobster Two Bold; if the name's font changes, measure again.
- Background: canvas rows of lines in a shallow valley, tangled on the left and smooth on the right; the pointer smooths the rows near it. `?bg=dots` draws dots instead.
- Two links under the about text, icon plus label: LinkedIn, and email ("Say hi").
- Eleventy's dev server does not pick up a newly added page until it is restarted.

### Case Study Page Layout (2026-12)
Top to bottom, the same on every case study in both languages:
1. `.hero-title`: the title, on the same 1080px column as everything below it (40px in Chinese; the English size depends on the heading face, see below).
2. `{% include "case-summary.njk" %}`: a 1080px card with four fields in a 2 × 2 grid. The text comes from `summary:` in the page's frontmatter: `product`, `role`, `challenge` (one string each) and `impact` (a list of one or two results). Labels switch on `lang`.
3. `.hero-image-wrapper`: one hero image for now, 1080 × 540 (`aspect-ratio: 2 / 1`); a gallery is planned for this slot.
4. `.case-body`: a 1080px grid. Left, `nav.page-nav` (188px, sticky under the top nav, `js/page-nav.js` marks the current section with a small black dot). Right, after a 32px gap, `.case-main` (860px) holding the `.section`s. Inside it `.text-block` and `.image-block` both use the full 860px, so figures are drawn for an 860px column.

All of this is in `shared.css`; don't override the widths per page.

### Inner-page Header and Heading Faces (2026-12)
- Nav: the name is set in Lobster Two (`.nav-logo`), as on the next homepage. Inside `.nav` the three icon links (home, LinkedIn, email) are bare icons with no box, and the language toggle is a square outlined box (rules at the end of `actions.css`); the current homepage keeps the round ones.
- Headings and other display text (`h1`–`h4`, `.phase-label`, `.project-nav-*`, `.stat strong`, the ICS card titles) read `--font-head` / `--fw-head` (set on `html` in `shared.css`): bold DM Sans on English pages; on Chinese pages `Case Heading TC` (`i18n.css`), with Noto Sans TC 700 behind it. `Case Heading TC` is `src/fonts/case-heading-tc-{bold,medium}.woff`: subsets of GenSenRounded2 TW (SIL OFL 1.1, licence beside them), saved under their own family name. They hold only the characters found in `pages/zh/*.njk` and `_includes/*.njk`; run `python tools/subset-heading-font.py <source font> <weight>` again when Chinese headings gain new characters (the source fonts are not in the repo). `src/fonts` is copied by `.eleventy.js`. English sizes: title 48, section 32, sub-heading 20.

### Analytics
- Google Analytics: the gtag block at the top of each shell (`base.njk`, `home.njk`, `home-v2.njk`).
- Microsoft Clarity: `_includes/clarity.njk`, included right after it in the same three shells. The project ID is `clarityId` in `src/_data/site.json`; empty means no tag. The tag only loads on `choonie.me`, not on local previews.

### Template Composition
`base.njk` loads: `shared.css` → `transition.css` → `{pageCss}.css` → inline script (transition flash prevention) → `nav.njk` → page content → `project-nav.njk` → `ba-slider.js` → `transition.js`

### CSS Architecture
- Font sizes are even pixel values (12, 14, 16, 18, 20 …). No 11, 13, 15, 17. Two kinds of text are exempt because they scale with the window or the figure: the homepage's `vw`-based sizes, and the Hangie research figure (`calc(… * var(--u))`); their `clamp()` / `max()` bounds are still even.
- `shared.css` = all structural components used across inner pages
- Per-page CSS = visual overrides only (colors, spacing tweaks, page-specific sections)
- Breakpoints: **1140px**, below which the contents list is hidden and the body is one column; **768px**, where the summary and personas stack and side padding drops to 20px
- Homepage uses `vw` units at desktop, switches to `px` at mobile

### Page Transition
- Mechanism: **clip-path** (not transform). White overlay clips in from left on click, shows "Choonie Chang" text, holds 400ms, navigates. On new page, clips out from left.
- Flash prevention: Inline `<head>` script checks `sessionStorage` and adds `transition-arriving` class before first paint.

### Before/After Slider (`ba-slider.js`)
- Container: `<div class="ba-slider">` with `.ba-before` + `.ba-after` + `.ba-handle`
- Used in Viscovery page for IA comparison

## Current State (as of 2026-12)

### Live pages (choonie.me) — five case studies, each in English and Traditional Chinese, deployed 2026-12-08
- `/` — Homepage. Deployed: the 2026-12-08 version (described on this line). In the repo: the newer one described under "Homepage (2026-12)" above, not deployed yet. Deployed version: canvas animation, the name with a typed intro under it, three controls in the top-right corner (`_includes/site-actions.njk`: LinkedIn, email, language toggle), and a strip of case-study cards along the bottom (`_includes/home-showcase.njk` + `js/home-showcase.js`). One card is open at a time: it grows, plays a short clip, and its summary and skill tags appear beside it. Card data is the `cards:` list in the frontmatter of `pages/index.njk` and `pages/zh/index.njk` (keep the two in step). The clips live in `images/showcase/` and are made in `../../portfolio-hero-motion-cards/` — read its `HANDOFF.md` before changing one. After replacing a clip, raise its `?v=` number in both homepage files. The koala stands right of centre on desktop (placement is in `init()` in `js/home.js`); the intro's `max-width` in `home.css` is worked out from the same numbers, so change the two together. The last intro sentence is hidden on short screens (`home.css`; the shorter Chinese one comes back earlier, in `i18n.css`).
- `/viscovery/` — Full case study (personas, before/after IA slider, task-manager video)
- `/hangie/` — Full case study (matching-engine trilogy diagrams; operator V1/V2 and AML flow removed from the page 2026-11-24, images kept in `images/hangie/` for the planned pricing-story rewrite; gallery section commented out pending screens)
- `/ics/` — Full case study (twin-layer architecture, three theme showcases, token pipeline)
- `/accupass/` — Full case study (rebranding process, design application, UX research)

### Languages (added 2026-11-25, deployed 2026-12-08)
- English pages stay at `/x/`. Traditional Chinese pages live in `src/pages/zh/` and publish to `/zh/x/`. `src/pages/zh/zh.json` sets `lang: zh` for the whole folder.
- A page that exists in both languages sets `altHref` (the other language's URL) in its frontmatter. That one field turns on the language toggle (in `site-actions.njk`), the `hreflang` links, and the redirect below. A page without `altHref` gets none of them.
- `_includes/lang-head.njk` (included by `base.njk` and `home.njk`): hreflang links, Chinese fonts (Noto Sans TC / Noto Serif TC), and the script that sends a first-time visitor on an English page to the Chinese one when `navigator.language` starts with `zh`. Clicking a toggle stores the choice in `localStorage.lang`, and that choice wins from then on. Chinese URLs never redirect.
- `css/i18n.css`: all Chinese typography, scoped to `html[lang="zh-Hant"]`. Chinese sizes and leading are set here, not in `shared.css`. Its `h1` rules skip `h1.site-name` (the name on the homepage, Latin in both languages), which keeps the size set in `home.css`. The language toggle is styled in `actions.css`.
- Chinese copy comes from the `zh` column of the review pages in `../spec/case-studies/review/*.html`. Write Chinese pages from that master, not by translating the English page.
- Every case study has a Chinese page: home, YN, Viscovery, Hangie, ICS, Accupass (`/zh/accupass/`, added 2026-12-08). Both Accupass pages were rewritten from the review master that day. Cut from the old English page: My Role, Challenge A, the UX Research section, Reusable Design Asset, and Reflection. The two Challenge A photos and the journey map are still in `images/accupass/` but no longer used.
- Text inside images is English in both languages.
- YN (added 2026-12-07/08, both languages): `src/pages/yn.njk` (`/yn/`) and `src/pages/zh/yn.njk` (`/zh/yn/`), sharing `css/yn.css`. Its diagrams are HTML/CSS (`.fig` blocks in the page), not image files, so their text lives in the njk; the two pages have the same structure and markup, so a change to one usually needs the same change in the other. Product screenshots are in `images/yn/`. Both homepage cards link to it. English copy is the `en` column of `../spec/case-studies/review/yn.html`, written fresh from the Chinese master.
  - Figure captions go below the figure in `<p class="caption">`, the same as the other pages. Don't put a title inside the figure panel.
  - `js/lightbox.js` (loaded by a `<script defer>` at the end of both YN pages; styles in `css/yn.css`): any block with `data-zoom` opens the image inside it at full size. To use it on another page, load the script there and move the light box styles into `shared.css`.
- Project nav at the bottom of each case study runs in a loop: YN → Viscovery → Hangie → ICS → Accupass → YN. It is set by `prev*`/`next*` in each page's frontmatter, so a new case study means editing its two neighbours as well.

### Rules for inner-page changes (Choonie, 2026-12-08)
- A change to an inner page is checked against every case study, not just the one being edited. If it touches layout, apply it to all of them, in the shared file (`shared.css`, `i18n.css`, a shared include) rather than a per-page override. Example: the title-to-hero gap was fixed once in `shared.css` (`.hero-title` no longer has a min-height) instead of per page.
- Chinese pages use Chinese sub-headings. "My Role" is 「我的角色」 and "Team & Role" is 「團隊與角色」 on every Chinese page and in the `hz` column of the review masters. The result headings were translated the same day with wording Choonie approved (商業成果、營運效率、設計流程改善、系統穩定度、跨領域溝通、零設定啟用新專案、專注在創意、設計到程式的準確度). Proper terms stay in English: Foundation Layer, Creative Layer, Design Tokens Pipeline, Single Source of Truth, product names, job titles.
- Accupass (decided 2026-12-08): the team is three designers, the "Reflection" section is not published in either language, and the three sub-headings under Design Application carry no quoted tagline. The page title is just "Leading a Rebrand at Taiwan's Largest Event Platform" / 「在台灣最大活動平台主導品牌重塑」.
- Hangie page title (2026-12-08): no lead-in clause, and the verb is "design" because the page is about design work. "Designing a Web3 Matching Engine as a Product Owner" / 「以產品負責人身份設計 Web3 配對引擎邏輯」.
- Hangie research section (2026-12-08): it describes the research method, not the tools. The four step headings and the intro name no AI tools, and the figure is `_includes/hangie-research-fig.njk` (HTML + inline SVG, styled by `.rf` in `css/hangie.css`, labels switch on `lang`, vertical layout below 620px of figure width). It replaces `images/hangie/ai-workflow.webp`, which is no longer used. Don't bring tool names or logos back.
- "Reflection: What I'd Do Differently" sections: YN, Accupass and ICS have none (decided 2026-12-08); Viscovery and Hangie keep theirs. The Chinese heading is 「如果重來我會怎麼做」 (no 「不同」, which read as translated English). The cut text stays in the review masters with status `cut`. Don't add one back without asking.

### Pending Work
- About page
- Hangie gallery screens (placeholders preserved in commented-out block in `hangie.njk`)
- Convert `images/viscovery/task_manager.mov` to `.mp4`/`.webm` for cross-browser autoplay reliability

## Local dev server: run only one
Every `npx @11ty/eleventy --serve` watches `src/` and writes to the same `_site/`. Several running at once (for example one per Claude session) rebuild at the same moment, fail with `EPERM` on files the others hold, and leave images missing from `_site/` (404 on localhost; the source is untouched). Check for one already running before starting another. If images go missing locally, stop the extra servers and run `npx @11ty/eleventy` once.

## Dev Commands
```bash
cd d:/Vault/10-projects/portfolio/choonie
npx @11ty/eleventy --serve   # local dev server
npx @11ty/eleventy           # build to _site/
```
