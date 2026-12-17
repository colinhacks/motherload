# Motherload examples

Complete working projects for every setup in the [docs](https://motherload.dev/#setup). Each example imports the same three data files (`config.toml`, `users.csv`, and `post.md`), type-checks them through the content mapper, and exercises every runtime mode for its tool:

| Example | Setup | What runs |
| --- | --- | --- |
| [node](./node) | `node --import motherload/register` ([Node](https://motherload.dev/#setup-node)) | Script and Node's test runner |
| [nub](./nub) | Preload in `nub.jsonc` ([Nub](https://motherload.dev/#setup-nub)) | Script and `nub --test` |
| [bun](./bun) | Preload in `bunfig.toml` and `motherload/esbuild` ([Bun](https://motherload.dev/#setup-bun)) | Script, `bun test`, and a `Bun.build` bundle |
| [vite](./vite) | `motherload/vite` ([Vite](https://motherload.dev/#setup-vite)) | Dev server, production build, `vite preview`, and Vitest |
| [nextjs](./nextjs) | `withMotherload()` from `motherload/next` ([Next.js](https://motherload.dev/#setup-nextjs)) | App Router app (`next dev`, `next build`, and `next start`) on Turbopack and webpack |
| [esbuild](./esbuild) | `motherload/esbuild` ([esbuild](https://motherload.dev/#setup-esbuild)) | Script bundled into one standalone ES module for Node |
| [webpack](./webpack) | `motherload/webpack` ([webpack](https://motherload.dev/#setup-webpack)) | Script bundled into one standalone ES module for Node |
| [rspack](./rspack) | `motherload/webpack` ([Rspack](https://motherload.dev/#setup-rspack)) | Script bundled into one standalone ES module for Node |
| [jest](./jest) | `motherload/jest` ([Jest](https://motherload.dev/#setup-jest)) | Jest in both ES module and CommonJS modes |
| [cloudflare-workers](./cloudflare-workers) | `motherload/vite` with Cloudflare's Vite plugin ([Cloudflare](https://motherload.dev/#setup-cloudflare-workers)) | Worker in `workerd`: dev, build, preview, Vitest, and `wrangler deploy --dry-run` |

Every example also includes the [editor settings](https://motherload.dev/#editors) for VS Code, Cursor, and Zed.

## Using one in your own project

Open the matching example and check its **How Motherload is wired in** checklist. Copy the configuration, then install packages from npm instead of copying the repository's `link:` dependency:

```sh
# omit -D if your app loads data files at runtime with the preload
npm install -D motherload typescript
```

Each README's **In your own project** section calls out anything specific to this monorepo (such as Next.js's `turbopack.root`). All examples pin TypeScript to `7.1.2`, the version they are tested against.

## Running one here

Each example links this repository's `motherload` via `link:../..`, so install dependencies at the root first:

```sh
nub install              # at the repository root
cd examples/<name>
nub install              # or pnpm install (npm does not support link: dependencies)
```

Follow the example's README for its scripts and expected output. The test suite in `tests/examples.test.ts` runs every installed example automatically.
