# Motherload with Bun

A Bun script, test suite, and standalone bundle that import TOML, CSV, and Markdown files as typed modules. Runtime execution uses Motherload's preload in `bunfig.toml`, and `Bun.build` uses `motherload/esbuild` ([Bun setup](https://motherload.dev/#setup-bun)).

## Run it

```sh
nub run typecheck   # tsc --noEmit --runExternalCode: no output, exit 0
nub run start       # bun main.ts: {"title":"Motherload example","port":8080,"users":["Ada Lovelace","Hopper, Grace"],"post":"Hello, Motherload"}
nub run test        # bun test: 1 pass, 0 fail
nub run build       # bun build.ts: "built …/dist/main.js"
nub run start:dist  # bun dist/main.js: the bundle, the same line as start
```

The same scripts also run with `bun run <script>`.

## How Motherload is wired in

- **Dependencies (`package.json`):** The `motherload` package is a regular dependency because the preload compiles data files at runtime. TypeScript 7.1 and `@types/bun` are dev dependencies.
- **Scripts (`package.json`):** The `start`, `test`, `build`, and `start:dist` scripts call `bun` directly, while `typecheck` runs `tsc --noEmit --runExternalCode`.
- **Preload (`bunfig.toml`):** Sets `preload = ["motherload/register"]` at the top level for `bun main.ts` and again under `[test]` because `bun test` does not inherit top-level preloads.
- **Bundler (`build.ts`):** Passes `motherload()` from `motherload/esbuild` to `Bun.build`. The resulting `dist/main.js` embeds the parsed values and runs without the preload.
- **TypeScript (`tsconfig.json`):** Lists `motherload` in `contentMappers`, adds `"bun"` to `types` (required in TypeScript 7), and enables `allowImportingTsExtensions` for `./site.ts`.
- **App and tests:** The `site.ts` module imports `config.toml`, `users.csv`, and `post.md`. The entrypoint `main.ts` prints them, and `site.test.ts` checks them (including a `@ts-expect-error` on a missing TOML key).
- **Editors:** The `.vscode/` and `.zed/` folders include the settings from [Editors](https://motherload.dev/#editors).

## In your own project

- Install from npm instead of using the `link:../..` dependency: `bun add motherload && bun add -d typescript @types/bun`.
- Nothing else in this example is specific to this repository.

## Notes

- **Built-in TOML loader:** Motherload overrides Bun's built-in `.toml` loader. Integers above 2^53 become `bigint` and offset date-times become `Date` (Bun's built-in loader fails on large integers and returns `Temporal.Instant` for date-times).
- **Without the preload:** Bun treats `users.csv` as an asset path string and `post.md` as HTML, so `site.ts` fails with `users.map is not a function`. The same error occurs in `bun test` if `[test]` omits the preload.
- **Standalone bundle:** Running `bun dist/main.js` inside this folder still loads `bunfig.toml`, though the bundle does not need it. Copied alone into an empty directory, `bun main.js` prints the exact same output.
