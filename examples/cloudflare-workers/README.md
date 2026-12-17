# Motherload with Cloudflare Workers

A Cloudflare Worker that responds with values imported from TOML, CSV, and Markdown files as typed modules. Vite builds and previews it inside `workerd` using `motherload/vite` alongside Cloudflare's Vite and Vitest plugins ([Cloudflare setup](https://motherload.dev/#setup-cloudflare-workers)). Everything runs locally with no Cloudflare account.

## Run it

```sh
nub run typecheck              # tsc --noEmit --runExternalCode: no output, exit 0
nub run test                   # vitest run, inside workerd: Tests 2 passed (2)
nub run dev                    # vite dev: the Worker on http://localhost:5173
nub run build                  # the type check, then vite build: dist/motherload_example/index.js (0.97 kB) and its wrangler.json
nub run preview                # vite preview: the built Worker on http://localhost:4173
nubx wrangler deploy --dry-run # after the build: "Total Upload: 0.95 KiB", then "--dry-run: exiting now."
```

With `dev` or `preview` running (`dev` shown):

```text
$ curl localhost:5173
{"title":"Motherload example","port":8080,"users":["Ada Lovelace","Hopper, Grace"],"post":"Hello, Motherload"}
```

The built `dist/motherload_example/index.js` embeds the three files as plain objects with no external imports.

## How Motherload is wired in

- **Dependencies (`package.json`):** The `motherload`, TypeScript 7.1, Vite, Cloudflare Vite and Vitest plugins, `@cloudflare/workers-types`, `@types/node`, and `wrangler` packages are all dev dependencies. Data files are compiled at build time.
- **Scripts (`package.json`):** The `typecheck` script runs `tsc --noEmit --runExternalCode`, and `build` runs it before `vite build` because Vite strips types without checking them.
- **Vite and Vitest (`vite.config.ts`, `vitest.config.ts`):** Registers `motherload()` beside `cloudflare()` in Vite and beside `cloudflareTest()` in Vitest so tests run inside `workerd` with `wrangler.jsonc`.
- **TypeScript (`tsconfig.json`):** Lists `motherload` in `contentMappers` and configures `types` for Workers (`@cloudflare/workers-types`), Vitest (`cloudflare:test`), and Node. The `allowImportingTsExtensions` option is only needed for this repository's local link (see below).
- **Wrangler (`wrangler.jsonc`):** Needs no `compatibility_flags` or `nodejs_compat`, because Motherload's compiled modules use no Node APIs.
- **Worker and tests:** The `site.ts` module imports `config.toml`, `users.csv`, and `post.md`. The handler in `src/worker.ts` returns the data as JSON, `test/site.test.ts` tests it directly and via `fetch` (with a `@ts-expect-error` on a missing TOML key), and `src/env.d.ts` types the Worker module for tests.
- **Editors:** The `.vscode/` and `.zed/` folders include the settings from [Editors](https://motherload.dev/#editors).

## In your own project

- Install from npm instead of using the `link:../..` dependency: `npm install -D motherload typescript vite @cloudflare/vite-plugin @cloudflare/vitest-plugin @cloudflare/workers-types @types/node vitest wrangler`.
- Remove `allowImportingTsExtensions` from `tsconfig.json`. It is only needed here because the local `link:` dependency points at Motherload's TypeScript source files rather than the compiled npm package.

## Notes

- **Wrangler's built-in bundler:** Run `wrangler deploy` after `vite build`, which writes `.wrangler/deploy/config.json` pointing Wrangler at the built Worker. Running `wrangler dev -c wrangler.jsonc` or `wrangler deploy -c wrangler.jsonc` directly bypasses Vite plugins and fails with `No loader is configured for ".toml" files`.
- **Without the plugin:** Running `vite build` fails with a parse error in `users.csv`, and Vitest fails with `ReferenceError: server is not defined` on `config.toml`.
