/** Every page of `content/docs` by slug, `''` for `index.mdx`: the first page first, the rest by name. */
export declare function pageSlugs(root?: string): string[];
/**
 * The first page's files, in the order the page shows them: `content/docs/index.mdx`, then each file
 * of `content/sections/`, one per h2 section, by name, so that an edit compiles one section.
 */
export declare function pageFiles(root?: string): string[];
/**
 * Whether Darjeeling draws a page's link preview (`darjeeling/og`): every page without its own image,
 * `public/og/<slug>.png` (`index.png` for the first), but the first page when the site draws its own
 * card, `app/routes/opengraph-image.tsx`, which stays the first page's.
 */
export declare function drawsCard(slug: string, root?: string): boolean;
/** The pages whose link preview Darjeeling draws (`drawsCard`), of `pages`: every page of `content/docs` by default. */
export declare function ogSlugs(pages?: readonly string[], root?: string): string[];
/** Each page's files, the first page first: its files (`pageFiles`), then every other page's one file, by name. */
export declare function sitePages(root?: string): string[][];
