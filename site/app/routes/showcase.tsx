import { use } from 'react';
import browserCollections from 'collections/browser';
import type { ComponentProps } from 'react';
import { CodeBlock, defaultMdxComponents, Pre } from 'darjeeling/components';
import { ogImage, source } from 'darjeeling/page.server';
import { siteMeta } from 'darjeeling/site';
import type { Route } from 'darjeeling/route';
import { Popup, PopupContent, PopupTrigger, ShowcaseRoot, Shot } from '@/components/showcase';
import site from '@/docs.config';

/*
 * The showcase: the hero's imports (content/showcase/index.mdx), one split block each, main.ts on
 * the left and its file on the right, in a frame sized for a screenshot. Nothing on the site links
 * here, and search engines are asked not to index it.
 */

/** Run at build time only: the page's description and the link preview's hash, for the meta tags. */
export async function loader() {
  return { description: source.getPage([])?.data.description ?? '', image: await ogImage() };
}

export function meta({ loaderData }: Route.MetaArgs<typeof loader>): Route.MetaDescriptors {
  return loaderData ? siteMeta(site, { title: 'Showcase', description: loaderData.description, url: site.url, markdown: `${site.url}/llms.txt`, image: loaderData.image, index: false }) : [];
}

const components = {
  ...defaultMdxComponents,
  // No copy button: it shows while the pointer is over a block, so it would be in the screenshot.
  // The bar keeps the copy button's empty slot.
  pre: ({ ref: _ref, ...props }: ComponentProps<'pre'>) => (
    <CodeBlock {...props} Actions={({ className }) => <div className={`empty:hidden ${className}`} />}>
      <Pre>{props.children}</Pre>
    </CodeBlock>
  ),
  Popup,
  PopupContent,
  PopupTrigger,
  Shot,
};

// The showcase's one file, a module of its own, fetched once; while it loads during hydration,
// React keeps the prerendered page.
let loading: ReturnType<(typeof browserCollections.showcase.raw)[string]> | undefined;

export default function Showcase() {
  const { default: MDX } = use((loading ??= browserCollections.showcase.raw['./index.mdx']!()));
  return (
    <ShowcaseRoot>
      <MDX components={components} />
    </ShowcaseRoot>
  );
}
