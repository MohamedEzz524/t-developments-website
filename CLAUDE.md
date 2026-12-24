# T Developments website (fast copy)

- **Source:** designer's AI-built site, https://dahy1.github.io/t-developments-website/ (repo `Dahy1/t-developments-website`, base commit `9eaf79f`). Never push to Dahy's repo.
- **Target:** `MohamedEzz524/t-developments-website`, GitHub Pages at https://mohamedezz524.github.io/t-developments-website/. Collaborators: `Dahy1`, `omarelmezayen` (push).
- **Stack:** static HTML/CSS/JS. GSAP + ScrollTrigger + Lenis on every page, three.js for the home T, a standalone 360° tour in `montro-tour/`. No build step for pages.
- **Rules:** keep the design and its motion as they are unless Sayed agrees. Media follows the hub rule (slot width × 1.2, max 1920, WebP q80, lazy below the fold). `noindex` (meta on every page) and `Disallow: /` in `robots.txt` stay while the site is a preview on github.io, so it never competes with tajdevelopment.net. **At launch on the real domain, remove both**, point `robots.txt` at the sitemap, and set up the 301 map in docs/audit.md (SEO section).
- **Facts:** copy and numbers come from the client's own site (tajdevelopment.net) or the designer's copy. Never invent claims. Email is `info@tajdevelopment.net` (no "s"; `tajdevelopments.net` has no mail server). WhatsApp `+20 114 800 6052`. Two offices: West Mall (Sheikh Zayed) and 50 Tourist Area (6th of October). Decisions D1–D8 approved 2026-12-25 (audit).

## Docs
- [docs/audit.md](docs/audit.md): audit, decisions, plan.
- `docs/lighthouse/`: Lighthouse JSON (`before/`, `after/`), `summ.js` prints the median table.

## Run locally
```
node tools/serve.js . 8080          # http://localhost:8080/t-developments-website/ (gzip, like Pages)
node tools/audit.js http://localhost:8080/t-developments-website docs/audit/after   # screenshots + console/overflow report
bash tools/lh.sh http://localhost:8080/t-developments-website docs/lighthouse/after # Lighthouse, headful (headless hangs the home WebGL)
```

## Deploy
Not deployed yet. Publish only after Sayed approves the final review (see audit D1, D8).
