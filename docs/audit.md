# T Developments site: audit (before)

Source: https://dahy1.github.io/t-developments-website/ (repo `Dahy1/t-developments-website`, commit `9eaf79f`).
Audited 2026-12-25 at 1440, 390 and 768 wide.

## How it was measured

- **Screenshots:** `node tools/audit.js <base> docs/audit/before` steps down every page at 90% of the viewport and records console errors, failed requests, overflow and small tap targets. The full set (about 600 JPEGs) stays local in `docs/audit/before/` (gitignored). The shots linked below are in `docs/audit/key/`.
- **Lighthouse:** `bash tools/lh.sh <base> docs/lighthouse/before` runs 3 mobile runs and 1 desktop run per page. Every run is **headful**: headless Chrome cannot finish the home page (its WebGL T hangs the renderer, `PAGE_HUNG`). The "before" runs read the untouched clone on a local gzip server (`node tools/serve.js`), so "after" can run on the same server. `docs/lighthouse/summ.js` prints the median.
- The scroll capture jumps straight to each position, so scrubbed animations (year and counter roll-ups, word reveals) sometimes show mid-motion. I re-checked every item below by scrolling and clicking in the built-in browser. Capture artefacts are left out of this list (for example the "empty red band" under the Montro films, which is the normal 135 px section padding).

## Baseline (mobile, median of 3, local)

| Page | Mobile score | LCP | TBT | CLS | Mobile weight | Desktop score | Desktop weight |
|---|---|---|---|---|---|---|---|
| Home | **47** | 7.2 s | 1050 ms | 0.000 | 1.8 MB | 67 | 2.2 MB |
| Montro Residence | **72** | 8.0 s | 113 ms | 0.002 | 2.0 MB | 79 | 2.5 MB |
| Elite West | **81** | 4.0 s | 144 ms | 0.000 | 1.8 MB | 77 | 1.8 MB |
| Pavia | **83** | 1.8 s | 527 ms | 0.000 | 4.6 MB | 71 | 7.8 MB |
| About | **77** | 3.7 s | 394 ms | 0.000 | 0.3 MB | 79 | 0.5 MB |
| Projects | **96** | 2.0 s | 119 ms | 0.000 | 0.9 MB | 99 | 1.3 MB |
| Media | **90** | 3.4 s | 53 ms | 0.000 | 1.4 MB | 99 | 1.7 MB |
| Contact | **92** | 2.3 s | 81 ms | 0.006 | 1.0 MB | 96 | 1.0 MB |
| Press article | **98** | 1.6 s | 9 ms | 0.000 | 0.4 MB | 98 | 0.7 MB |
| Montro 360° tour | **79** | 5.3 s | 0 ms | 0.012 | 0.7 MB | 97 | 0.7 MB |

Target: 90+ on mobile for every page. Under 90 now: Home, Montro, Tour, About, Elite West, Pavia. Full medians: [lighthouse/before.md](lighthouse/before.md).

SEO is 63 to 66 on every page only because of the deliberate `noindex`, which stays while the site is a client preview.

## Motion and flicker (top priority)

Tested in the built-in browser with the pane on screen (100 Hz display). A rAF loop scrolls each page down at 25 px/frame (normal) and 80 px/frame (fast), then back up at 80 px/frame. It logs every frame time and samples the opacity of every GSAP target in view to catch flashes (opacity drops below 0.3 and returns within 400 ms). Home also got a slow pass (14 px/frame): 100 fps, worst frame 10 ms. The pane runs on this PC's CPU without throttling, so real phones will show more long frames than this table.

| Page | Pins / triggers | Mobile fps (worst frame) | Desktop fps (worst frame) | Flashes | Long frames (> 50 ms) |
|---|---|---|---|---|---|
| Home | 6 / 32 | 94–100 (90 ms) | 98–100 (50 ms) | 0 | 2 mobile, fast pass |
| Montro | 1–2 / 21 | 91–98 (100 ms) | 99–100 (40 ms) | 0 | 3 mobile |
| Elite West | 0 / 28 | 98–100 (40 ms) | 99–100 (20 ms) | 0 | 0 |
| Pavia | 3 / 19 | 89–99 (110 ms) | 90–97 (70 ms) | 0 | 7 mobile, 1 desktop |
| About | 3–4 / 18–21 | 98–100 (60 ms) | 86–98 (90 ms) | 0 | 1 mobile, 3 desktop |
| Projects | 1 / 21 | 99–100 (20 ms) | not run | 0 | 0 |
| Media | 0 / 16 | 100 (10 ms) | not run | 0 | 0 |
| Contact | 0 / 16 | 98–100 (30 ms) | not run | 0 | 0 |
| Press | 0 / 16 | 100 (10 ms) | not run | 0 | 0 |

