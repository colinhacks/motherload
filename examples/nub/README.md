# Motherload with Nub

A Nub script and test suite that import TOML, CSV, and Markdown files as typed modules. Motherload's preload is configured in `nub.jsonc`, so `nub main.ts` needs no extra flag ([Nub setup](https://motherload.dev/#setup-nub)).

## Run it

```sh
nub run typecheck   # tsc --noEmit --runExternalCode: no output, exit 0
nub run start       # nub main.ts: {"title":"Motherload example","port":8080,"users":["Ada Lovelace","Hopper, Grace"],"post":"Hello, Motherload"}
nub run test        # nub --test, Node's test runner under Nub: 1 test, 1 pass
```

## How Motherload is wired in

- **Dependencies (`package.json`):** The `motherload` package is a regular dependency because the preload compiles data files at runtime. TypeScript 7.1 and `@types/node` are dev dependencies.
- **Scripts (`package.json`):** The `start` script runs `nub main.ts` and `test` runs `nub --test` with no extra flags. The `typecheck` script runs `tsc --noEmit --runExternalCode` to invoke the content mapper.
- **Preload (`nub.jsonc`):** Sets `"preload": ["motherload/register"]`, which Nub loads automatically for both `nub main.ts` and `nub --test`.
- **TypeScript (`tsconfig.json`):** The `contentMappers` array lists `motherload` to claim all supported formats, and `allowImportingTsExtensions` lets `main.ts` import `./site.ts` directly.
- **App and tests:** The `site.ts` module imports `config.toml`, `users.csv`, and `post.md`. The entrypoint `main.ts` prints the values, and `site.test.ts` checks them (including a `@ts-expect-error` on a missing TOML key).
- **Editors:** The `.vscode/` and `.zed/` folders include the settings from [Editors](https://motherload.dev/#editors).

## In your own project

- Install from npm instead of using the `link:../..` dependency: `nub add motherload && nub add -D typescript @types/node`.
- Nothing else in this example is specific to this repository.

## Notes

- **Built-in TOML loader:** Nub's own `.toml` loader is overridden by Motherload's preload. With Motherload, integers above 2^53 become `bigint` and offset date-times become `Date` (Nub's built-in loader fails on large integers and returns plain objects for date-times).
- **Environment override (`NODE_COMPAT=1`):** Setting `NODE_COMPAT=1` makes Nub behave like plain Node and skip `nub.jsonc`, causing `ERR_UNKNOWN_FILE_EXTENSION` on `config.toml`. Unset it or set it to `0`.
- **Strict Node mode:** Running `nub --node main.ts` skips `nub.jsonc` the same way. Pass `--import motherload/register` explicitly when using `--node`.
