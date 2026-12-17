# Motherload with Jest

A TypeScript Jest test suite that imports TOML, CSV, and Markdown files as typed modules using `motherload/jest`, demonstrating both ES module and CommonJS modes ([Jest setup](https://motherload.dev/#setup-jest)).

## Run it

```sh
nub run typecheck   # tsc --noEmit --runExternalCode: no output, exit 0
nub run test        # Jest with ES modules: "Tests: 1 passed, 1 total"
nub run test:cjs    # Jest with CommonJS: "Tests: 1 passed, 1 total"
```

The ES module run also prints Node's `ExperimentalWarning: VM Modules is an experimental feature`.

## How Motherload is wired in

- **Dependencies (`package.json`):** The `motherload`, TypeScript 7.1, `jest`, `@jest/globals`, and `@types/node` packages are dev dependencies. The CommonJS run also installs `babel-jest`, `@babel/core`, `@babel/preset-env`, and `@babel/preset-typescript`.
- **Scripts (`package.json`):** The `test` script runs Jest with `NODE_OPTIONS=--experimental-vm-modules` for ES modules, `test:cjs` runs with `jest.cjs.config.js` and no Node flag, and `typecheck` runs `tsc --noEmit --runExternalCode`.
- **ESM config (`jest.config.js`):** Routes `.toml`, `.csv`, and `.md` files to `motherload/jest` (Jest uses its own module runtime, which Node preloads cannot reach). Listing those extensions in `extensionsToTreatAsEsm` keeps them as ES modules while Jest strips `.ts` types natively.
- **CommonJS config (`jest.cjs.config.js`):** Uses `motherload/jest` (which emits CommonJS when Jest requests it) alongside `babel-jest` with `preset-env` and `preset-typescript` for `.ts` files.
- **TypeScript (`tsconfig.json`):** Lists `motherload` in `contentMappers`, enables `allowImportingTsExtensions` for `./site.ts`, and turns on `erasableSyntaxOnly` and `verbatimModuleSyntax` for type-stripping compatibility.
- **App and tests:** The `site.ts` module imports `config.toml`, `users.csv`, and `post.md`. The test file `site.test.ts` checks the parsed values and includes a `@ts-expect-error` on a missing TOML key.
- **Editors:** The `.vscode/` and `.zed/` folders include the settings from [Editors](https://motherload.dev/#editors).

## In your own project

- Install from npm instead of using the `link:../..` dependency: `npm install -D motherload typescript jest @jest/globals @types/node`. For CommonJS mode, also add `babel-jest @babel/core @babel/preset-env @babel/preset-typescript`.
- Keep only the config for the module mode you use as `jest.config.js`; ES module mode needs no Babel.
- Nothing else in this example is specific to this repository.

## Notes

- **Missing `extensionsToTreatAsEsm`:** Without listing the data extensions in ESM mode, Jest loads them as CommonJS and default imports read the `exports` object, failing with `TypeError: Cannot read properties of undefined (reading 'port')`.
- **Unconfigured `babel-jest`:** Mapping `"\\.[jt]sx?$": "babel-jest"` without a Babel config fails on `.ts` type annotations (`Jest encountered an unexpected token`). Leave `.ts` untransformed in ESM mode.
- **Compact agent output:** Jest 30.5 prints only summary lines when `AI_AGENT` or `CLAUDECODE` is set in the environment.
