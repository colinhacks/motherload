<p align="center">
  <h1 align="center"><img src="https://raw.githubusercontent.com/colinhacks/motherload/main/site/public/motherload.svg" width="56" height="56" alt=""><br/>Motherload</h1>
  <p align="center">
    Import data files into TypeScript, fully typed
    <br/>
    by <a href="https://x.com/colinhacks">@colinhacks</a>
  </p>
</p>
<br/>

<p align="center">
<a href="https://github.com/colinhacks/motherload" rel="nofollow"><img src="https://img.shields.io/github/stars/colinhacks/motherload" alt="stars"></a>
</p>

<br/>

Motherload lets you import TOML, YAML, JSONC, JSON5, CSV, TSV, Markdown, text, and `.env` files into TypeScript as typed modules. Powered by TypeScript 7.1 [content mappers](https://github.com/microsoft/typescript-go/pull/4712), it gives you full static types natively in `tsc` and your editor:

```ts
import config from "./config.toml";   // { readonly name: "demo"; readonly port: 8080; ... }
import team from "./team.yaml";       // readonly [{ readonly name: "Ada"; readonly role: "admin" }, ...]
import users from "./users.csv";      // readonly { readonly name: string; readonly email: string }[]
import post from "./post.md";         // { readonly md: string; readonly frontmatter: { readonly title: "Hello"; ... } }
import "./.env";                      // types declared process.env keys as string
```

Full interactive docs live at **[motherload.dev](https://motherload.dev)**.

## Setup

Install Motherload, enable it in TypeScript, and wire it into your runtime or bundler.

### Install

Motherload requires **TypeScript 7.1+** and **Node 24+** (or Bun).

For bundled apps (Vite, Next.js, esbuild, webpack, Rspack, or Cloudflare Workers), install `motherload` as a dev dependency:

```sh
npm install -D motherload typescript
```

If your app loads data files at runtime with the preload (Node, Bun, or Nub), install `motherload` as a regular dependency:

```sh
npm install motherload
npm install -D typescript
```

### TypeScript

Add Motherload to `tsconfig.json`:

```jsonc
// tsconfig.json
{
  "compilerOptions": { /* ... */ },
  "contentMappers": [{ "package": "motherload" }]
}
```

Pass `--runExternalCode` to `tsc` so it runs content mappers:

```jsonc
// package.json
{
  "scripts": {
    "typecheck": "tsc --noEmit --runExternalCode"
  }
}
```

### Runtimes and bundlers

Register Motherload so data imports work at runtime. On Node, pass `--import`:

```sh
node --import motherload/register main.ts
```

For other runtimes, bundlers, and test runners, use the matching subpath export:

| Runtime or bundler | Setup |
| --- | --- |
| Bun | `preload = ["motherload/register"]` in `bunfig.toml` |
| Nub | `"preload": ["motherload/register"]` in `nub.jsonc` |
| Vite, Vitest, Rollup, Rolldown | `import motherload from "motherload/vite"`, then `motherload()` in `plugins` |
| esbuild, `Bun.build` | `import motherload from "motherload/esbuild"`, then `motherload()` in `plugins` |
| webpack, Rspack | `use: "motherload/webpack"` in a rule for the data files in `module.rules` |
| Next.js | `import { withMotherload } from "motherload/next"`, then `export default withMotherload(nextConfig)` ([setup](https://motherload.dev/#setup-nextjs)) |
| Jest | `"motherload/jest"` in `transform` for the data files ([setup](https://motherload.dev/#setup-jest)) |

Each setup has a complete working project in [examples](https://github.com/colinhacks/motherload/tree/main/examples). You can also install individual format packages [à la carte](https://motherload.dev/#loaders-a-la-carte).

### Editors

In VS Code or Cursor, install the **TypeScript 7** extension (`TypeScriptTeam.native-preview`) and point it at your workspace's TypeScript (the extension bundles TypeScript 7.0, which does not support content mappers):

```jsonc
// .vscode/settings.json
{
  "js/ts.experimental.useTsgo": true,
  "js/ts.tsdk.path": "./node_modules/typescript"
}
```

Trust the workspace and click **Allow** when prompted to use the workspace TypeScript version. For Zed, see [Editors](https://motherload.dev/#editors).

## Loaders

Motherload parses each data file into a plain JavaScript module, so bundles ship data literals with no parser runtime. Every loader's default export is typed as if written `as const`.

### `.toml`

Motherload parses TOML 1.1 with [smol-toml](https://github.com/squirrelchat/smol-toml). Given `config.toml`:

```toml
name = "demo"
port = 8080

[server]
host = "localhost"
```

Import it directly in TypeScript:

```ts
import config from "./config.toml";
// config: {
//   readonly name: "demo";
//   readonly port: 8080;
//   readonly server: { readonly host: "localhost" };
// }
```

### `.yaml`

Motherload parses `.yaml` and `.yml` files as YAML 1.2 with [yaml](https://eemeli.org/yaml/). Given `team.yaml`:

```yaml
- name: Ada
  role: admin
- name: Grace
  role: member
```

Import it in TypeScript:

```ts
import team from "./team.yaml";
// team: readonly [
//   { readonly name: "Ada"; readonly role: "admin" },
//   { readonly name: "Grace"; readonly role: "member" },
// ]
```

Multi-document files separated by `---` export a tuple of each document. Given `deploy.yaml`:

```yaml
kind: Service
---
kind: Deployment
replicas: 2
```

Import both documents as a tuple:

```ts
import deploy from "./deploy.yaml";
// deploy: readonly [
//   { readonly kind: "Service" },
//   { readonly kind: "Deployment"; readonly replicas: 2 },
// ]
```

### `.jsonc`

Motherload parses JSON with comments and trailing commas using [jsonc-parser](https://github.com/microsoft/node-jsonc-parser). Given `settings.jsonc`:

```jsonc
{
  // the editor's font size
  "fontSize": 14,
  "exclude": ["dist",],
}
```

Import it in TypeScript:

```ts
import settings from "./settings.jsonc";
// settings: {
//   readonly fontSize: 14;
//   readonly exclude: readonly ["dist"];
// }
```

### `.json5`

Motherload parses JSON5 with [json5](https://json5.org). Given `strings.json5`:

```json5
{
  // shown on the sign-in page
  welcome: 'Welcome back',
  retries: 3,
}
```

Import it in TypeScript:

```ts
import strings from "./strings.json5";
// strings: { readonly welcome: "Welcome back"; readonly retries: 3 }
```

> [!NOTE]
> To import JSON Schema files (`.schema.jsonc` or `.schema.json5`) with inferred types and runtime validators, use [dotschema](https://www.npmjs.com/package/dotschema).

### `.csv`

Motherload parses CSV with [csv-parse](https://csv.js.org/parse/). The header row defines the property names, and every cell stays a `string`. Given `users.csv`:

```csv
name,email
Ada,ada@example.com
Grace,grace@example.com
```

Import it in TypeScript:

```ts
import users from "./users.csv";
// users: readonly {
//   readonly name: string;
//   readonly email: string;
// }[]
```

### `.tsv`

Motherload parses `.tsv` files the same way, using tabs as delimiters. Given `scores.tsv`:

```tsv
player	score
Ada	42
Grace	37
```

Import it in TypeScript:

```ts
import scores from "./scores.tsv";
// scores: readonly {
//   readonly player: string;
//   readonly score: string;
// }[]
```

### `.txt`

A `.txt` import returns the raw file contents as a `string`. Given `notes.txt`:

```txt
Notes from the lab.
```

Import it in TypeScript:

```ts
import notes from "./notes.txt";
// notes: string
```

### `.md`

A `.md` import returns its YAML frontmatter (typed like `.yaml`) and its Markdown body. Given `post.md`:

```md
---
title: Hello
draft: false
---
# Hello

The body of the post.
```

Import it in TypeScript:

```ts
import post from "./post.md";
// post: {
//   readonly md: string;
//   readonly frontmatter: {
//     readonly title: "Hello";
//     readonly draft: false;
//   };
// }
```

Both `frontmatter` and `md` are also named exports. Importing only `frontmatter` lets bundlers tree-shake the Markdown body:

```ts
import { frontmatter } from "./post.md";
```

### `.env`

A side-effect import of a `.env` file loads its variables into `process.env` at runtime and types each key as `string`. Given `.env`:

```sh
DATABASE_URL=postgres://localhost/app
PORT=3000
```

Import it for its side effect:

```ts
import "./.env";

process.env.DATABASE_URL; // string
process.env.PORT;         // string
```

> [!NOTE]
> Side-effect `.env` imports work best for local scripts like seeds or migrations, where the file exists on disk. Deployed apps are usually built in CI without local `.env` files, and a missing file fails the build.

Variables already set in the environment are never overwritten. Any filename ending in `.env` (such as `local.env`) works with no extra config, and earlier imports take precedence over later ones:

```ts
import "./local.env";
import "./.env";
```

To import names that don't end in `.env` (like `.env.local`), add them to `extensions` alongside the other formats you use:

```jsonc
{ "package": "motherload", "extensions": [".env", ".env.local" /* ... */] }
```

Bundles never inline `.env` values or read `.env` files from disk. Instead, they read from the host environment and throw on startup if any declared variable is missing, so run a bundle locally with Node's `--env-file` flag:

```sh
node --env-file=.env dist/main.mjs
```

> [!NOTE]
> To import type-safe `.sql` files, use Motherload's sister project, [Reylo](https://reylo.dev).

## Errors

Invalid syntax or malformed data produces a TypeScript error at the exact line and column:

```
$ tsc --noEmit --runExternalCode
users.csv:3:1 - error motherload1: This row has 3 fields; the header has 2.

3 Grace,grace@example.com,extra
  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
```
