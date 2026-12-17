# Motherload with Next.js

A Next.js 16.4 App Router app whose server and client components import TOML, CSV, and Markdown files as typed modules under both Turbopack and webpack ([Next.js setup](https://motherload.dev/#setup-nextjs)).

## Run it

```sh
nub run typecheck       # next typegen, then tsc --noEmit --runExternalCode: "✓ Types generated successfully", exit 0
nub run dev             # next dev (Turbopack) on http://localhost:3000; nub run dev:webpack for webpack
nub run build           # next build (Turbopack), whose type check runs Motherload's: "○ /", prerendered as static content
nub run start           # next start on http://localhost:3000
nub run build:webpack   # the same build with webpack; then nub run start
```

With `dev` or `start` running, the page renders the parsed values from both the server component and the client component:

```text
$ curl -s localhost:3000 | grep -o '<pre id="[a-z]*">[^<]*</pre>'
<pre id="server">{&quot;title&quot;:&quot;Motherload example&quot;,&quot;port&quot;:8080,&quot;users&quot;:[&quot;Ada Lovelace&quot;,&quot;Hopper, Grace&quot;],&quot;post&quot;:&quot;Hello, Motherload&quot;}</pre>
<pre id="client">{&quot;title&quot;:&quot;Motherload example&quot;,&quot;port&quot;:8080,&quot;users&quot;:[&quot;Ada Lovelace&quot;,&quot;Hopper, Grace&quot;],&quot;post&quot;:&quot;Hello, Motherload&quot;}</pre>
```

After either build, both elements appear in `.next/server/app/index.html`, and the client bundle under `.next/static/chunks/` embeds plain objects with no parser.

## How Motherload is wired in

- **Dependencies (`package.json`):** The `motherload`, TypeScript 7.1, and `@types/node` (for `next.config.ts`) packages are dev dependencies. Data files are compiled at build time, so nothing from Motherload runs in production.
- **Scripts (`package.json`):** The `typecheck` script runs `next typegen && tsc --noEmit --runExternalCode` to generate Next.js route types before invoking the content mapper. The other scripts are standard Next.js commands.
- **Loader config (`next.config.ts`):** Wrapping the config with `withMotherload()` from `motherload/next` wires every format except `.env` into `turbopack.rules` (using `motherload/turbopack` with `as: "*.js"`) and adds `motherload/webpack` for `--webpack` builds.
- **Build-time type-checking (`next.config.ts`):** Because `next build` invokes `tsc` without `--runExternalCode`, it would fail on its own with `TS18068` on `tsconfig.json`. The `withMotherload()` wrapper sets `typescript.ignoreBuildErrors` and runs `tsc --noEmit --runExternalCode` in `compiler.runAfterProductionCompile`, so `next build` still logs "Skipping validation of types" for its own check.
- **TypeScript (`tsconfig.json`):** Adds `motherload` to `contentMappers`; the rest is standard `create-next-app` config.
- **App components:** The `site.ts` module imports `config.toml`, `users.csv`, and `post.md`. Both the server component (`app/page.tsx`, which also includes a `@ts-expect-error` check) and the client component (`app/client-site.tsx`) render the parsed data.
- **Editors:** The `.vscode/` and `.zed/` folders include the settings from [Editors](https://motherload.dev/#editors).

## In your own project

- Install from npm instead of using the `link:../..` dependency: `npm install -D motherload typescript @types/node`.
- Remove `turbopack.root` from `next.config.ts`. It only exists so Turbopack does not treat this monorepo's top-level `pnpm-lock.yaml` as the workspace root.
- Do not import `.env` files with Motherload. Next.js loads `.env` files itself, and `withMotherload()` leaves them alone.

## Notes

- **Without the loader:** Running `next build` stops at the first data file: Turbopack reports `./config.toml` as an "Unknown module type" and webpack asks for "an appropriate loader" on `./post.md`.
- **Generated `AGENTS.md`:** Kept committed because `next dev` writes it automatically unless `agentRules: false` is set.
