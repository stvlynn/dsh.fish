# @dsh-fish/cli

Install [dsh.fish](https://dsh.fish) artifacts from a terminal. The command on
an artifact page is this binary; it applies the same install plan the website
renders and the `@dsh-fish/hub` plugin executes.

Command names follow the [skills CLI](https://github.com/vercel-labs/skills)
(`add`, `find`, `list`, `remove`, `update`, `init`) so the vocabulary is the
one people already use to install agent skills. This CLI writes into DeepSeek
Harness (`$DSH_HOME`), not into `.claude/skills` or other agent trees.

## Search and preview

```sh
npx @dsh-fish/cli find notes --kind skill --limit 5
npx @dsh-fish/cli add release-notes --dry-run
npx @dsh-fish/cli help add
```

`show <source>` and `add <source> --dry-run` request the same read-only plan.
Review the target profile, source revision when available, file destinations,
warnings and installation commands. Neither preview increments the install
counter, writes files, downloads a skill or runs the package manager.

Use `<command> --help` to see that command's aliases, options and an example.

## Install an artifact

```sh
npx @dsh-fish/cli add release-notes
npx @dsh-fish/cli add https://dsh.fish/a/release-notes --profile web
npx @dsh-fish/cli add acme/notes
```

`add` resolves a hub id, a dsh.fish URL, or `owner/repo` against the catalog,
then writes files under `$DSH_HOME` or adds packages to the selected profile.
Repository names must match exactly. If several artifacts come from the
same repository, choose a catalog ID from the list and rerun the command.

Git packages that build from source are refused until you pass
`--allow-build-scripts`. That flag is permission to run the package's `prepare`
script on this machine, outside the agent sandbox — the CLI will not grant it
because you passed `--yes`.

## Other commands

| Command | What it does |
|---|---|
| `find [query]` | Search the catalog (`--kind` restricts to one type). |
| `show <source>` | One artifact and the commands installing it would run. |
| `list` | Artifacts this machine installed through the CLI or the hub plugin. |
| `remove <id>` | Reverse the recorded files, patch rows and packages. |
| `update [id]` | Re-apply the current plan. |
| `init [name]` | Write a `SKILL.md` the hub indexer will accept. |
| `login` / `logout` / `whoami` | Device-grant account, same token as the hub plugin. |
| `rate <source> <1-5> [comment...]` | Rate an artifact; replaces your previous rating. Needs `login`. |
| `reviews <source>` | Average rating, 5-to-1 distribution and recent comments. |

```sh
npx @dsh-fish/cli find postgres --kind bundle
npx @dsh-fish/cli list --json
npx @dsh-fish/cli remove release-notes
npx @dsh-fish/cli init my-skill
npx @dsh-fish/cli rate dsh-postgres-mcp 5 "installed and queried in minutes"
npx @dsh-fish/cli reviews dsh-postgres-mcp
```

## Ratings and reviews

The site uses a 1–5 star scale: 1 is broken or misleading, 5 is excellent.
`reviews` is anonymous; `rate` needs `login` and always speaks for the signed-in
account — rating again overwrites the earlier one, never stacks. What the CLI
writes is exactly what the artifact page renders, so a rating lands on the site
the moment the command returns.

An agent driving this CLI should follow the same rule the hub plugin's
`hub_rate` tool states: rate only what it actually installed and used, from
firsthand evidence, and tell its user when it leaves a rating.

## Options

| Option | Description |
|---|---|
| `--profile, -p` | Harness profile (default `$DSH_PROFILE` or `web`). Local DSH boots `local-dsh`. `desktop` is refused: the Desktop application owns that profile. |
| `--registry` | Hub origin (default `$DSH_FISH_URL` or `https://dsh.fish`). |
| `--kind, -k` | Restrict `find` to one artifact kind. |
| `--allow-build-scripts` | Permit a git package to run its prepare script. |
| `--limit` | Maximum results for `find`, from 1 to 100 (default 20). |
| `--dry-run` | Preview `add` without installing. |
| `--json` | Print one JSON document on success. |
| `--yes, -y` | Skip confirmation prompts. Does not grant build scripts. |

## Scripting

Piped output uses plain text. Set `NO_COLOR=1` to disable color in a terminal.
For automation, pass `--json`. A successful command writes a single JSON
document to stdout. A failure leaves stdout empty, writes
`{"error":{"code":"…","message":"…"}}` to stderr, optionally with a
`hint` inside `error`, and exits with status 1. During `login --json` the
verification URL and one-time user code go to stderr first. Keep those private.

| Command | JSON fields |
|---|---|
| `find` | `items`, `total` |
| `show`, `add --dry-run` | `artifact`, `plan` |
| `add` | `artifact`, `outcome` |
| `list` | `profile`, `items` |
| `update` | `profile`, `outcomes` |

## The desktop profile

DSH reserves the `desktop` profile for the DeepSeek Harness Desktop
application, which rejects `dsh plugin --profile desktop …` from a terminal.
The CLI checks this before doing any work and exits non-zero with the profile
named, rather than forwarding a package-manager error that would read as a
broken artifact. Install through the Desktop app, or target `web` (the stock
launcher) or `local-dsh` ([Local DSH](https://github.com/stvlynn/local-dsh)).

## License

MIT
