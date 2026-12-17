# Motherload with Vite

A plain TypeScript Vite app and Vitest suite that import TOML, CSV, and Markdown files as typed modules using `motherload/vite` ([Vite setup](https://motherload.dev/#setup-vite)).

## Run it

```sh
nub run typecheck   # tsc --noEmit --runExternalCode: no output, exit 0
nub run test        # vitest run: "Tests  1 passed (1)"
nub run dev         # http://localhost:5173: the page shows {"title":"Motherload example","port":8080,"users":["Ada Lovelace","Hopper, Grace"],"post":"Hello, Motherload"}
nub run build       # vite build: dist/index.html and dist/assets/index-*.js, which holds the values
nub run preview     # dist/ on http://localhost:4173, the same page
```

While `nub run dev` is running, editing `config.toml` reloads the page with the updated value (`[vite] (client) page reload config.toml`).

## How Motherload is wired in

- **Dependencies (`package.json`):** The `motherload`, TypeScript 7.1, `vite`, and `vitest` packages are all dev dependencies. The plugin compiles data files at build time, so the output bundle ships plain values with no parser.
- **Scripts (`package.json`):** The `typecheck` script runs `tsc --noEmit --runExternalCode` because `vite build` strips types without type-checking.
- **Vite and Vitest (`vite.config.ts`):** Registers `motherload()` in `plugins`. Vitest reads `vite.config.ts` automatically and needs no extra config.
- **TypeScript (`tsconfig.json`):** Lists `motherload` in `contentMappers`, enables `allowImportingTsExtensions` for `./site.ts`, and includes `"dom"` in `lib`.
- **App and tests:** The `site.ts` module imports `config.toml`, `users.csv`, and `post.md`. The entrypoint `main.ts` renders them into `index.html`, and `site.test.ts` checks them (including a `@ts-expect-error` on a missing TOML key).
- **Editors:** The `.vscode/` and `.zed/` folders include the settings from [Editors](https://motherload.dev/#editors).

## In your own project

- Install from npm instead of using the `link:../..` dependency: `npm install -D motherload typescript vite vitest`.
- Nothing else in this example is specific to this repository.

## Notes

- **Dev server requests:** In `vite dev`, the app imports `/config.toml?import` (served as a compiled JS module by Motherload). Opening `/config.toml` directly in a browser or with `curl` returns the raw file as a static asset.
