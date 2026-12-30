# UI Patterns

This document defines how UI is written in this project. The goal is a consistent, maintainable, and accessible interface.

## Language

- Write UI strings in all six [catalogs](i18n.md). English is the fallback.
- All code, comments, prop names, and CSS custom properties must be in English.

## No hardcoded strings

Use the bound translator for labels, placeholders, errors and accessible names.

```tsx
import { useT } from '@/shared/config/i18n'

function SubmitButton() {
  const t = useT()
  return <button type="submit">{t('nav.submit')}</button>
}
```

## No redundant copy

- Do not repeat information already shown by a title, icon, selected state, or surrounding section.
- Prefer concise labels over explanatory text when the state is self-evident.
- Remove disabled placeholder actions unless they teach a real next step.
- The home page is a catalog: search, type chips, and rails. Do not restate the product pitch, a kind glossary, or agent discovery docs — those live on `/docs`, `/kind/:kind`, and `/llms.txt`.

```tsx
// ❌ Bad
<div>
  <h1>Orders</h1>
  <p>This section shows your orders.</p>
</div>
```

```tsx
// ✅ Good
<div>
  <h1>{t('orders.title')}</h1>
  <OrderList />
</div>
```

## Semantic styling

The registry owns the ocean blue palette in `app/styles/app.css`. Use
`bg-background`, `text-foreground`, `border-border` and `text-muted-foreground`.
The theme follows the system until the reader chooses light or dark.

