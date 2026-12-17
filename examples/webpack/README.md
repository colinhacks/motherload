# Motherload with webpack

A script that imports TOML, CSV, and Markdown files as typed modules and bundles them with webpack 5 using `motherload/webpack`. The output `dist/main.mjs` runs in plain Node with no Motherload installed ([webpack setup](https://motherload.dev/#setup-webpack)).

## Run it

```sh
nub run typecheck   # tsc --noEmit --runExternalCode: no output, exit 0
nub run build       # webpack: "webpack 5.112.0 compiled successfully", writes dist/main.mjs
nub run start       # node dist/main.mjs: {"title":"Motherload example","port":8080,"users":["Ada Lovelace","Hopper, Grace"],"post":"Hello, Motherload"}
nub run dev         # the sources under the preload, run again on every change to a .ts or data file
```

The bundle embeds the parsed values and imports nothing, so `dist/main.mjs` prints the same output when copied into an empty directory and run with `node`.

## How Motherload is wired in

- **Dependencies (`package.json`):** The `motherload`, TypeScript 7.1, `webpack`, `webpack-cli`, `swc-loader`, `@swc/core`, and `@types/node` packages are all dev dependencies. Data files are compiled at build time.
- **Scripts (`package.json`):** The `build` script runs `webpack`, and `start` runs the bundle with plain `node`. The `dev` script uses `node --watch --import motherload/register main.ts` to run source files directly, and `typecheck` runs `tsc --noEmit --runExternalCode`.
- **Loader config (`webpack.config.mjs`):** Adds `{ test: /\.(toml|csv|md)$/, use: "motherload/webpack" }` to compile data files. The remaining options configure webpack for Node ESM (`target: "node24"`, `output.module`, and `swc-loader` for TypeScript).
- **TypeScript (`tsconfig.json`):** Adds `motherload` to `contentMappers` and enables `allowImportingTsExtensions` for `./site.ts` during `dev`.
- **App:** The `site.ts` module imports `config.toml`, `users.csv`, and `post.md`. The entrypoint `main.ts` prints the parsed values and includes a `@ts-expect-error` on a missing TOML key.
- **Editors:** The `.vscode/` and `.zed/` folders include the settings from [Editors](https://motherload.dev/#editors).

## In your own project

- Install from npm instead of using the `link:../..` dependency: `npm install -D motherload typescript webpack webpack-cli swc-loader @swc/core @types/node`.
- Nothing else in this example is specific to this repository.

## Notes

- **Why `swc-loader` instead of `ts-loader`:** TypeScript 7 has no JavaScript API, so `ts-loader` 9.5.4 fails with `TypeError: Cannot read properties of undefined (reading 'fileExists')`. Here `swc-loader` strips types and `tsc` checks them.
- **SWC build script warning:** Running `nub install` warns that it ignored `@swc/core`'s build script; `swc-loader` works without it.
