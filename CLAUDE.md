# T Developments website (fast copy)

- **Source:** designer's AI-built site, https://dahy1.github.io/t-developments-website/ (repo `Dahy1/t-developments-website`, base commit `9eaf79f`). Never push to Dahy's repo.
- **Target:** `MohamedEzz524/t-developments-website`, GitHub Pages at https://mohamedezz524.github.io/t-developments-website/. Collaborators: `Dahy1`, `omarelmezayen` (push).
- **Stack:** static HTML/CSS/JS. GSAP + ScrollTrigger + Lenis on every page, three.js for the home T, a standalone 360° tour in `montro-tour/`. No build step for pages.
- **Rules:** keep the design and its motion as they are unless Sayed agrees. Media follows the hub rule (slot width × 1.2, max 1920, WebP q80, lazy below the fold). `noindex` stays while the site is a client preview.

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
