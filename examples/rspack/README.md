# Motherload with Rspack

A script that imports TOML, CSV, and Markdown files as typed modules and bundles them with Rspack 2 using `motherload/webpack`. The output `dist/main.mjs` runs in plain Node with no Motherload installed ([Rspack setup](https://motherload.dev/#setup-rspack)).

## Run it

```sh
nub run typecheck   # tsc --noEmit --runExternalCode: no output, exit 0
nub run build       # rspack build: "Rspack compiled successfully", writes dist/main.mjs
nub run start       # node dist/main.mjs: {"title":"Motherload example","port":8080,"users":["Ada Lovelace","Hopper, Grace"],"post":"Hello, Motherload"}
nub run dev         # the sources under the preload, run again on every change to a .ts or data file
```

The bundle embeds the parsed values and imports nothing, so `dist/main.mjs` prints the same output when copied into an empty directory and run with `node`.

## How Motherload is wired in

- **Dependencies (`package.json`):** The `motherload`, TypeScript 7.1, `@rspack/core`, `@rspack/cli`, and `@types/node` packages are all dev dependencies. Data files are compiled at build time.
- **Scripts (`package.json`):** The `build` script runs `rspack build`, and `start` runs the bundle with plain `node`. The `dev` script uses `node --watch --import motherload/register main.ts` to run source files directly, and `typecheck` runs `tsc --noEmit --runExternalCode`.
- **Loader config (`rspack.config.mjs`):** Uses `{ test: /\.(toml|csv|md)$/, use: "motherload/webpack" }`, since Rspack supports webpack loaders directly. The remaining options configure Rspack for Node ESM (`target: "node24"`, `output.module`, and `builtin:swc-loader` for TypeScript).
- **TypeScript (`tsconfig.json`):** Adds `motherload` to `contentMappers` and enables `allowImportingTsExtensions` for `./site.ts` during `dev`.
- **App:** The `site.ts` module imports `config.toml`, `users.csv`, and `post.md`. The entrypoint `main.ts` prints the parsed values and includes a `@ts-expect-error` on a missing TOML key.
- **Editors:** The `.vscode/` and `.zed/` folders include the settings from [Editors](https://motherload.dev/#editors).

## In your own project

- Install from npm instead of using the `link:../..` dependency: `npm install -D motherload typescript @rspack/core @rspack/cli @types/node`.
- Nothing else in this example is specific to this repository.
