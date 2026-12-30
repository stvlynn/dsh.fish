# Isolated catalog load test

Run this opt-in test on a local Linux Docker engine with Compose v2,
Node 24 and pnpm 9. It needs the local socket at `/var/run/docker.sock`.
The [driver](../../scripts/load/probe.mjs) accepts no target URL.

```sh
pnpm install --frozen-lockfile
pnpm build:vps
docker build -t dsh-fish:load -f deploy/docker/Dockerfile .
docker pull mysql:8.4
docker pull redis:7.4-alpine
docker pull nginx:1.28-alpine
node --test scripts/load/probe.test.mjs
sh scripts/load/run.sh
```

The [test stack](../../scripts/load/compose.yaml) uses an internal network
and publishes no ports. The driver shares the app's network namespace.
It sends GETs only to Node on `127.0.0.1:3000` and Nginx on
`127.0.0.1:8080`. The shell launcher assigns a unique Compose project and
credentials, disables scheduled work and external model calls, and removes
its containers and volumes on exit. Each request has a 12-second deadline.
The driver stops after three minutes at most.

## Workload

- Start with the [MySQL schema](../../backend/mysql-migrations/0001_initial.sql)
  and the local development fixtures. The [additional seed](../../scripts/load/seed.sql)
  brings the catalog to 1,000 public plugins and one deprecated package.
- Warm up once. Read the home page, English and Chinese browse pages, a
  plugin detail page as HTML and profiled Markdown, list and facet JSON and
  readiness. Workers wait for the full body before sending another request.
- Saturate document searches. Check that an interactive API search retains
  its reserved capacity. Saturate the API, wait for refill and verify
  readiness plus both kinds of search. Redis runs the production admission
  script. Limited responses must include the class, reason, `no-store`
  and a one-second retry hint.
- Send eight simultaneous reads to one cold Nginx URL. Check coalescing,
  HTML and Markdown isolation and credential bypass. Burst on the cached
  home page from one address, then verify recovery.
- Require correct content and status. A 429 only counts as expected during
  a deliberate burst. A content error, timeout or 5xx fails the test.
  Output includes per-stage counts, throughput and nearest-rank p50, p95
  and p99 latencies in milliseconds. Burst latencies include refusals.

## Measurement environment

The local run used the VPS production build, Node 24.24.0, MySQL 8.4.13,
Redis 7.4.12 and the [deployment Nginx configuration](../../deploy/docker/nginx.conf).
The guest shared four vCPUs and 16 GiB with other development work.
Compose requested 1.25 CPUs and 896 MiB for Node, one CPU and 1 GiB for
MySQL, and 320 MiB for Redis. The rootless engine exposed the guest's
full CPU and memory limits inside the app, so this run cannot establish
capacity at the smaller per-service limits.

Corepack could not download pnpm in the image build. The measured Node
container used the runtime stage's base image, user, working directory and
start command. The built files and frozen production dependencies installed
offline with pnpm 9.0.0 were mounted read-only. The commands above use
the normal deployment image.

These are short, closed-loop reads with synthetic data on a single machine.
They exclude public traffic, TLS, CDN behavior, authentication, writes,
scheduled jobs and third-party services. Run the suite on comparable
hardware and data before setting production capacity or latency targets.

## Findings

The first run of the [Node MySQL pool](../../backend/src/infrastructure/node/runtime.ts)
passed all 208 mixed reads at 1, 4 and 8 workers. At 16 workers, 36 of 256
requests returned 5xx (14.1%). The server logged `Queue limit reached.`
Readiness was among the affected routes. A page can issue several SQL
queries at once, so 16 waiting queries did not cover 16 simultaneous reads.

A diagnostic run with 48 waiting queries peaked at 23 waiters. It completed
all 650 requests with 531 successful responses, 119 expected refusals
and no failures. The connection limit stayed at six. This change makes
room for short bursts of concurrent page reads while keeping the queue
finite. It can increase latency under sustained load. The admission budgets
for searches and the Nginx rate limits are unchanged.

### Production build with the revised queue

Without the temporary queue instrumentation, 509 responses were 200 and
141 were expected 429s. All 650 checks passed, with no timeouts or 5xx.
The eight cold reads produced one Nginx miss and seven hits. Markdown
had its own miss and hit. The themed request bypassed the cache and the
next anonymous read hit it. The follow-up probes after both bursts
succeeded following a 1.25-second pause.

| Stage | Workers | Requests | 200 | 429 | Requests/s | p50 ms | p95 ms | p99 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| warmup | 1 | 8 | 8 | 0 | 3.8 | 126 | 997 | 997 |
| mixed | 1 | 16 | 16 | 0 | 13 | 46 | 471 | 471 |
| mixed | 4 | 64 | 64 | 0 | 14.9 | 170 | 989 | 1650 |
| mixed | 8 | 128 | 128 | 0 | 19.9 | 275 | 1054 | 1460 |
| mixed | 16 | 256 | 256 | 0 | 28.7 | 468 | 1121 | 1326 |
| document burst | 12 | 48 | 2 | 46 | 78.7 | 99 | 285 | 580 |
| interactive reserve | 1 | 1 | 1 | 0 | 8.5 | 118 | 118 | 118 |
| interactive burst | 12 | 48 | 2 | 46 | 129.4 | 76 | 116 | 288 |
| origin recovery | 1 | 3 | 3 | 0 | 51.6 | 17 | 38 | 38 |
| cold cache | 8 | 8 | 8 | 0 | 15.5 | 509 | 516 | 516 |
| variants | 1 | 4 | 4 | 0 | 75.7 | 4 | 26 | 26 |
| proxy burst | 8 | 64 | 15 | 49 | 830.7 | 4 | 30 | 33 |
| proxy recovery | 1 | 2 | 2 | 0 | 199.7 | 2 | 8 | 8 |

Host contention varied between runs. Use these measurements to compare
failures under the same request mix. The timings cannot establish a speedup,
and the proxy burst rate includes inexpensive refusals.
