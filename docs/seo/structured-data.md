# Structured data

One connected graph, emitted as `application/ld+json` through React Router's
`script:ld+json` meta descriptor.

## The nodes

| Node | Emitted on | Built by |
|---|---|---|
| `WebSite` (+ `SearchAction`) | Home, per language | `websiteLd` |
| `Organization` | Home, per language | `organizationLd` |
| `BreadcrumbList` | Artifact, kind, category, topic, browse, docs, blog, submit | `breadcrumbLd` |
| `CollectionPage` + `ItemList` | Home, browse, kind, category, topic, blog index, blog series | `collectionLd` |
| `TechArticle` | Product guides below `/docs` | `techArticleLd` |
| `BlogPosting` | Blog post | `blogPostingLd` |
| `SoftwareApplication` | Artifact detail | `artifactLd` |

The `Organization.logo` is the square 256×256 whale brand mark. The 1200×630
social card is not used as a logo: it is a sharing canvas with background
artwork and does not satisfy the shape or identity semantics of an organization
mark.

`Organization.sameAs` lists the profiles the project actually maintains: the
`HUB_REPO_URL` repository and the `HUB_DISCORD_URL` community invite, both from
`shared/config/site.ts`. Adding a profile the project does not control would
claim an identity it cannot back.

Each localized home page emits `WebSite` and `Organization`. Other nodes
refer to their stable `@id` values through `isPartOf` and `publisher`.

The home's `CollectionPage` lists the plugin cards in display order. The
loader selects up to six trending plugins, up to three rising plugins with
positive seven-day star velocity and up to three recently updated plugins.
It removes repeats across sections before passing the same lists to the
HTML grid and the `ItemList` builder. Empty sections add no entries.

`WebSite.alternateName` is `dsh`, the abbreviation a brand query actually
types. `name` stays `dsh.fish`, which is the sitename Google prints on a
result. The first Search Console export had `dsh` at position 58; this alias
does not invent a second brand, it tells the engine the two strings are the
same site.

## Where the artifact node lives

`artifactLd` is in `entities/artifact/lib/`, not in `shared/lib/seo/`. It is the
one structured-data node that has to know what an artifact is — its kind, its
source, the counters the crawler measured — and `shared` may not import from
`entities`. Everything entity-agnostic stays in `shared/lib/seo`.

## What is deliberately absent

`SoftwareApplication` supports `offers`, which would unlock a richer search
result. It is not emitted, because the hub does not know what a third party's
package costs. Markup that asserts facts a site does not have is ignored at
best and manually penalised at worst.

`aggregateRating` *is* emitted, but only when the reviews API holds at least
one real rating for the artifact (see `artifactLd` — the page loader passes
the aggregate only when `count > 0`). Ratings are written from the dsh harness
and stored by the registry, so the node states a number the site can defend;
an artifact nobody has rated yet carries no rating node, because an
`aggregateRating` over zero ratings would be a claim no one made.

What is emitted alongside both is `interactionStatistic` — install count,
weekly downloads and stars as `InteractionCounter` nodes. Those are measured
numbers, and it is the one place schema.org lets a registry state popularity
without inventing a rating.

`SoftwareApplication.identifier` is the stable catalog id. `mainEntityOfPage`
points to the localized HTML URL and `image` names the artifact's generated
preview. A GitHub source is linked through `isBasedOn` to a
`SoftwareSourceCode` node with `codeRepository` and, if known, its pinned
commit URL. Other sources use their source URL directly.

`softwareHelp` is a `CreativeWork` with the first executable install command
as its text. The builder skips comments in the plan.

`BlogPosting` and `TechArticle` share the guide or post's canonical URL,
headline, description, publisher and language. The post also supplies its
author, publication date and real WebP cover, the same image used for Open
Graph and Twitter previews. Guides lack publication dates and author fields
in their source, so the builder omits these properties.

## Language

Localized creative works carry `inLanguage` from the locale registry's
`tag` field, matching `hreflang`. Artifact names and keywords come from
the manifest. The description uses the same localized summary selected for
the page, with the source summary as fallback. See
[`../frontend/i18n.md`](../frontend/i18n.md).

## Adding a node

1. Add a builder to `shared/lib/seo/structured-data.ts` (or to the owning entity
   if it needs domain knowledge) that returns a plain object.
2. Export it from the slice's public API.
3. Pass it in the page's `pageMeta({ jsonLd: [...] })`.

Do not build JSON-LD inline in a page. A node duplicated across two pages drifts
between them, and the drift is invisible until a validator reports it.

## Verifying

The rendered blocks are plain JSON in the response body:

```sh
curl -s http://localhost:5173/ja/a/<id> \
  | grep -o '<script type="application/ld+json">[^<]*' \
  | sed 's/^[^>]*>//' \
  | python3 -m json.tool
```

Against a deployed origin, use Google's Rich Results Test and Schema.org's
validator for the same URLs.