No element flashed on any page, and pins never jumped on the way down or back up. The flicker comes from CSS transitions that fight GSAP. On every frame GSAP writes a new value, the browser restarts a 0.4–0.8 s CSS transition toward it, and the element trails the scroll and wobbles when you reverse:

| # | Where | Conflict | What you see | Fix |
|---|---|---|---|---|
| F1 | Home, recognition rows | `.rec-row .dest` has `transition: transform .7s` for its hover nudge ([index.html:413](../index.html)); GSAP reveals it with `y` ([index.html:1953](../index.html)) | The destination names slide in late and smeared | Move the hover nudge to an inner span |
| F2 | Montro, pinned hero (scrubbed) | `.mr-veil` `opacity .7s` and `.mr-tcard` `opacity .6s, transform .8s` ([montro.css:64-65](../assets/css/montro.css)); GSAP scrubs both ([montro.js:52-57](../assets/js/montro.js)) | The text card trails the scroll by most of a second and lurches when you scroll back | Drop both transitions (the scrub already eases them) |
| F3 | Elite West, plan markers | `.ew-mk` `transition: opacity .4s` ([elite.css:198](../assets/css/elite.css)) vs GSAP `autoAlpha` | Markers fade in late and soft | Transition only `box-shadow`, leave opacity to GSAP |
| F4 | Pavia, map landmarks | `.pv-lm` and the route path have `opacity .5s` vs GSAP `opacity` | Landmarks pop in late | Same fix: let GSAP own opacity |

Measured lag, current CSS vs the same page with the transition switched off in the browser (no site code changed):

