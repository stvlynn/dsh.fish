import type { Route } from './+types/blog-page'
import browserCollections from 'collections/browser'
import { hubContext } from '@/shared/api/hub-context'
import {
  localeDefinition,
  requireLocale,
  translate,
  type Locale,
} from '@/shared/config/i18n'
import {
  blogPostingLd,
  breadcrumbLd,
  collectionLd,
  errorMeta,
  pageMeta,
} from '@/shared/lib/seo'
import { BlogPostList, BlogShell } from '@/widgets/blog-shell'
import { blogMdxComponents } from './mdx'
import { blogLocales } from './raw'
import {
  BLOG_SERIES,
  isBlogSeries,
  seriesDescriptionKey,
  seriesTitleKey,
} from './series'
import {
  listBlogPosts,
  postDateIso,
  readBlogPage,
  slugsFromSplat,
  source,
  tocFromCompiled,
  type BlogPostSummary,
} from './source'

const blogContent = browserCollections.blog.createClientLoader({
  component: ({ default: Mdx }) => <Mdx components={blogMdxComponents()} />,
})

function seriesNav(locale: Locale) {
  return [
    { id: 'all', href: '/blog', title: translate(locale, 'blog.allPosts') },
    ...BLOG_SERIES.map((series) => ({
      id: series,
      href: `/blog/${series}`,
      title: translate(locale, seriesTitleKey(series)),
    })),
  ]
}

function cardsFor(locale: Locale, posts: readonly BlogPostSummary[], showSeries: boolean) {
  return posts.map((post) => ({
    url: post.url,
    title: post.title,
    date: post.date,
    ...(showSeries ? { seriesTitle: translate(locale, seriesTitleKey(post.series)) } : {}),
    cover: post.cover,
  }))
}

function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(localeDefinition(locale).tag, {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(iso))
}

export function meta({
  loaderData,
  params,
}: Route.MetaArgs): Route.MetaDescriptors {
  if (!loaderData) return errorMeta(params.locale)
  const {
    origin,
    locale,
    path,
    title,
    description,
    availableLocales,
    jsonLd,
    type,
  } = loaderData
  return pageMeta({
    origin,
    locale,
    path,
    title: `${title} — ${translate(locale, 'app.name')}`,
    description,
    index: availableLocales.includes(locale),
    availableLocales,
    type,
    ...(loaderData.kind === 'post'
      ? { image: { path: loaderData.cover, type: 'image/webp', width: 1600, height: 900, alt: title } }
      : {}),
    jsonLd,
  })
}

export function loader({ context, params }: Route.LoaderArgs) {
  const locale = requireLocale(params.locale)
  const slugs = slugsFromSplat(params['*'])
  const origin = context.get(hubContext).container.config.baseUrl
  const nav = seriesNav(locale)

  if (slugs.length === 0) {
    const posts = listBlogPosts(locale)
    const title = translate(locale, 'blog.title')
    const description = translate(locale, 'seo.blog.description')
    const path = '/blog'
    return {
      kind: 'listing' as const,
      locale,
      origin,
      path,
      title,
      description,
      availableLocales: blogLocales(path),
      currentSeries: undefined,
      nav,
      posts: cardsFor(locale, posts, true),
      type: 'website' as const,
      jsonLd: [
        breadcrumbLd(origin, locale, [
          { name: translate(locale, 'app.name'), path: '/' },
          { name: title, path },
        ]),
        collectionLd(origin, locale, {
          path,
          name: title,
          description,
          items: posts.map((post) => ({ name: post.title, path: post.url })),
        }),
      ],
    }
  }

  if (slugs.length === 1 && isBlogSeries(slugs[0]!)) {
    const series = slugs[0]
    const posts = listBlogPosts(locale, series)
    const title = translate(locale, seriesTitleKey(series))
    const description = translate(locale, seriesDescriptionKey(series))
    const path = `/blog/${series}`
    return {
      kind: 'listing' as const,
      locale,
      origin,
      path,
      title,
      description,
      availableLocales: blogLocales(path),
      currentSeries: series,
      nav,
      posts: cardsFor(locale, posts, false),
      type: 'website' as const,
      jsonLd: [
        breadcrumbLd(origin, locale, [
          { name: translate(locale, 'app.name'), path: '/' },
          { name: translate(locale, 'blog.title'), path: '/blog' },
          { name: title, path },
        ]),
        collectionLd(origin, locale, {
          path,
          name: title,
          description,
          items: posts.map((post) => ({ name: post.title, path: post.url })),
        }),
      ],
    }
  }

  const page = source.getPage(slugs, locale)
  if (!page) throw new Response(null, { status: 404, statusText: 'Not Found' })

  const data = readBlogPage(page)
  const date = postDateIso(data.date)
  const availableLocales = blogLocales(page.url)

  return {
    kind: 'post' as const,
    locale,
    origin,
    path: page.url,
    contentPath: page.path,
    title: data.title,
    description: data.description,
    author: data.author,
    date,
    cover: data.cover,
    formattedDate: formatDate(date, locale),
    availableLocales,
    currentSeries: data.series,
    nav,
    toc: tocFromCompiled(data),
    type: 'article' as const,
    jsonLd: [
      breadcrumbLd(origin, locale, [
        { name: translate(locale, 'app.name'), path: '/' },
        { name: translate(locale, 'blog.title'), path: '/blog' },
        {
          name: translate(locale, seriesTitleKey(data.series)),
          path: `/blog/${data.series}`,
        },
        { name: data.title, path: page.url },
      ]),
      blogPostingLd(origin, locale, {
        path: page.url,
        title: data.title,
        description: data.description,
        datePublished: date,
        cover: data.cover,
        author: data.author,
      }),
    ],
  }
}

export default function BlogPage({ loaderData }: Route.ComponentProps) {
  if (loaderData.kind === 'listing') {
    const { nav, currentSeries, title, posts } = loaderData
    return (
      <BlogShell seriesNav={nav} currentSeries={currentSeries}>
        <h1 className="mb-5 font-display text-3xl tracking-tight text-balance sm:text-4xl">
          {title}
        </h1>
        <BlogPostList posts={posts} />
      </BlogShell>
    )
  }

  const { contentPath, title, author, formattedDate, date, cover, nav, currentSeries, toc } = loaderData

  return (
    <BlogShell seriesNav={nav} currentSeries={currentSeries} toc={toc}>
      <header>
        <h1 className="max-w-3xl font-display text-3xl leading-tight tracking-tight text-balance sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          <span>{author}</span>
          <span aria-hidden="true"> · </span>
          <time dateTime={date}>{formattedDate}</time>
        </p>
        <div className="rounded-continuous-xl mt-5 overflow-hidden bg-muted">
          <img
            src={cover}
            alt=""
            width={1600}
            height={900}
            fetchPriority="high"
            className="art-cover aspect-video w-full object-cover"
          />
        </div>
      </header>
      <div className="mt-6">{blogContent.useContent(contentPath)}</div>
    </BlogShell>
  )
}