Import material utilities and CJK font stacks from
[`@astrafoundry/design`](https://github.com/AstraFoundry/design/tree/main/packages/web).
Use `material-face` for flat controls and `material-face-primary text-brand-foreground`
for the blue primary action. `text-primary` and focus outlines use the
high-contrast foreground.

Fontsource serves Fraunces for regular-weight `font-display` headings, IBM Plex
Sans for the interface and JetBrains Mono for code. `fallbacks.css` supplies
local font metrics.

Kinds and categories keep their translated labels and glyphs. A change
of shape or weight must accompany a change of colour. Grade and
maintenance colours come from the maps in `entities/artifact/model/types.ts`.
Keep the letter or status visible beside those colours.

### Discovery without scripting

Home, browse and collection loaders narrow the public summary DTO to
`CardData` before serializing the document. Preserve the full API contract.
The server paints each result as a visible article with a linked heading.
Exact counts are available through `data[value]`, and decorative images
are lazy, low-priority resources. Leave visibility independent of hydration.

The category, topic, type and verification filters are links. Each selection
resets the offset. Active links provide a localized removal description.
Keep the search action and sorting in a GET form. See the
[discovery measurements](../quality/discovery.md) for regression checks.

### Responsive reading and actions

- The mobile header shows its navigation links in a second row without
  scripting. With scripting, Escape on a menu link returns focus to the
  menu button. Compact footer groups keep every link in the HTML.
- Ctrl/⌘ K opens the search dialog. Focus stays in the dialog while the
  arrow keys change the active result. Enter selects it. The dialog closes
  before unmount so the browser can restore focus to the opener.
- The shared `ArticleBody` renders one linked outline for both documentation
  and blog posts. It folds above the article on compact screens and stays
  in a scrollable gutter on wide screens. The mobile docs dialog closes on
  navigation or desktop resize. Readers without scripting can expand the
  guide tree directly.
- Plugin pages link directly to `#hub_install` on narrow screens. The CLI command
  renders at full opacity. Without scripting both install methods appear in
  sequence. With scripting use the arrow keys, Home or End to switch tabs.
  Keep warnings outside the panels so they stay visible. `CopySnippet` wraps
  long strings without modifying clipboard contents.
- Keywords and the optional README badge use native disclosures. Search
  headings may clamp to two lines. The form always holds the complete query.
- A new device code requires a successful claim before consent. Changing
  sessions resets device, submission and history state.

### Empty states

`shared/ui/empty-state` provides six decorative AVIF illustrations. Use
`spyglass` for no matches, `boat` for no submissions, `book` for missing
reading material, `message` for an empty conversation, `flukes` for a 404
and `beacon` for errors. Keep the explanation and next action in localized
text. Offer a retry when submission history fails to load.

`EmptyState` reserves a 504×407 aspect ratio and sets an empty `alt`. Only
the selected image loads. Use `page` for eager loading and `panel` (default)
or `inline` for low-priority lazy loading.

## Functional icons

Every functional mark comes from [Phosphor](https://phosphoricons.com) through
`shared/ui/icon`. No component imports `@phosphor-icons/react` directly.

GitHub and Discord are destination logos, not functional glyphs. Phosphor redraws
those two, so they come from the official packs instead — Primer Octicons
(`@primer/octicons-react`, the 2026 Invertocat) and Simple Icons (`simple-icons`,
Clyde) — wrapped in `shared/ui/icon/brand-icons.tsx` onto Phosphor’s 256-unit
grid. Call sites still import `GithubIcon` / `DiscordIcon` from `shared/ui/icon`.
Do not import Octicons or Simple Icons from a page or widget.

### One place names the marks

`shared/ui/icon/icons.ts` re-exports each glyph under the name of what it means —
`SearchIcon`, `VerifiedIcon`, `CliIcon`, `BundleIcon` — and is the only file that
mentions the drawing library. Reach for a semantic alias, add one there when a new
concept needs a mark, and never reach past `shared/ui/icon` for a second set.

One concept, one alias. Where two roles share a meaning they share the alias too;
a synonym would let the two drift apart. An install warning and a deprecated badge
are both `WarningIcon`.

### Weight follows the text beside it

A Phosphor weight is a fixed fraction of the rendered size, so the choice is a rule
rather than a judgement:

| Where the mark sits | Weight | Stroke |
| --- | --- | --- |
| Beside body copy at 400 | `regular` | 1.5px at 24px |
| Beside a label at 500–600, and on icon-only controls | `bold` | 2.25px at 24px |
| Selected, applied, or affirmed | `fill` | solid |

`ICON_WEIGHT` in `shared/ui/icon/weights.ts` names these three roles. `regular` is the
document default. State the others at the call site. The production build keeps
only these drawings from each Phosphor weight map. Import the individual glyph
entry points from `shared/ui/icon/icons.ts` so builds skip unused definitions.

GitHub and Discord ignore `weight`. A trademarked silhouette is not an outline
that can thicken; the `Icon` prop stays so call sites do not special-case them.

`fill` is a state and not an emphasis. Colour must change with it, so a selected
filter, an active tab, the current navigation link and a verified badge are each
told apart twice — by shape and by colour — and neither channel carries the state
alone.

### Defaults come from the document, not the call site

`IconDefaults` wraps the app in `root.tsx` and supplies:

- `size="1em"`, so an unstyled glyph matches the cap height of its text. A `size-*`
  class still wins where a control needs an exact box.
- `color="currentColor"`, so hover, active and disabled are CSS colour changes on
  one SVG. Never a second asset per state.
- `aria-hidden`, because every mark here accompanies a visible label or an
  `aria-label` on its control. Do not repeat it at call sites. A mark that ever
  does need announcing overrides `aria-hidden` and passes `alt`.

### What earns a mark

A mark earns its place when it speeds recognition of a repeated, scannable item, or
when it names an action. Taxonomy entries and controls qualify; a section heading
that appears once does not, and neither does free text such as an artifact's
keywords, which has no taxonomy behind it to learn.

### Kinds and categories

`entities/artifact/model/icons.ts` owns the two taxonomy maps. `KIND_ICON` is keyed
by the `ArtifactKind` union, so a new kind fails the typecheck; category ids are
slugs and cannot be, so `icons.test.ts` walks the taxonomy instead and fails when it
grows past the map. `categoryIcon` returns `undefined` for an unmapped id rather
than a stand-in, which would look deliberate and hide the gap.

Kinds gain a shape and still no hue — see the colour rule below. Each mark names the
install mechanism the kind owns, and it follows that kind through the chip, the
filter rail, the footer, the home chips, the collection heading, the breadcrumb and
the docs tab. Do not use a different glyph for the same kind in a new place.

### Stateful marks

`shared/ui/icon-swap.tsx` animates opacity and scale for 145ms only when
`swapKey` changes. The initial render and reduced-motion mode are static.
Pair each swap with an updated label, `aria-expanded` or `aria-selected`.

### Hit areas

An icon-only control takes `.hit-area`, which extends the target to 44px under a
coarse pointer and 40px under a fine one without changing how the control looks.
Keep adjacent centres at least as far apart as the target is wide.

## Brand icons

The dsh.fish brand uses the generated, faceless blue-whale assets in
`frontend/public/icons/`, not handwritten inline SVG:

- Use `whale-brand.png` beside the product name and in generated social cards.
- Keep the whale itself free of marketplace metaphors. The plugin ecosystem is
  expressed at social-card scale by the central whale node, five surrounding
  plugin tiles, and their restrained orbital paths in
  `.github/assets/social-preview-background.png`.
- Do not add storefront, shopping, puzzle-piece, package-box, or install-arrow
  symbols to the whale mark.
- `whale-success.png` is the same mark at a compact size, used only for
  celebratory success states; do not introduce a second whale pose.
- Keep the image decorative when adjacent copy already names the product or
  state: use an empty `alt` and hide it from assistive technology.
- Generate PNG favicon derivatives from `whale-brand.png`; do not maintain a
  second hand-drawn logo in SVG. Google Search ignores icons smaller than
  48×48, so `favicon-48.png` and `favicon-96.png` sit next to the 32×32 file
  in `root.tsx` `links`. Regenerate them from the 256×256 mark if the whale
  changes.

This rule is limited to brand artwork. Functional controls use Phosphor through
`shared/ui/icon`, as above. Invisible SVG filter definitions and SVG
security/layout test fixtures are not icons and must remain structural code.

## Catalog card Social preview

A GitHub Social preview is a texture behind the card, not a second title.

- Render it only when `artifact.ogImageUrl` is present. Do not invent a placeholder image.
- Mark it decorative: `aria-hidden` on the layer, empty `alt` on the `img`.
- Drive opacity, blur, saturation and the scrim from `--artifact-og-*` in `app.css`.
- Hover may shift opacity only, only under `@media (hover: hover) and (pointer: fine)`, and not under `prefers-reduced-motion`.
- Animate `opacity` only. Do not animate `blur` or `transform` on hover.
- Light mode blurs harder and dims further than dark; on a white card the preview's bright areas otherwise read as stains.
- Anything sitting on the texture (grade badge, chips) needs an opaque fill — colour-mix tints over `--card`, never a bare `/10` alpha that smudges into the image.

## Author portraits

The plugin-page author card uses beui's `Avatar`, not a second image primitive.

- Construct the portrait from a GitHub *profile* URL as `https://github.com/{login}.png`. Do not store an arbitrary image URL on the author — that is the same tracker risk Social previews already refuse.
- A URL that is not a single-segment GitHub profile has no portrait. Initials inside the Avatar slot are what the primitive does when `src` is absent, not a second asset.
- Mark the image decorative: the name next to it is the accessible identity. `Avatar` already sets empty `alt` and `aria-hidden`.
- The author name belongs in this card. Do not also list it in the metrics row.
- The source link belongs under the portrait, in the same header column. Do not park it beside the install panel — that column is for installing, not for saying where the plugin came from.

## The toast stack

`widgets/community-toasts` supplies three optional invitations to
`shared/ui/motion/toast-stack.tsx`. The polite live region receives its
rows after 900ms. Each row fades in over 180ms, staggered by 70ms.

- Hover, focus or tap to expand. CSS Grid keeps the first invitation at the
  bottom, under the pointer. Escape inside the stack moves focus to the
  corresponding link or button on the front row before folding the stack.
- The close button or a right swipe removes a row immediately. Activating
  its link records the same choice and leaves the link in place for navigation.
  The root loader reads the `community` cookie on subsequent visits.
- Reduced motion disables swiping and makes fades and transitions effectively
  instant. The close button remains available.
- Hide the stack while the mobile menu, a modal dialog or the question
  panel is open, and below 17rem wide or 26rem tall.

## Animated counts

User-facing counts go through `shared/ui/animated-number.tsx`.

- Keep the exact count in a `data` element's `value` and the compact number as
  plain text so a crawler can recover both without executing JavaScript.
- Use `compactNumber` in `shared/lib/format.ts` for deterministic rounding on the server and client.
- Keep tabular digits. Only animate a change in the visible value, and respect reduced motion.

## Components are small and focused

- A component should do one thing.
- Extract a new component when a file grows beyond ~300 lines or when a block is reused.
- Components receive data and callbacks through props; they do not fetch their own data unless they live in a feature slice and that is the slice's explicit responsibility.

## Layout rules

- Use Flexbox to partition the screen into stable regions (header, content, footer).
- Only designated containers scroll. Do not allow the body or arbitrary containers to scroll.
- Set `min-height: 0` on every flex container that participates in the scroll chain, and `min-width: 0` on every grid or flex child that must shrink below its content's intrinsic size (a readme table, a code fence).
- The page root should fill the viewport (`min-h-dvh` / `h-dvh`).

## Accessibility

- Use semantic HTML (`button`, `a`, `label`, `nav`, `main`).
- Every interactive element must have an accessible name.
- Do not build fake buttons or links with `div` + click handlers.
