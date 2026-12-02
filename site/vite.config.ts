import { docsRoutes, route } from 'darjeeling/routes';
import { darjeeling } from 'darjeeling/vite';
import { defineConfig } from 'vite';

// The page is content/docs/index.mdx, the opening and the hero, and one file per h2 section in
// content/sections/ (lib/page-files.ts), so that an edit compiles one section. The showcase
// (app/routes/showcase.tsx) and Every format (app/routes/formats.tsx) are collections of their own,
// so the docs' page tree never lists them. Exported, so that `collections/server` and
// `collections/browser` are typed from it.
export const collections = { sections: 'content/sections', showcase: 'content/showcase', formats: 'content/formats' };

// darjeeling's plugins (`darjeeling/vite`): the collections, Tailwind 4, the routes, and what
// keeps `vite dev` cheap on a large page (one compile per edit, a small module, a section
// re-rendered alone). Every collection takes lib/mdx-options.ts, imported inside the options so that
// only the build loads it (and TypeScript with it). `@/` is the site's root.
//
// The routes: darjeeling's (the page at /, the page a missing address gets, /llms.txt, robots.txt, the
// sitemap and the manifest), the showcase and Every format (two unlisted pages for screenshots), and
// the link preview, each written to a file in build/client at build time, and the page for a
// missing address to 404.html, which Vercel serves.
export default defineConfig({
  plugins: darjeeling({
    mdx: async (environment) => (await import('./lib/mdx-options.ts')).mdxOptions(environment),
    collections,
    root: 'app/root.tsx',
    routes: [
      ...docsRoutes({ page: 'routes/page.tsx' }),
      route('showcase', 'routes/showcase.tsx'),
      route('formats', 'routes/formats.tsx'),
      route('opengraph-image.png', 'routes/opengraph-image.tsx'),
    ],
  }),
  resolve: {
    alias: {
      '@': import.meta.dirname,
    },
  },
  server: { port: 3312 },
  // @vercel/og (the link preview, app/routes/opengraph-image.tsx) loads its WebAssembly with a
  // `require` Vite's module runner cannot run, so Node loads it.
  ssr: { external: ['@vercel/og'] },
});
