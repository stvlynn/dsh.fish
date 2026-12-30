# Interface copy

Compared with `e0bea5e`, the six localized interfaces use **50.65% fewer
characters of explanatory text, feedback and suggested questions**. Each
language independently clears 50%. Counting every string in the catalogs,
including button labels and search metadata, the reduction is 29.51%.

| Language | UI prose before | UI prose after | Removed | All strings before | All strings after |
|---|---:|---:|---:|---:|---:|
| English | 3,628 | 1,810 | 50.11% | 7,461 | 5,207 |
| Japanese | 2,060 | 1,005 | 51.21% | 4,458 | 3,160 |
| Korean | 2,128 | 1,029 | 51.64% | 4,370 | 3,008 |
| Russian | 3,709 | 1,846 | 50.23% | 7,942 | 5,614 |
| Simplified Chinese | 1,477 | 730 | 50.58% | 3,291 | 2,370 |
| Traditional Chinese | 1,518 | 745 | 50.92% | 3,344 | 2,397 |
| **Total** | **14,520** | **7,165** | **50.65%** | **30,866** | **21,756** |

## What changed

The home page names the four plugin types on its navigation chips. The
subtitle can therefore focus on how to install. The empty catalog offers
two direct actions, so the former sentence repeating both actions is gone.
The installation panel keeps the distinction between the CLI and the hub
plugin. Warnings still cover local code execution outside the agent sandbox,
unpinned revisions and ordering. The device authorization screen explains
what Harness can read, that it can post reviews on your behalf and that it
cannot submit or claim plugins.

## Reproduce the comparison

Run from the repository root with Node 24 and a local copy of the baseline
commit. An optional argument selects another Git revision with the same
catalogs.

```sh
node scripts/measure-copy.mjs
```

The [measurement script](../../scripts/measure-copy.mjs) names the same 61
fields for every language. It counts each field once, including unchanged
messages. There are 31 descriptions, hints and warnings, 18 feedback
messages and 12 suggested questions. The removed empty-state hint contributes
zero to the new text. The new stopped-generation message contributes zero
to the baseline. No other missing field is allowed.

Counts use Unicode code points in the string values, including spaces,
punctuation and placeholders. The full catalog totals also include navigation,
short labels, headings, accessibility text, metadata, progress indicators and
unused keys removed during cleanup. The figures exclude JSON syntax, MDX
articles, package READMEs, dynamic data and generated commands. They describe
authored text. Reading time, line wrapping and transfer size require separate
measurements.

A nonzero exit flags a language above half its original prose length, a
missing catalog or field, or a changed placeholder in the measured text.
The [catalog tests](../../frontend/src/shared/config/i18n/i18n.test.ts)
check locale parity and domain warning coverage across the full interface.
