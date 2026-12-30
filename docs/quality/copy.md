# Interface copy

Compared with `e0bea5e`, the six catalogs contain **52.91% fewer characters
of explanatory text, feedback and suggested questions**. Every language
clears 50% on this measure. Counting all strings, including controls,
accessible names and search metadata, the reduction is **31.67%**.

| Language | UI prose before | UI prose after | Removed | All strings before | All strings after |
|---|---:|---:|---:|---:|---:|
| English | 3,628 | 1,719 | 52.62% | 7,461 | 5,027 |
| Japanese | 2,060 | 958 | 53.50% | 4,458 | 3,079 |
| Korean | 2,128 | 984 | 53.76% | 4,370 | 2,916 |
| Russian | 3,709 | 1,762 | 52.49% | 7,942 | 5,428 |
| Simplified Chinese | 1,477 | 700 | 52.61% | 3,291 | 2,307 |
| Traditional Chinese | 1,518 | 715 | 52.90% | 3,344 | 2,334 |
| **Total** | **14,520** | **6,838** | **52.91%** | **30,866** | **21,091** |

The earlier pass at `5ae26ac` measured 7,165 characters of UI prose and
21,756 across all strings, down 50.65% and 29.51% from the same baseline.

## What changed

- Home leads with search and four plugin types. Rising and recent headings
  link to their respective lists. Collection headings carry result counts.
- Empty search results offer two actions directly. A plugin card omits
  summaries that repeat the name, package ID or type. Blog cards keep the
  title and date, adding the series only on the full index.
- The CLI tab starts with the command. The README badge opens to its
  preview and Markdown. Both install methods retain warnings about local
  execution outside the agent sandbox, unpinned revisions and bundle order.
- Device consent names the account. Harness can read the profile, catalog
  and install plans and post reviews on the user's behalf. It cannot
  submit or claim plugins.

## Reproduce the comparison

Run from the repository root with Node 24 and a local copy of the baseline
commit. An optional argument selects another Git revision with the same
catalogs.

```sh
node scripts/measure-copy.mjs
```

The [measurement script](../../scripts/measure-copy.mjs) tracks the same 61
fields in every language. It counts each field once, including unchanged
messages and descriptions still used in metadata or JSON-LD.

| Fields | Before | After | Removed |
|---|---:|---:|---:|
| 31 descriptions, hints and warnings | 11,027 | 4,748 | 56.94% |
| 18 feedback messages | 2,210 | 1,275 | 42.31% |
| 12 suggested questions | 1,283 | 815 | 36.48% |

Four retired fields count toward the baseline only. These are
`browse.emptyHint`, `submit.signInRequired`, `install.viaCliBody` and
`artifact.badge.description`. The new `ask.stopped` message counts toward
the current total only.

Counts use Unicode code points in string values, including spaces,
punctuation and placeholders. Full catalog totals include every value in
each revision, even unused keys. The figures exclude JSON syntax, MDX
articles, package READMEs, dynamic data and generated commands. Hiding a
label, folding a panel or omitting a repeated summary changes the page but
does not reduce these counts. Reading time, line wrapping and transfer size
require separate measurements.

A nonzero exit flags a language above half its original prose length, a
missing catalog or required field, or a changed placeholder in the measured
text. The [catalog tests](../../frontend/src/shared/config/i18n/i18n.test.ts)
check locale parity and domain warning coverage across the full interface.
