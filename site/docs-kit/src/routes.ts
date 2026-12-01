// A docs site's routes, for its `app/routes.ts`, and the paths to render at build time, for its
// `react-router.config.ts` (README, "The routes"). Docs Kit's own route modules are `./routes/`, given to
// React Router by absolute path; the page route is the site's file, and a site replaces any of the
// others with its own file, or leaves one out with `false`:
//
//   export default [
//     ...docsRoutes({ llms: 'routes/llms.ts' }),
//     route('opengraph-image.png', 'routes/opengraph-image.tsx'),
//   ] satisfies RouteConfig;
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { route, type RouteConfigEntry } from '@react-router/dev/routes';
import { ogSlugs, pageSlugs } from './mdx/page-files.ts';

/** One of Docs Kit's route modules, by absolute path. */
const own = (file: string) => here + file;
const here = fileURLToPath(new URL('./routes/', import.meta.url));

/**
 * The id of one of Docs Kit's routes, in place of the one React Router makes from its file: every page
 * of the build and each `.data` file names its routes by id, and a file outside `app/` has its absolute
 * path for one, the build machine's directory, on the public site.
 */
const idOf = (file: string | undefined, name: string) => (file?.startsWith(here) ? { id: `docs-kit/${name}` } : {});

/** A route of Docs Kit's that a site replaces with its own file (a path in `app/`, as `route` takes) or leaves out. */
type Own = string | false;

export type DocsRoutesOptions = {
  /**
   * The page route, the site's own: `routes/page.tsx`, at `/` and `/:slug`. A site whose pages have
   * addresses of their own (Reylo's intro at `/docs`) leaves it out with `false` and routes its pages
   * itself.
   */
  page?: string | false;
  llms?: Own;
  markdown?: Own;
  robots?: Own;
  sitemap?: Own;
  manifest?: Own;
  notFound?: Own;
  /** Each page's link preview (`ogRoutes`). */
  og?: Own;
};

/**
 * The routes every docs site has: its pages, `/404`, `/llms.txt`, `/robots.txt`, `/sitemap.xml`,
 * `/manifest.webmanifest`, each page's link preview, and on a site of several pages each page's `.md`.
 */
export function docsRoutes({ page = 'routes/page.tsx', ...options }: DocsRoutesOptions = {}): RouteConfigEntry[] {
  const pick = (name: keyof Omit<DocsRoutesOptions, 'page'>, file: string) => (options[name] === false ? undefined : options[name] ?? own(file));
  const pages = pageSlugs();
  const markdown = pages.length > 1 ? pick('markdown', 'markdown.ts') : undefined;
  return [
    ...(page ? [route(':slug?', page)] : []),
    ...(markdown ? pages.map((slug) => `${slug || 'index'}.md`).map((file) => route(file, markdown, { id: `docs-kit/markdown/${file}` })) : []),
    ...(
      [
        ['404', pick('notFound', 'not-found.tsx')],
        ['llms.txt', pick('llms', 'llms.ts')],
        ['robots.txt', pick('robots', 'robots.ts')],
        ['sitemap.xml', pick('sitemap', 'sitemap.ts')],
        ['manifest.webmanifest', pick('manifest', 'manifest.ts')],
      ] as const
    ).flatMap(([path, file]) => (file ? [route(path, file, idOf(file, path))] : [])),
    ...(options.og === false ? [] : ogRoutes({ file: options.og })),
  ];
}

/**
 * The link preview of each page whose card Docs Kit draws (`ogSlugs`), at `/og/<slug>.png` and
 * `/og/index.png` for the first page: Docs Kit's route (`routes/og.ts`), or the site's `file`. A site
 * that routes its pages itself spreads these beside its own, with the slugs of the pages it builds.
 */
export function ogRoutes({ file, pages }: { file?: string; pages?: readonly string[] } = {}): RouteConfigEntry[] {
  return ogSlugs(pages).map((slug) => route(`og/${slug || 'index'}.png`, file ?? own('og.ts'), { id: `docs-kit/og/${slug || 'index'}` }));
}

/** The paths of `ogRoutes`, for `prerender`. */
export function ogPrerender(pages?: readonly string[]): string[] {
  return ogSlugs(pages).map((slug) => `/og/${slug || 'index'}.png`);
}

/**
 * The paths of `docsRoutes` to render at build time, for `prerender` in the site's
 * `react-router.config.ts`, with the same options; the site adds its own routes' paths.
 */
export function docsPrerender(options: DocsRoutesOptions = {}): string[] {
  const pages = pageSlugs();
  const several = pages.length > 1 && options.markdown !== false;
  const files: [string, Own | undefined][] = [
    ['/404', options.notFound],
    ['/llms.txt', options.llms],
    ['/robots.txt', options.robots],
    ['/sitemap.xml', options.sitemap],
    ['/manifest.webmanifest', options.manifest],
  ];
  return [
    ...(options.page === false ? [] : pages.map((slug) => `/${slug}`)),
    ...(several ? pages.map((slug) => `/${slug || 'index'}.md`) : []),
    ...files.filter(([, file]) => file !== false).map(([path]) => path),
    ...(options.og === false ? [] : ogPrerender()),
  ];
}

/** The module script that starts React Router, and the preloads of its modules. */
const ROUTER_START = /<script\b[^>]*\btype="module"[^>]*>[\s\S]*?<\/script>|<link\b[^>]*\brel="modulepreload"[^>]*>/g;

/**
 * The page for a missing address as `404.html` at the root of the build, which a static host (Vercel)
 * serves for every address it has no file for, for `buildEnd` in the site's `react-router.config.ts`. It
 * is the rendered `/404` without the script that starts React Router: started on a missing address,
 * the router matched the page route (`:slug?`) with no data for it and drew the error boundary's 500
 * under the 404. The inline scripts stay, so the reader's stored theme still applies.
 */
export function writeNotFoundPage({ reactRouterConfig }: { reactRouterConfig: { buildDirectory: string; basename: string } }): void {
  const client = path.join(reactRouterConfig.buildDirectory, 'client');
  const page = readFileSync(path.join(client, reactRouterConfig.basename, '404', 'index.html'), 'utf8');
  const html = page.replace(ROUTER_START, '');
  if (/\btype="module"/.test(html)) throw new Error('docs-kit: 404.html still holds a module script, which would start React Router on a missing address');
  writeFileSync(path.join(client, '404.html'), html);
}
