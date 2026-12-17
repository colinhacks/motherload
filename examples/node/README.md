# Motherload with Node

A Node script and test suite that import TOML, CSV, and Markdown files as typed modules using Motherload's preload under `node --import` ([Node setup](https://motherload.dev/#setup-node)).

## Run it

```sh
nub run typecheck   # tsc --noEmit --runExternalCode: no output, exit 0
nub run start       # {"title":"Motherload example","port":8080,"users":["Ada Lovelace","Hopper, Grace"],"post":"Hello, Motherload"}
nub run test        # Node's test runner: 1 test, 1 pass
```

## How Motherload is wired in

- **Dependencies (`package.json`):** The `motherload` package is a regular dependency because the preload compiles data files at runtime. TypeScript 7.1 and `@types/node` are dev dependencies.
- **Scripts (`package.json`):** The `start` and `test` scripts pass `--import motherload/register` to `node`. The `typecheck` script runs `tsc --noEmit --runExternalCode` to invoke the content mapper.
- **TypeScript (`tsconfig.json`):** The `contentMappers` array lists `motherload` to claim all supported formats, and `allowImportingTsExtensions` lets `main.ts` import `./site.ts` directly as Node runs it.
- **App and tests:** The `site.ts` module imports `config.toml`, `users.csv`, and `post.md`. The entrypoint `main.ts` prints the parsed values, and `site.test.ts` checks them (including a `@ts-expect-error` on a missing TOML key).
- **Editors:** The `.vscode/` and `.zed/` folders include the settings from [Editors](https://motherload.dev/#editors).

## In your own project

- Install from npm instead of using the `link:../..` dependency: `npm install motherload && npm install -D typescript @types/node`.
- Nothing else in this example is specific to this repository.
