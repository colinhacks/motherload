import type { DocsTwoslashOptions } from 'darjeeling/mdx';

// Twoslash runs TypeScript's JavaScript API (6.0, from darjeeling), which cannot run a
// content mapper. lib/remark-mapper.ts puts the modules Motherload's mapper returns into each
// block as hidden files, so the hovers show the real type. A data file's module imports nothing,
// so no package is mounted.
// darjeeling's Twoslash (`darjeeling/mdx`) adds the cache on disk, the `// @hover:` directive and
// the trimmed documentation.

export function motherloadTwoslash(): DocsTwoslashOptions {
  return {
    compilerOptions: {
      // `./config.toml` resolves to the hidden `config.d.toml.ts`.
      allowArbitraryExtensions: true,
      // `process.env` in the .env example.
      types: ['node'],
      strict: true,
    },
  };
}
