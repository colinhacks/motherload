# Motherload with esbuild

A script that imports TOML, CSV, and Markdown files as typed modules and bundles them with `motherload/esbuild`. The resulting `dist/main.mjs` runs in plain Node with no `node_modules` ([esbuild setup](https://motherload.dev/#setup-esbuild)).

## Run it

```sh
nub run typecheck   # tsc --noEmit --runExternalCode: no output, exit 0
nub run dev         # the source under the preload, no build: {"title":"Motherload example","port":8080,"users":["Ada Lovelace","Hopper, Grace"],"post":"Hello, Motherload"}
nub run test        # Node's test runner under the preload: 1 test, 1 pass
nub run build       # the type check, then esbuild: "built dist/main.mjs"
nub run start       # node dist/main.mjs: the same line as dev
```

The bundle is completely self-contained. Copy it anywhere and run it with Node:

```sh
mkdir /tmp/app && cp dist/main.mjs /tmp/app/ && cd /tmp/app
node main.mjs       # the same line
```

## How Motherload is wired in

- **Dependencies (`package.json`):** The `motherload`, `esbuild`, TypeScript 7.1, and `@types/node` packages are all dev dependencies. Data files are embedded as values during bundling, so Motherload is not needed at runtime.
- **Bundler (`build.mjs`):** Passes `motherload()` from `motherload/esbuild` to `esbuild.build()` with `platform: "node"` and `format: "esm"`. Use `.build()` rather than `.buildSync()`, which does not support plugins.
- **Scripts (`package.json`):** The `typecheck` script runs `tsc --noEmit --runExternalCode`, and `build` runs it before `node build.mjs` because esbuild strips types without checking them. Both `dev` and `test` use `--import motherload/register` so you can run source files without building, while `start` runs the standalone bundle.
- **TypeScript (`tsconfig.json`):** Adds `motherload` to `contentMappers` and enables `allowImportingTsExtensions` for `./site.ts` during `dev`.
- **App and tests:** The `site.ts` module imports `config.toml`, `users.csv`, and `post.md`. The entrypoint `main.ts` prints the parsed values, and `site.test.ts` checks them (including a `@ts-expect-error` on a missing TOML key).
- **Editors:** The `.vscode/` and `.zed/` folders include the settings from [Editors](https://motherload.dev/#editors).

## In your own project

- Install from npm instead of using the `link:../..` dependency: `npm install -D motherload esbuild typescript @types/node`.
- Nothing else in this example is specific to this repository.

## Notes

- **Without the plugin:** esbuild fails on each data file with `No loader is configured for ".toml" files: config.toml` (and the same for `.csv` and `.md`).
- **Synchronous builds:** Calling `esbuild.buildSync()` with `motherload()` throws `Cannot use plugins in synchronous API calls`.
