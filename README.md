# KIVU, public showcase site

Static site for **KIVU**: quality-targeted, page-aligned KV-cache allocation for
LLM inference. Vite + React + TypeScript, charts by Recharts, fonts self-hosted
(no runtime network dependency). Deployed to GitHub Pages.

The site exposes **results only**, never the mechanism. Every number it shows is
read at build time from the sanitized campaign summaries in `public/data/`; none
is typed into the source. If an expected field is missing, `src/data/data.ts`
throws at import time, so a wrong or blank figure breaks the build rather than
shipping.

---

## Prerequisites

Node.js ≥ 18 (developed on Node 24) and npm.

## Commands

```bash
npm ci                 # install exactly the locked dependencies
npm run dev            # dev server (HMR)
npm run build          # typecheck, then production build into dist/
npm run preview        # serve the production build locally on :4173
```

The build is self-contained: `public/data/` is committed, so it needs no other
repository present.

## Project layout

```
├── public/data/          # sanitized JSON + figure PNGs, committed
├── docs/                 # the white paper and its OpenTimestamps proof, SOURCE
├── src/
│   ├── data/data.ts      # strict mapping: JSON → typed UI values
│   ├── generated/        # derived from docs/, not edited by hand
│   ├── components/       # Nav, Footer, Reveal, ChartFrame, theme, small bits
│   └── pages/            # 7 site pages + the white paper
├── CITATION.cff          # citation metadata, matching the document
└── DESIGN_NOTES.md       # design system
```

### The white paper

`docs/` holds the document the author wrote and sealed; it is the source of
truth. `public/whitepaper.md` and `src/generated/whitepaper.ts` are derived from
it byte for byte, and carry its archive hash, contact address and DOI as they
appear in the text. Nothing is retyped, so the site cannot drift from the
document, and a value the document does not carry renders as a marked
placeholder rather than as an invention.

Verify the published copy still matches its source:

```bash
sha256sum docs/whitepaper_v1.md public/whitepaper.md   # must be identical
```

### Routing and base path

The app uses hash routing (`/#/two-regimes`), so deep links work on GitHub Pages
with no server rewrite, and `vite.config.ts` defaults `base` to `"./"`. Together
these make the build independent of the repository name. Set `BASE_PATH=/` only
for a user/organization page or a custom domain where absolute asset URLs are
wanted.

## Deploying

`.github/workflows/deploy.yml` builds and publishes `dist/` on every push to
`main`. Enable it once under **Settings → Pages → Source → GitHub Actions**. The
`.nojekyll` file is already included.

## Release sequence (do not reorder)

A Zenodo record is permanent; a site can be corrected. So the mutable artifact
goes first, and the immutable one records a URL that already works.

1. Put the site online and confirm the address resolves.
2. Check in production that the white-paper link and the archive hash display
   correctly.
3. Replace the file in the Zenodo draft with the final version, the one carrying
   the live site URL.
4. Publish on Zenodo and collect the definitive DOI.
5. Insert the DOI in the document, rebuild, redeploy. The site picks it up
   automatically: it reads the DOI out of `docs/`, and until one exists it shows
   "DOI reserved, published shortly" rather than a placeholder identifier.

## Before you go live (human checklist)

- [ ] Add the live site URL to the white paper in three places: under the author
      in the header, in Section 8 (Verification), and in Section 9 (Contact).
- [ ] Add `og:url` to `index.html` once the canonical URL exists.
- [ ] Confirm the live URL renders all 8 pages.
- [ ] After Zenodo: put the DOI in the document, rebuild, redeploy. Check that
      `CITATION.cff` picked it up.

The archive hash, the timestamp proof, the contact address and the DOI are all
read from `docs/`. Do not type them into the site.

## Licence and intellectual property

Results are disclosed; the mechanism is not. The distortion estimator, the
allocation solvers, the controllers and their implementations are proprietary
and held as trade secrets. This repository grants no licence to them.
