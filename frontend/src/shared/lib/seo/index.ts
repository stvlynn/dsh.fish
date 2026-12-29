/** Public API of the SEO helpers. */
export { pageMeta, documentLanguage, errorMeta, type PageMetaInput } from './meta'
export { artifactSearchTitle } from './title'
export {
  absoluteUrl,
  alternates,
  clampDescription,
  coveringLlmsTxt,
  hasMarkdownAlternate,
  htmlPathFromMarkdownAlias,
  hreflangFor,
  markdownPath,
  markdownUrl,
  type Alternate,
} from './url'
export {
  SCHEMA,
  blogPostingLd,
  breadcrumbLd,
  collectionLd,
  interactionLd,
  organizationLd,
  websiteLd,
  techArticleLd,
  type Crumb,
  type Ld,
  type ListedItem,
} from './structured-data'
