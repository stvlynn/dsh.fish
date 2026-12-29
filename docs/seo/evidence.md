# Evidence for search, speed and agent access

Can a reader or an agent find a plugin, identify its source and retrieve
the right install plan for their profile? A fast response with the wrong
plugin or a missing translation fails that job.
Measure discovery, rendering and task completion separately.

The review draws on full papers for SpeedPerception, WebArena and ALCE,
the authors' datasets, code or project reports for the remaining studies,
and observational measurements from the Web Almanac. The proposed checks
apply that evidence to this registry.

## Which URLs should a crawler fetch?

- **Freshness under a crawl budget.** Kolobov et al., _Optimal Freshness
  Crawl Under Politeness Constraints_ (SIGIR) and _Staying up to Date with
  Online Content Changes Using Reinforcement Learning for Scheduling_
  (NeurIPS). The [shared Bing data notes](https://github.com/microsoft/Optimal-Freshness-Crawl-Scheduling)
  describe roughly 14 weeks of observations. They distinguish a change in
  extracted information from a fetch. Only about 4% of the dataset's URLs
  had usable sitemap evidence for estimating change rates. The researchers
  excluded unchanged URLs, and their extraction templates targeted a knowledge
  base. That percentage cannot estimate how often Google will visit this hub.
  **Check** that re-indexing identical plugin data leaves `lastmod` stable.
  Change one summary and inspect the affected [sitemap entries](crawling.md#lastmod).
- **Raw and rendered HTML.** The [Web Almanac SEO study](https://almanac.httparchive.org/en/2025/seo)
  found a canonical in 64.27% of raw mobile documents and 66.11% of rendered
  ones. These are adoption rates. They do not establish a ranking lift.
  **Check** the initial HTTP response and the hydrated document independently.
  An indexable page should agree with its sitemap entry on canonical URL and
  reciprocal language links. A [filtered browse view](indexation.md#faceted-navigation)
  should stay out of the sitemap. A crawler respecting a disallow rule may
  never see an HTML `noindex` directive.

## What delays the first useful view?

- **Dependencies.** Wang et al., _Demystifying Page Load Performance with
  WProf_. The [original project](https://github.com/xiaosophiawang/WProf)
  and the [WProfX trace analysis](https://github.com/jnejati/WProfX/blob/master/trace_parser.py)
  distinguish network and computation along a chain of dependencies. Two
  overlapping requests can have a smaller impact than a short blocking chain.
  **Check** the document, stylesheet, font and script waterfall for the actual
  largest contentful paint (LCP) element. The [Web Almanac performance study](https://almanac.httparchive.org/en/2025/performance)
  separates server response, resource discovery delay, transfer and render
  delay. A text heading may have no separate LCP resource.
- **Perceived speed.** Gao, Dey and Ahammad, [_Perceived Performance of
  Webpages In the Wild_](https://github.com/pahammad/SpeedPerception/blob/master/Phase-1/ArXiv_1704.01220_20170404.pdf)
  (§5, fig. 4). Across 160 pairs of page-load videos, `onLoad` agreed with
  the majority choice only 55% of the time. The desktop experiment predates
  modern Web Vitals. **Check** when the heading, first result and install
  panel become visible on narrow and wide screens. Record layout shifts and
  search responsiveness alongside bytes, request count and paint timing.

## Can an agent finish the job and cite the right source?

- **Actions.** [_WebArena_](https://github.com/web-arena-x/web-arena-x.github.io/blob/master/static/paper.pdf)
  (Zhou et al., §2.2, fig. 3) exposes screenshots, the DOM and the accessibility tree.
  Its evaluators score functional outcomes. Deng et al., [_Mind2Web_](https://github.com/OSU-NLP-Group/Mind2Web)
  collected over 2,000 tasks across 137 sites. Their [DOM preprocessing](https://github.com/OSU-NLP-Group/Mind2Web/blob/main/src/data_utils/dom_utils.py)
  retains labels, roles and titles for candidate selection. **Check** that
  a keyboard user can reach search and identify a result by name, with a
  visible focus indicator. Repeat using browser role and name locators.
  A passing browser script shows that the controls are reachable. An autonomous
  agent's success rate needs separate trials.
- **Visibility and support.** In [_GEO_](https://github.com/GEO-optim/GEO),
  Aggarwal et al. report up to 40% more source visibility in their experiments. One
  [metric](https://github.com/GEO-optim/GEO/blob/main/src/utils.py) weights
  words attributed to a source by sentence position. This metric cannot
  predict click growth here. In [_ALCE_](https://github.com/princeton-nlp/ALCE/blob/main/paper/ALCE.pdf)
  (§3.3, fig. 3), Gao et al. assess whether cited passages support each claim and whether
  each citation contributes. **Check** name, source URL, revision when
  present, and profile-specific steps against the catalog fixture. Score
  supported answers separately from mentions of `dsh.fish`.
- **Discovery.** The [Web Almanac Generative AI study](https://almanac.httparchive.org/en/2025/generative-ai)
  found valid `llms.txt` files on 2.1% of mobile sites in its sample.
  It measured publication, leaving actual use by agents an open question.
  **Check** that a client starting at `/docs/llms.txt` can fetch the CLI
  guide and that a client starting at the HTML guide can discover its
  Markdown alternate through the HTTP `Link` header.
- **Trust.** [_InjecAgent_](https://github.com/uiuc-kang-lab/InjecAgent)
  evaluates indirect instructions embedded in external data across 1,054
  cases. **Check** that the agent identifies the upstream README as
  third-party content and consults the registry's install-plan response.
  Inspect commands as data. Do not run packages or follow instructions
  from a README during this evaluation.

## A repeatable comparison

Use the same production build mode, runtime, database fixture, translations,
locale flags and cache state on both revisions. Record revisions and sample
sizes. Run cold and warm requests separately and alternate the order of the
two builds. These are proposed checks, with no production results implied.

| Test                                                                                    | What to record                                                                                                                                                                                                                        |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Crawl from `/sitemap.xml` with JavaScript disabled                                      | Count eligible URLs in the fixture, missing URLs, duplicates, non-200 responses, `noindex` conflicts and broken language links. Check one sparse topic and one with at least three artifacts.                                         |
| Load `/`, `/browse`, `/docs/cli` and an artifact with a long README                     | Pin browser, viewport, CPU and network profile. Report medians over repeated runs, transferred bytes by type, LCP element and timing. Keep mobile and desktop separate.                                                               |
| Find a known artifact from a localized listing                                          | Follow the result to its detail page. Compare the ID and source across HTML, negotiated Markdown and the advertised `.md` URL. Keep the query and locale fixed. Repeat in reverse order through a warm cache to detect variant leaks. |
| Resolve a plan from the [discovery links](crawling.md#link-headers-for-agent-discovery) | Follow the OpenAPI description to `GET /api/v1/artifacts/{id}/install-plan?profile=web`. Check the profile, steps and warnings against the fixture. Try a missing ID and require HTTP 404.                                            |
| Compare agent cost                                                                      | For each task, report successes over attempts, requests, bytes and input tokens with the same tokenizer. Count failures separately. `x-markdown-tokens` is an estimate. Compare like answers, including required source links.        |

Use `before / after` for a lower-is-better cost with a positive denominator.
A 100× reduction requires the new cost to be at most 1% of the old cost
for the same successful job. Report rates as counts and percentage-point
changes. A zero baseline cannot support a growth multiplier.

After release, compare matched query, locale, device and route groups over
equal windows. Keep new plugins separate from unchanged URLs. The
[first Search Console export](search-console.md) recorded 13 clicks and
464 impressions, mostly in a single burst. It cannot establish a trend. Use field
data at the 75th percentile for LCP, interaction to next paint and cumulative
layout shift. Report missing field data explicitly.