| # | Measure | Now | Transition off |
|---|---|---|---|
| F1 | Biggest gap between where GSAP puts a destination name and where it shows, during a 1.5 s scroll past the rows | 8.8 px | 0 px |
| F2 | Montro text card opacity at the moment the scroll reaches the end of the hero | 24% | 100% |
| F2 | Frames until the card fades out after scrolling back | 19 | 6 (GSAP's own `scrub: .3` smoothing) |

Clip: [f2-montro-hero-before.mp4](motion/clips/f2-montro-hero-before.mp4) records the Montro hero down and back up at 1280 px, about 12 fps from the built-in browser. The text card fades in after the scroll stops. Side by side: [f2-montro-hero-before-after.mp4](motion/clips/f2-montro-hero-before-after.mp4) ([gif](motion/clips/f2-montro-hero-before-after.gif)), same script on both copies (rest 0.15 s, scroll 0 to 1000 px in 0.7 s, hold 1.6 s), 1280x800, about 30 fps. Untouched (left): the card is still hidden at t=0.95 s and shows by t=1.36 s. Fixed (right): the card is in at t=0.93 s, as the scroll lands.

**Fps after the fixes** (2026-12-25, pane on screen, same rAF test: down 25 px/frame, down 80, up 80). Cells read fps / worst frame ms / frames > 50 ms / flashes.

| Page | Desktop 1440 down 25 | down 80 | up 80 | Mobile 375 down 25 | down 80 | up 80 | GSAP/CSS fights |
|---|---|---|---|---|---|---|---|
| Home | 99/50/0/0 | 100/10/0/0 | 100/20/0/0 | 98/60/1/0 | 100/20/0/0 | 99/40/0/0 | 0 |
| Montro | 99/30/0/0 | 100/10/0/0 | 97/70/1/0 | 88/550/1/0, repeat 100/20/0/0 | 88/190/1/0, repeat 100/10/0/0 | 100/10/0/0 | 0 |
| Elite West | 99/30/0/0 | 100/10/0/0 | 100/10/0/0 | 99/60/1/0 | 100/10/0/0 | 99/20/0/0 | 0 |
| Pavia | 83/160/8/0, repeat 94/30/0/0 | 87/50/0/0, repeat 99/20/0/0 | 94/20/0/0 | 82/1020/1/0, repeat 98/20/0/0 | 93/70/1/0 | 100/10/0/0 | 0 |

No flashes anywhere. The single long frames on the first mobile pass of Montro (550 ms) and Pavia (1020 ms) are cold loads: a repeat pass on the fixed copy and a pass on the untouched copy (Pavia 99/30, Montro 99/30) both run clean. Media and lazy loading (performance step) should remove them for first visits.

**Fixed 2026-12-25** (approved), each checked in the built-in browser against the untouched copy:

| # | Change | Result |
|---|---|---|
| F1 | Hover nudge moved from `transform` to the CSS `translate` property ([index.html:413-414](../index.html)); GSAP keeps `transform` | Gap 8.8 px to 0 px; hover look unchanged |
| F2 | CSS fades on the veil and card held off while the scroll scrubs them, switched on only as the tour opens or closes ([montro.js](../assets/js/montro.js)) | At 1440×900: card 12% to 98% visible when the scroll stops, fade-in lag 61 to 0 frames, fade-out lag 57 to 13. Tour open and close still fade |
| F3 | Marker fade held off until the markers have dropped in ([elite.js](../assets/js/elite.js)) | No fight; the filter fade still runs (1 to 0.16 in 0.4 s) |
| F4 + P3 | The map-key fade only runs while the key is in use (`.keying`), and the dim rule now wins over GSAP's inline opacity ([pavia.css](../assets/css/pavia.css), [pavia.js](../assets/js/pavia.js)) | No fight. **P3 (found while fixing):** pointing at a key line never dimmed the other landmarks (0 of 6) because GSAP's inline `opacity:1` beat the class rule. Now 6 of 6 dim and come back |

`tools/motion-pane.js` holds the pane checks (`__info`, `__mt`, `__play`); fetch and eval it on any page.

Checks that passed:
- Lenis is stopped and the page is locked while the menu is open. Escape and the close button both restore scroll. Opening runs with no long frames, and closed-menu links can't be reached with Tab.
- The page curtain starts in CSS covering the screen (`translateY(0)` in [site.css:67](../assets/css/site.css)), so no content flashes before it lifts. A slow image can't hold it shut past 1.5 s.
- Home's preloader is fixed in CSS before any script runs, so the page doesn't flash before the intro.
- Every page script reads `prefers-reduced-motion`, and Pavia uses `gsap.matchMedia` for it. The built-in browser can't emulate reduced motion, so this was checked in the code, not live.

Not covered yet: the load intro frame stall (the earlier Playwright pass on Press logged 340 ms on desktop), a live hover pass on desktop cards, and the gallery swipe.

## Site-wide issues (every page)

| # | Issue | Effect | Fix |
|---|---|---|---|
| G1 | **Forms send nothing.** Every "Request a call" form and the footer newsletter call `preventDefault`, then show a "A T advisor will call you" message. No data leaves the page. | Every lead is lost. | Wire them to a real endpoint (see decision D3). |
| G2 | Render-blocking chain: Fontshare CSS (Satoshi, 5 weights) in `<head>`, plus `@import` of Google Fonts / Fontshare inside `montro.css`, `elite.css`, `pavia.css`, `projects.css` (CSS → CSS → font, three round trips). | FCP 2.2 to 2.6 s on every page. Lighthouse estimates 1.1 to 1.5 s savings. | Self-host the fonts as WOFF2, subset to Latin, preload the 2 weights above the fold, drop the `@import`s. |
| G3 | GSAP, ScrollTrigger and Lenis load from two CDNs (cdnjs, unpkg) as blocking scripts in `<head>`; three.js comes from a third (jsDelivr). | Four extra origins and connection setups before first paint. | Self-host the same versions, load with `defer`. |
| G4 | Image "warm-up" in `site.js` switches every `loading="lazy"` image to eager when it comes within 150% of the viewport, **horizontally too**. In sideways galleries that means the whole strip at once. | Pavia downloads 4.7 MB on load and Chrome fails a request with `ERR_INSUFFICIENT_RESOURCES`. | Limit the warm-up margin to the vertical axis and to a few images at a time. |
| G5 | Photos are exported 2200 px wide (cap is 1920). Some `img` have no `width`/`height` (Pavia logo, Elite plan sheets, tour aerial). | Extra bytes; Lighthouse flags `unsized-images`. | Re-export to slot × 1.2, max 1920, WebP q80; add dimensions. |
| G6 | Footer social links are 15 px tall, form radio inputs 13 px. | Hard to tap on phones (target 24 px minimum, 44 px ideal). | Pad the hit areas; no visual change. |
| G7 | The floating header (logo, menu pill, hotline, Enquire) has no backing and sits over text and forms on every page. | Logo letters collide with body text; on Home the Hotline pill covers the form card. | Design call, see decision D5. |
| G8 | Canonical, Open Graph, JSON-LD and `sitemap.xml` URLs are hardcoded to `dahy1.github.io`. | Wrong URLs on the new host. | Point them at `mohamedezz524.github.io/t-developments-website/`. |
| G9 | `_headers` and `.htaccess` do nothing on GitHub Pages; Pages serves everything with a 10 minute cache. | Lighthouse "cache" audit stays red. | Can't fix on Pages. Keep the files for a future host. |
| G10 | Contrast: quiet labels on the project palettes miss 4.5:1 (Montro `#a27f74` on `#f0e2cd` 2.8:1, Elite `#9a7d70` on `#faebd6` 3.2:1, Pavia `#a1592b` on `#d5cdb8` 3.3:1, footer note `#6f747a` on `#0f1013` 4.0:1). | Small labels hard to read. | Darken each label tone a step; see decision D6. |
| G11 | ARIA: `aria-label` on plain `div` (Pavia, Elite reels); `dl` with `div > em` children (Montro numbers); several buttons whose `aria-label` doesn't contain the visible text. | Screen reader noise; a11y 91 to 96. | Markup fixes only. |
| G12 | Films play from Google Drive (`/preview` iframe; on phones it opens Drive in a new tab). The Montro hero film is a 92 MB MP4 on tajdevelopment.net. | Slow start, Drive chrome and quota limits, phones leave the site. | Decision D4. |

## Page by page

### Home (`index.html`)
- **H1 Performance:** mobile score 47, LCP 7.2 s, TBT 1,050 ms. Causes: the preloader keeps the hero hidden for about 4 s (LCP waits for it), three.js (about 170 KB gzipped) is parsed before the preloader can start, and the chrome T renders every frame with a physical clearcoat material at up to 2× pixel ratio, even when nothing moves. Headless Chrome loses the WebGL context entirely.
- **H2 The seven Ts are clipped at 390 and 768:** the active word loses its last letter ("TRANSFORMATIO|N", "TIMELES|S"). The list is sized to `8.4vw`, which is too wide for the longest word beside its number.
  ![](audit/key/home-m-values-clipped.jpg) ![](audit/key/home-t-values-clipped.jpg)
- **H3 Header over the contact card** at the end of the page (G7).
  ![](audit/key/home-d-header-over-content.jpg)

### Montro Residence
- **M1 Consent text squeezed** into a one-word column beside the button on mobile.
  ![](audit/key/montro-m-consent.jpg)
- **M2** The full 360° tour is embedded as an iframe in the second section, so the page also boots the tour app and loads its 553 KB `aerial_full.webp`. It also loads 553 KB `aerial_full.webp` and three brand textures (154 to 224 KB) at full size on a phone. LCP 5.0 s. Fix: load the iframe only on tap (poster + "Start the tour"), or when it is one screen away.

### Pavia
- **P1** 4.7 MB on first load and the failed request (G4). TBT 570 ms.
- **P2 WhatsApp button covers the "Request a call" arrow** on mobile.
  ![](audit/key/pavia-m-form-fab.jpg)

### Elite West
- **E1** Plan sheet images without dimensions; reels `aria-label` on a `div`.
- **E2** Plan bar markers (`.ew-mk`) are 12 × 64 px tap targets.

### About, Projects, Media, Contact, Press (3), 404
- Menu, page curtain and Back button work (checked on mobile in the built-in browser). No layout bugs found at the three widths beyond the site-wide items. About LCP 3.7 s (render-blocking chain).

### Montro tour (`montro-tour/`)
Measured in the built-in browser at 375 × 812:
- **T1** The master plan loads 647 KB (fine).
- **T2 Entering one 360° view downloads 6.5 MB.** About 2.4 MB is the view itself (six 1536 px faces, 300 to 620 KB each). The rest comes from prefetching every linked view 1.5 s later. On a real phone (DPR 2 to 3) it also swaps in the 3072 px `_hi` faces (about 1 MB each), so one view costs about 12 MB on mobile data.
- **T3** The tour, the building views, the floor plans and the callback form all work. There were no console errors.
- Fix: re-encode the faces at q80 (1536 px faces should land around 150 to 250 KB), prefetch only the next view and skip it on `saveData` / slow connections, and use `_hi` only on desktop or when the visitor zooms in (D7).

## SEO

### The client's live site today (tajdevelopment.net, read only)

- **Platform:** WordPress 6.8 with the WPResidence real-estate theme, Elementor and WPBakery. English only (`lang="en-US"`). No Arabic version, no hreflang. `/ar/` and `/en/` return 404, and the REST API answers "maintenance mode".
- **Tags:** no meta description on any page and no Open Graph or Twitter tags. There is no JSON-LD anywhere. Titles are "Page · TAJ DEVELOPMENTS", with typos ("compund montro sheikh zayed"). The home, about and project pages have no H1.
- **robots.txt** points to `https://taj-realestate.com/sitemap.xml`, an older domain. That file lists `taj-realestate.com` URLs, not tajdevelopment.net. The working sitemap is WordPress core `wp-sitemap.xml`.
- **The sitemap leaks junk:** 42 pages, most of them theme demo pages (dashboard, PayPal, Stripe, Zillow estimate, sold properties), 6 demo listings ("townhouse-for-sale", "test") and 47 `estate_agent` profiles that look like spam sign-ups.
- **Mixed content:** the home page pulls Poppins fonts over `http://` from `test.fast-eagle.com` (blocked, 280+ console errors).
- **Real facts, matching the new site:**
  - hotline 16702, WhatsApp 0114 800 6052, office 20 West Mall, Sheikh Zayed, since 1995
  - Chairman Abdelmonem Abou Elaw, CEO Ahmed Abdel Monem
  - the press stories (Swiss Inn partnership, Al-Ta'meir, El-Motawer)
  - Facebook `taj.development.eg`, Instagram `tajrealestateegypt`, YouTube `@tajdevelopment2023`
- **Conflicts with the new site (Sayed to confirm):**
  - **C1 Email.** The old site uses `info@tajdevelopment.net`; the new site uses `info@tajdevelopments.net` everywhere (59 places). `tajdevelopments.net` has **no mail server** (no MX record), so every mail link on the new site goes nowhere. `tajdevelopment.net` has one. I'll switch to `info@tajdevelopment.net` unless told otherwise.
  - **C2 Second office.** The old footer also lists "50 Tourist Area, 6th of October". The new site shows only West Mall. Add it?
  - **C3 WhatsApp.** The old chat widget uses `+20 111 668 0555`, while the old page text and the new site use `+20 114 800 6052`. Which is the sales line?
  - **C4 Team.** The old home lists "Dr. Ali, Manager"; the new About page shows only the Chairman and CEO. Leave as is?

### The new site today

Already better than the live site on every point:
- a unique title and description per page
- exactly one H1 per page (Home's is visually hidden; Elite West's is the logo image with alt text)
- no skipped heading levels, alt on every `img`, `lang="en"`
- canonical, OG and Twitter tags, a favicon set
- `RealEstateAgent` + `WebSite` JSON-LD, `sitemap.xml`

Gaps:
- **S1** Canonical, OG, JSON-LD and sitemap URLs point at `dahy1.github.io` (G8). The JSON-LD email is the dead `tajdevelopments.net` (C1).
- **S2** Titles miss the words people search for ("About | T Developments"). Proposed pattern: "Montro Residence, hotel apartments in Sheikh Zayed | T Developments". Only facts already on the page.
- **S3** Descriptions on Pavia (195 characters) and Montro (173) get cut in results; trim to about 155.
- **S4** The tour has no H1. The JSON-LD lacks `geo`, `openingHours` (the "Saturday to Thursday, 10 am to 7 pm" already on the page) and the second office (C2). Each project page should carry its own `Residence`/`ApartmentComplex` + `BreadcrumbList`, and press pages a `NewsArticle`.
- **S5** `robots.txt` says `Disallow: /` and every page has `noindex`. That's right for the preview: it keeps it out of Google while it lives on github.io. It also means Lighthouse SEO can't pass `is-crawlable` on the preview, so I'll measure SEO 100 on a launch build with both removed and report that score separately.

### Keeping old URLs alive at launch (plan for the final host; Pages can't do 301s)

| Old URL (tajdevelopment.net) | New URL | |
|---|---|---|
| `/` | `/` | |
| `/about-us/`, `/about-us-2/` | `/about.html` | 301 |
| `/contact-us/`, `/call-request/`, `/meeting-request/` | `/contact.html` | 301 |
| `/property-search/`, `/property-list/`, `/advanced-search/` | `/projects.html` | 301 |
| `/compound-montro-sheikh-zayed/` | `/montro-residence.html` | 301 |
| `/compound-pavia-sheikh-zayed/` | `/pavia.html` | 301 |
| `/elite-west/`, `/elite-west-project/`, `/estate_property/elite-west-compound-copy*/` | `/elite-west.html` | 301 |
| `/blog-list-no-sidebar/` | `/media.html` | 301 |
| `/montro-residence-officially-partnered-with-swiss-inn-hotels/` | `/press-swiss-inn.html` | 301 |
| `/al-tameir-plog/` | `/press-al-tameir.html` | 301 |
| `/al-tameir-plog-2/` | `/press-el-motawer.html` | 301 |
| `/privacy-policy-2/`, `/terms-of-user/` | (no page on the new site yet) | needs pages, or 410 |
| theme demo pages, `/estate_agent/*`, `/estate_property/*` (demo), `/property_area/*`, `/category/*`, `/dashboard-*`, `/stripe/`, `/paypal-processor/` | none | 410 Gone |
| `taj-realestate.com/*` (old domain) | same mapping on the new domain | 301, if the client still owns it |

At launch: remove `noindex` and `Disallow: /`, point `robots.txt` at the new sitemap, submit it in Search Console, and keep the redirect map for at least a year.

## Bugs fixed (2026-12-25)

Checked in the built-in browser at 390, 768 and 1440 px against the untouched copy. No console errors on any page.

| ID | Fix | Check |
|---|---|---|
| H2 | **Not a bug.** The audit shot caught the light wipe halfway across a word. | At 390 px the longest word ends at 300 of 372 px; at 768 px at 568 of 729 px. Every word lights fully once the wipe ends. |
| M1 | `.send-row` wraps and the note keeps at least 180 px, so on a phone it drops under the button ([site.css](../assets/css/site.css)). Desktop layout unchanged. | Montro at 390 px: note 240 px wide, 2 lines, below the button (was a one-word column). |
| P2 | The WhatsApp button steps aside while any form's send button passes under it ([site.js](../assets/js/site.js)). | Pavia at 390 px: hidden while the button overlaps it, back once it moves on. |
| G6 | Footer social links, Home and Projects WhatsApp links, Pavia and Montro "Projects" links padded to 24 px+ with negative margins, so nothing moves. | Scan of every link, button and input at 390 px on 7 pages: 0 under 24 px (was 6). |
| E2 | Left as is. The Elite plan bar packs 19 homes into 320 px (some 0 to 7 px apart), so bigger hit areas would overlap. The filter chips above reach the same homes. | |
| G8 | 133 `dahy1.github.io` URLs (canonical, OG, Twitter, JSON-LD, sitemap, tour) now point at `mohamedezz524.github.io`. | `grep` finds none left outside `docs/`. |
| G11 | Labelled divs get a role (dock `group`, reels `region`); the decorative footer mark loses its label; the Montro numbers `dl` holds only `dt`/`dd`; the history odometer is one image named with the current year; the WhatsApp button, Pavia map stops and Pavia film labels contain their visible text. | Numbers look the same at 1440 px. |
| G1 | Every request form and the newsletter post through [lead.js](../assets/js/lead.js) to Web3Forms (D3). **The access key is still empty**, so nothing is sent yet; the form now says "Online requests are not switched on yet. Please call 16702 or WhatsApp us" in red instead of a false "an advisor will call you". Paste the key into `ACCESS_KEY` and the forms go live. | Home, Pavia, Contact and the newsletter tested: message shows, no success screen, no errors. |
| C1 | Every `info@tajdevelopments.net` (links, text, JSON-LD, the contact script) is now `info@tajdevelopment.net`, the domain that has a mail server. | No `tajdevelopments` left in the site files. |
| C2 | The 6th of October office ("50, Street 6, Touristic Village", the wording already on the Contact page) joins West Mall in the footer of all 11 pages and in the JSON-LD address list (Home, Contact). The opening hours stay with the West Mall sales office; the site has no hours for October. | Footer checked at 390 and 1440 px; JSON-LD parses. |

Changed CSS and JS files got a new `?v=` so Pages serves the new copies.

## Performance work (2026-12-25)

Design and motion unchanged: each change was checked against the untouched copy in the built-in browser (screens, scroll, console).

| ID | Change | Measured |
|---|---|---|
| G3 | GSAP, ScrollTrigger, Lenis and three.js served from `assets/vendor/`; no CDN hosts left. | One host per page; no DNS or TLS waits. |
| G2 | Fonts self-hosted as WOFF2 in `assets/fonts/` (Google ones cut to Latin), one `fonts.css`, the two body weights preloaded on every page plus each project's display face. | Zero external requests on Elite and Montro. |
| G4 | Lazy images warm three at a time; reel prints wait as `data-src` until their strip is a screen away; Pavia's hero sends its 21 coarse frames at once and the other 63 on the first scroll. | Pavia, phone, first 6 s: 4346 KB / 101 images -> 1050 KB / 24. |
| M2 | The Montro tour iframe loads on the first scroll, tap or key; the aerial poster stands in until then. | 721 KB (13 requests) fewer until the visitor moves. |
| G5 | 53 photos wider than 1920 px resized to 1920 (WebP q80), srcset widths updated, `width`/`height` added to the last three unsized images. | 17.9 MB -> 13.2 MB on disk; no visible loss in a 1:1 crop. |
| H1 | Home (D2): a three.js build with only the 27 classes it uses; pixel ratio 1.5 on touch screens; a frame identical to the last is not drawn while no dust shows; a second visit in the session draws the T four times faster. | three.js 167 -> 134 KB gzipped; 0 draws while the T stands as the Montro window (was ~200 a second); hero at 2.3 s on a repeat visit (3.5 s first). |
| D7 | Tour: the 3072 px faces only on large non-touch screens, never on data-saver; after a view opens only the view straight ahead is prefetched. Re-encoding the faces at q80 saved 4-6%, so they stay. | First 360 view on a phone: 8350 KB -> 4884 KB. |
| CLS | Press pages: the masthead name starts at its fitted size (container units), the grain waits for load. A regression from the G2 font swap, caught in the after run. | Press CLS 0.538 -> 0. |
| P1 | Home projects on phones: open card takes 7 shares, place name on one line, sizes and building codes on one line, the T drawing hides when it would sit on the heading, description hidden under 640 px tall. `html{overflow-x:clip}` stops a 320 px phone widening to 373 px (also in the designer's copy). | No card overflows at 320, 360, 369, 390 px. |
| P2 | Pinned stories (history, seven Ts): a fast flick plays only the step it lands on. | Fast flick: 4 overlapping transitions -> 1; slow scroll unchanged. |

### Lighthouse before / after (local, gzip, headful)

Mobile is the median of 3 runs, desktop 1 run. Full tables: [before.md](lighthouse/before.md), [after.md](lighthouse/after.md). Raw JSON stays local (gitignored); `node docs/lighthouse/summ.js <dir>` rebuilds a table.

| Page | Mobile score | Mobile LCP s | Mobile TBT ms | Mobile KB | Desktop score |
|---|---|---|---|---|---|
| Home | 47 -> 52 | 7.2 -> 5.6 | 1050 -> 1392* | 1840 -> 1607 | 67 -> 84 |
| Montro | 72 -> 55* | 8.0 -> 5.9 | 113 -> 79 | 2059 -> 1409 | 79 -> 97 |
| Pavia | 83 -> 91 | 1.8 -> 1.4 | 527 -> 326 | 4697 -> 1209 | 71 -> 98 |
| Elite West | 81 -> 89 | 4.0 -> 3.6 | 144 -> 85 | 1796 -> 740 | 77 -> 99 |
| Projects | 96 -> 98 | 2.0 -> 1.4 | 119 -> 122 | 951 -> 957 | 99 -> 100 |
| About | 77 -> 89 | 3.7 -> 3.0 | 394 -> 290 | 323 -> 325 | 79 -> 100 |
| Media | 90 -> 95 | 3.4 -> 2.9 | 53 -> 24 | 1422 -> 1425 | 99 -> 100 |
| Contact | 92 -> 97 | 2.3 -> 1.8 | 81 -> 56 | 984 -> 987 | 96 -> 98 |
| Press | 98 -> 99 | 1.6 -> 2.1 | 9 -> 11 | 362 -> 234 | 98 -> 99 |
| Tour | 79 -> 99 | 5.3 -> 1.4 | 0 -> 18 | 732 -> 729 | 97 -> 100 |

CLS stays at 0 on every mobile page.

\* TBT on Home and Montro swings from run to run (Montro: 52 to 77 over 5 runs). A trace shows the long task is Chrome tearing down Lighthouse's blank page on the GPU (`LayerTreeHost::~LayerTreeHost`, `CommandBufferHelper::Finish`, 350-500 ms), not site code. The untouched copy swings the same way (66, 50, 47). LCP, the figure the site controls, improved on both: Montro 8.0 -> 5.9 s, Home 7.2 -> 5.6 s.

## Decisions for Sayed

| # | Question | My recommendation |
|---|---|---|
| D1 | New repo public or private? Pages on a private repo needs a paid plan. | Public, with `noindex` kept. |
| D2 | Is the 3D chrome T and the 4 s preloader untouchable? Home can't reach 90 on mobile with them as they are. | Keep both, but: build three.js locally with only the parts used, start the drawing before three.js finishes loading, stop rendering when the T is still, cap pixel ratio at 1.5 on phones, and skip the long intro on a repeat visit in the same session. If that still lands under 90, show you the numbers before cutting anything visible. |
| D3 | Where should leads go? Options: Formspree or Web3Forms (free tier, email per lead), a Google Apps Script into a Sheet, or a WhatsApp hand-off. | Web3Forms or Formspree to the sales inbox. Needs an access key from the client's email. |
| D4 | Films: keep Google Drive, or move to YouTube (unlisted) / Bunny Stream with a click-to-load poster? | YouTube unlisted with click-to-load. Re-encode the 92 MB hero film to about 15 MB if it stays self-hosted. |
| D5 | Floating header over content: keep as designed, or hide it on scroll down and bring it back on scroll up? | Hide on scroll down, show on scroll up. Same look, no overlap. |
| D6 | Darken the quiet label colours a step to pass contrast? | Yes, a small shift. I'll show before/after crops. |
| D7 | 360° tour faces: 3072 px "hi" faces load on any phone (the threshold is screen × DPR ≥ 1400). Cap phones at the 1536 faces and keep 3072 for desktop zoom only? | Yes. |
| D8 | Deploy: Pages from the repo root would also publish `docs/` and `tools/`. | Serve Pages from a GitHub Actions workflow that uploads only the site files. |

**Approved by Sayed on 2026-12-25:** D1–D8 as recommended, plus fixes F1–F4. C1: switch to `info@tajdevelopment.net`. C2: add the 6th of October office. C3: keep `+20 114 800 6052`. C4: leave the About page as is.

Still needed from the client: an email-service access key for D3 (lead forms) and unlisted YouTube copies of the films for D4.

## Plan after approval

1. Bugs: G1 (after D3), H2, M1, P2, G6, G8, G11.
2. Performance: G2, G3, G4, G5, H1 (within D2), M2, tour (D7).
3. Before and after screenshots per section at 1440 / 390 / 768, Lighthouse median table.
4. Publish to `MohamedEzz524/t-developments-website` after your review.
