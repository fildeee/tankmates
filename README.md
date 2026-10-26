# TankMates

TankMates is a simple, free freshwater aquarium stocking calculator. Enter your tank size and filter, add the fish you have (or want), and it instantly shows:

- **Stocking level**: how much of the tank's capacity your fish use.
- **Filtration**: whether your filter flow is enough for the tank and its bioload.
- **Compatibility**: plain-English warnings about group sizes, tank size, aggression, fin nipping, predation, shrimp safety, water parameters and species-specific needs.
- **Water parameters**: the temperature and pH range that suits every species you picked.

Everything fits on one screen with no page scrolling. On wider screens, **Tank** and **Fish** tabs sit on the left and live results on the right. On phones, results get their own tab, and a summary strip stays visible while you edit. A button in the header switches between light and dark mode; the page follows the system setting until you choose.

It is one page with no accounts, backend, ads or analytics. Everything runs in the browser. Every visit starts with an empty tank: no fish and empty fields. Nothing is saved between visits or put in the URL.

> **The species data is unverified.** All 335 species entries were written from general aquarium knowledge and every one has `verified: false`. Sizes, temperatures, pH ranges, minimum tanks and temperaments need checking against reliable sources before you rely on them. See [Adding or editing species](#adding-or-editing-species).

## Running locally

You need Node.js 22.12 or newer.

```bash
npm install
npm run dev        # development server at http://localhost:5173
npm test           # unit tests (Vitest)
npm run lint       # ESLint
npm run build      # type-check and build the static site into dist/
npm run preview    # serve the production build at http://localhost:4173
```

## Configuration

`src/config.ts` holds the app name, tagline, meta description, the "Report incorrect fish info" email address (placeholder `hello@example.com`) and `SITE_URL`. The values are used in the UI, and a small Vite plugin in `vite.config.ts` writes them into the `<head>` tags in `index.html`.

**Before deploying, set `SITE_URL`** to your real domain. Open Graph and Twitter previews need an absolute image URL.

## How the formulas work

All calculation code is pure TypeScript in `src/lib/`, separate from the React components. **Every tunable number is in `src/lib/constants.ts`**, with comments. Run `npm test` after changing any of them.

### Stocking

1. **Bioload per fish** = `(adultSizeCm / 5) ^ 1.7 × bodyMassFactor`
   A 5 cm average-bodied fish scores 1 unit. Bioload grows faster than length because bigger fish have far more mass. The exponent of 1.7 sits between linear (1) and full body mass (3), since waste output grows a little slower than mass. `bodyMassFactor` is set per species. Rough guide: shrimp 0.2, slender fish 0.7–0.8, average 1.0, deep-bodied 1.3–1.5, heavy waste producers such as plecos, goldfish and big cichlids 1.8–2.5.
2. **Tank capacity** = `actual water volume (L) × 0.33 × surface factor`
   The actual water volume is the figure you enter, or else the box volume less what plants and their substrate take up (`PLANT_VOLUME_DISPLACEMENT`: none 0%, low 2%, moderate 5%, heavy 8%). Through the volume, plants slightly raise the stocking % and lower the typical filter flow.
   The surface factor is `(40 / tank height in cm) ^ 0.25`, clamped to 0.85–1.15. For a rectangular tank, surface area per litre depends only on height, so shallow tanks get a small bonus for better gas exchange and tall tanks a small penalty.
3. **Stocking %** = total bioload ÷ capacity × 100. The bar is green below 85%, amber from 85% to 100%, and red above 100%.

The calibration targets about 75% for 10 neon tetras and 6 corydoras in a 65 L tank, and about 50% for one adult oscar in 300 L. Adjust `CAPACITY_UNITS_PER_LITRE` to make the whole calculator stricter or more lenient. Adjust `SIZE_EXPONENT` to change how heavily large fish count compared with small ones.

### Filtration

- **Unknown filter:** the flow starts empty. If you don't know your filter's flow, **Not sure? Use the typical value** switches the first filter to a *typical* filter for the tank size, `TYPICAL_FILTER_TURNOVER_PER_HOUR` (6) × water volume. It follows the tank volume until you type your own figure. While the flow is assumed, a weak result is only a heads-up asking for the real rating, not a problem.
- **Recommended flow** = `volume × 5 × (1 + 0.3 × stocking fraction) × plant factor`. Without plants, that is 5× turnover per hour for a lightly stocked tank, rising to 6.5× at 100% stocking.
- **Plant factor:** live plants take up ammonia and nitrate, so the Plants setting lowers the recommended flow. The factors are `PLANT_FILTRATION_FACTOR`: none 1.0, low 0.95, moderate 0.9, heavy 0.8.
- **Filtration %** = total flow of all filters ÷ recommended flow. Higher is better. The bar is green at 100% or more, amber from 85%, and red below 85%.

### Compatibility checks (`src/lib/compatibility.ts`)

| Check | Problem or heads-up |
| --- | --- |
| Overstocked (> 100%) / nearly full (85–100%) | Problem / heads-up |
| No filter, filter too weak (< 85%) / borderline (85–100%) | Problem / heads-up (always a heads-up while the flow is the assumed typical value) |
| Fewer than the species' `minGroupSize` | Problem |
| Water volume below `minTankLitres` | Problem |
| Tank length below `minTankLengthCm` | Problem |
| An aggressive fish kept with peaceful fish | Problem |
| A fin nipper kept with long-finned species | Problem |
| A predatory fish kept with fish under `PREDATION_SIZE_RATIO` (0.33) of its adult length | Problem |
| Shrimp or small invertebrates with predators (problem), or with non-peaceful fish or fish ≥ 8 cm (heads-up) | Both |
| No overlapping temperature or pH range | Problem |
| Each species note, for example "needs driftwood" or "jumps, keep a lid" | Heads-up |

## Adding or editing species

Species live in `src/data/species/` as JSON batch files of about 50 entries each. `src/data/index.ts` merges them. Each entry follows the `Species` type in `src/types.ts`:

```json
{
  "id": "neon-tetra",
  "commonName": "Neon Tetra",
  "scientificName": "Paracheirodon innesi",
  "aliases": ["Neon"],
  "category": "tetra",
  "adultSizeCm": 3.5,
  "bodyMassFactor": 0.8,
  "minTankLitres": 40,
  "minTankLengthCm": 45,
  "tempMinC": 20,
  "tempMaxC": 26,
  "phMin": 5.5,
  "phMax": 7.5,
  "temperament": "peaceful",
  "finNipper": false,
  "longFinned": false,
  "predatory": false,
  "invertebrate": false,
  "minGroupSize": 6,
  "swimLevel": "middle",
  "notes": [],
  "verified": false
}
```

- **Editing:** change the values in the JSON file. Once you have checked an entry against reliable sources, set `"verified": true` and update the `verified` expectation in `src/data/species.test.ts` (it currently requires every entry to be unverified).
- **Adding:** add the entry to any batch file, or create a new `batch-08-….json` and import it in `src/data/index.ts`.
- **Never rename an `id`.** The app refers to species by id.
- **`notes`** are shown as heads-up warnings. Write each one as a single sentence that names the issue and what to do, ending with a full stop.
- **`category`** must be one of the ids in `CATEGORIES` in `src/types.ts`.
- **`predatory`** means the species will eat tankmates small enough to fit in its mouth, including opportunists like angelfish.

Run `npm test` afterwards. The validation test checks required fields and types, sensible ranges (`tempMinC < tempMaxC`, `phMin < phMax`, positive sizes), valid categories and enums, and that there are no duplicate ids, scientific names or common names.

## Theme

Colours are CSS variables at the top of `src/index.css`: one set for light and one for dark. The theme button stores the choice in localStorage (`tankmates:theme`) and sets `data-theme` on `<html>`. A tiny inline script in `index.html` applies it before the first paint so there is no flash.

## Images

`public/favicon.svg` is the logo mark. `design/og-image.svg` is the source of the social preview image. The PNGs (`public/favicon-32.png`, `public/apple-touch-icon.png`, `public/og-image.png`) are generated from them with [resvg](https://github.com/yisibl/resvg-js):

```bash
npm run images
```

## Deployment

`npm run build` produces a fully static site in `dist/`. Netlify and Vercel config files are included, so neither needs extra settings.

### Netlify

1. Push this project to a GitHub, GitLab or Bitbucket repository.
2. In Netlify, choose **Add new site → Import an existing project** and pick the repository.
3. Netlify reads `netlify.toml` (build command `npm run build`, publish directory `dist`, Node 22). Click **Deploy**.
4. Set `SITE_URL` in `src/config.ts` to your Netlify URL or custom domain, then commit and push to redeploy.

You can also deploy without git: run `npm run build` and drag the `dist/` folder onto [app.netlify.com/drop](https://app.netlify.com/drop).

### Vercel

1. Push this project to a git repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Vercel detects Vite and reads `vercel.json` (build command `npm run build`, output directory `dist`). Click **Deploy**.
4. Set `SITE_URL` in `src/config.ts` to your Vercel URL or custom domain, then commit and push to redeploy.

You can also use the CLI: `npm i -g vercel`, then run `vercel` in the project folder (or `vercel --prod` for production).

## Project structure

```
src/
  components/   Header, TankForm, FilterForm, SpeciesSearch, StockList, SpeciesInfo,
                ResultsPanel, WarningList, Footer, plus small shared pieces
                (Tabs, SummaryStrip, NumberField, InfoTip, Meter, icons)
  hooks/        useTankSetup (tank state),
                useTheme (light/dark switch), useMediaQuery
  lib/          calculations, compatibility, units, constants,
                setup (defaults and stock updates), search
  data/         species/*.json batches, index.ts
  config.ts     app name, tagline, contact email, site URL
  types.ts      shared types and the species category list
```
