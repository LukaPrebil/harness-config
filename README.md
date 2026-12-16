# Shared Agent Configuration

Shared behavioral configuration for Claude Code, Codex, and Pi. It provides structured workflows, safety boundaries, code standards, and reusable engineering skills from one repo.

The root `AGENTS.md` is the concise shared instruction source. `skills/`, `rules/`, and the historical `.claude/state/` path are shared across agent hosts. Hooks, permissions, notifications, and teammate mechanics remain host-specific.

Claude Code uses selective links under `~/.claude/` plus a second account dir (default `~/.claude-personal`) via `CLAUDE_CONFIG_DIRS`. Codex and Pi link their native instruction paths to `AGENTS.md`.

Every host also gets `~/.agents/`, the shared root. It holds `skills`, `rules`, `scripts`, `templates`, `references`, `agents`, and the pull request template. A shared skill names `~/.agents/...` so one path resolves on every host.

## Quick start

```bash
# Clone the repo - the setup script auto-detects its own location
git clone git@github.com:LukaPrebil/harness-config.git
cd harness-config

# Report drift without changing anything
bash scripts/setup-hosts.sh --check

# Create only missing links and safe Codex config defaults; refuse conflicts
bash scripts/setup-hosts.sh --apply

# After reviewing conflicts, move them to timestamped backups and link them
bash scripts/setup-hosts.sh --apply --adopt

# Strip ephemeral state Claude Code and Pi write to settings.json at runtime
git config filter.strip-ephemeral-state.clean 'jq "del(.feedbackSurveyState, .lastChangelogVersion, .autoMode.environment, .extensionChangelogVersions) | if .autoMode == {} then del(.autoMode) else . end" 2>/dev/null || cat'
git config filter.strip-ephemeral-state.smudge cat
```

The filter is per-clone, so a checkout that skips those two commands will commit whatever the host wrote at runtime, including the `autoMode` environment inventory. `scripts/config-integrity.sh` fails the build when that reaches a commit, or when a clone's configured filter is stale, and prints the two commands to fix it.

`--check` is read-only and exits nonzero when drift exists. `--apply` never replaces a real path or wrong symlink. `--adopt` is the only replacement mode, and it moves every conflict to an adjacent `<path>.bak.<timestamp>` backup instead of deleting it. The existing `scripts/setup-symlinks.sh` command remains a Claude-only compatibility wrapper.

### Machine host scope

A machine that does not use every default dir records its own scope in `~/.agents/hosts.env`, sourced by the bootstrap when present. Entries use the `:=` form, so a real environment variable still wins:

```sh
: "${CLAUDE_CONFIG_DIRS:=$HOME/.claude}"
: "${PI_CONFIG_DIRS:=$HOME/.pi/agent}"
: "${HARNESS_SKIP_HOSTS:=codex}"
```

`HARNESS_SKIP_HOSTS` applies only under `--host all`; an explicit `--host codex` always runs. `AGENT_HOSTS_ENV` relocates the file.

Without this, an argument-free `--check` re-derives the two-dir defaults and reports permanent drift on dirs the machine never adopted. That matters because the `drift-check` extension calls the script with no arguments and no environment, so the scope has to be a recorded fact rather than a shell prefix someone remembers to type.

This repo is a fork of [`domengabrovsek/agent-config`](https://github.com/domengabrovsek/agent-config) carrying the multi-harness direction. `main` is the live personal config; the `upstream-main` branch mirrors upstream, upstream-bound PR branches cut from it, and upstream work rebases into `main` periodically. See [ADR 0010](docs/adr/0010-fork-lineage-with-personal-main-and-upstream-mirror.md).

For Codex, the bootstrap adds the shared-instruction fallback and a built-in TUI status line only when each setting is absent. It preserves an existing custom status line.

### Claude Code

`settings.json` sets `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1`, turning on [Code Mode](https://code.claude.com/docs/en/code-mode). Claude then runs tool calls from JavaScript in the `REPL` tool, mirroring Pi's codemode. Calls inside the code still pass through the deny rules and `PreToolUse` hooks under their usual names. Claude Code reads the variable only from user settings, so the link at `~/.claude/settings.json` carries it. Code Mode sessions resume only with the variable still set to `1`.

### Pi

Install Pi separately from the host configuration, with the [pi.dev installer](https://pi.dev). This machine runs a managed install, and [Pi install layout](docs/pi-install.md) records where it puts things.

```bash
curl -fsSL https://pi.dev/install.sh | sh
bash scripts/setup-hosts.sh --apply --host pi
```

The Pi selector links instructions, `extensions/`, `settings.json`, `models.json`, and `mcp-adapter.json` into every configured pi agent dir. `PI_CONFIG_DIRS` defaults to `~/.pi/agent` plus `~/.pi-personal/agent`; `PI_CODING_AGENT_DIR` overrides it. It links shared skills under `~/.agents/skills`. These resources apply in interactive, print, JSON, and RPC modes. See [Pi's usage documentation](https://pi.dev/docs/latest/usage).

Startup settings are per Profile: `pi/settings.work.json` and `pi/settings.personal.json` each hold the complete settings, and an agent dir whose path contains `personal` links the personal file while every other dir links the work file. Only `defaultProvider`, `defaultModel`, and `defaultThinkingLevel` differ; all other keys must stay identical across the pair, which `tests/settings-parity.test.ts` enforces by comparing the files minus the per-Profile keys.

The bootstrap does not install or upgrade Pi; updates arrive through `pi update` on the managed install. It does not manage providers, models, credentials, project trust, tools, or isolation. Pi has no built-in sandbox, so unattended work needs an external boundary. See [Pi's security guidance](https://pi.dev/docs/latest/security). Auto-compaction stays off by choice: a long session is handed off or stopped rather than silently summarized.

The `permission-gate` extension derives pi's permission policy from the deny list in the root `settings.json` (the **Derived policy**): `Read` rules become `path_read` surfaces, `Edit`/`Write` rules `path_write`, `Bash` rules command patterns, and MCP rules are enforced rather than skipped. Mechanical enforcement is the pinned [`@gotgenes/pi-permission-system`](https://pi.dev/packages/@gotgenes/pi-permission-system) package; this extension regenerates its `config.json` at every session start and announces a stale policy loudly. Only deny rules are generated - the universal fallback is `allow` - so semantics stay deny-wins and headless sessions never prompt. Rules without a translation fail in tests, not at runtime. It remains friction, not a sandbox: deliberately obfuscated commands still win, so unattended pi work still needs the external boundary above.

Two more packages complete the stack: [`pi-mcp-adapter`](https://pi.dev/packages/pi-mcp-adapter), pinned to `7.0.1`, loads Notion, Slack, and Playwright from `pi/mcp-adapter.json`, plus each project's `.mcp.json` (host-specific config discovery stays off); [`pi-intercom`](https://pi.dev/packages/pi-intercom), pinned to `0.19.0`, lets sessions message each other directly and lets delegated children escalate to their supervisor.

The adapter owns the **MCP surface**, so `-builtin:mcp` leaves pi's built-in MCP extension unloaded and keeps one owner per session. Codemode is enabled alongside the default `read`, `bash`, `edit`, and `write` tools: one `codemode` script reaches pi's own tools and, since adapter 6.0.0, every MCP tool by name (`mcp__server__tool`). The adapter's own `mcpScript` tool is gone, so a script call and a direct call now reach the same surface.

Agent delegation is provided by the [`pi-subagents`](https://pi.dev/packages/pi-subagents) package: shared personas (`agents/` tree) spawn as focused child pi sessions, background runs return control while the child keeps working, and worktree-isolated lanes come back with a managed branch. Its worktrees default to the system temp dir (`pi-parallel-*` branches; retarget with `PI_SUBAGENTS_WORKTREE_DIR`) and `worktree-prune` still sweeps them after merges. Note the shared `agents/` tree is reachable through the links, and agents can author personas into it - review `git status` after unusual runs.

`pi-subagents` 0.67.0 drops extension-provided tools from an agent's `tools` allowlist ([#2134](https://github.com/nicobailon/pi-subagents/issues/2134)). The builtin `researcher` loses its four [pi-web-access](https://pi.dev/packages/pi-web-access) tools: `web_search`, `fetch_content`, `get_search_content`, and `source_check`. [PR #2143](https://github.com/nicobailon/pi-subagents/pull/2143) fixes it on `main`, but no release contains the fix. A verified workaround overrides `researcher` with `tools: "inherit"`, `excludeTools` for shell and edit tools, and `subagentOnlyExtensions: npm:pi-web-access`. That override works, but `tools: "inherit"` also exposes ambient MCP tools to the researcher, so it stays unapplied until that trade-off is accepted. Do not substitute an `extensions` allowlist: restricting extensions to `npm:pi-web-access` disables the `pi-ollama-cloud` provider extension, and the child then fails with `Model "ollama-cloud/deepseek-v4.1-flash:medium" not found`.

Run `/reload` after installing MCP configuration. Authenticate Notion with `/mcp-auth notion` and Slack with `/mcp-auth slack`; credentials stay outside this repository. Project `.mcp.json` overrides global servers with matching names, and `.pi/mcp.json` has highest precedence. Pi does not import Claude's MCP configuration.

The pi resources themselves live in `pi/` (`settings.work.json`, `settings.personal.json`, `mcp-adapter.json`, `extensions/`) and are tracked like the claude root files. See [ADR 0009](docs/adr/0009-pi-adapter-vendored-settings-and-extensions.md) for the adapter boundary and [ADR 0010](docs/adr/0010-fork-lineage-with-personal-main-and-upstream-mirror.md) for the fork and branch model.

## Releases

Releases are manual and versioned by [semantic-release](https://semantic-release.gitbook.io/) from conventional commits - you never write a version number. Run the `Release` workflow from the Actions tab (optionally first with *dry run* checked) and, when the run contains releasable commits, it:

1. computes the semver bump since the last `v*` tag (breaking → major, `feat` → minor, `fix`/everything else → patch),
2. pushes one release commit to `main` with an updated `CHANGELOG.md` and `package.json` version, and
3. tags `vX.Y.Z` and creates the matching GitHub release with notes from those commits.

The tag is what [Pi](https://pi.dev) consumers pin:

```bash
pi install git:github.com/LukaPrebil/harness-config@v0.1.2
```

The `git:` shorthand needs the full `github.com/owner/repo` form - `git:owner/repo` resolves to an https URL without a hostname and fails.

Two consumption modes exist; use one per machine, not both:

- **Symlink-managed** (default): `scripts/setup-hosts.sh --apply` links instructions, shared skills, extensions, and settings into the host config dirs. The checkout is the source of truth and edits are live.
- **Pi package install**: pinned clone under pi's management. Never install the package on a machine that also links the same resources - the shared `~/.agents/skills` path and the package's `skills/` would load every skill twice; if you must mix, filter with the object form (for example `"skills": []`) in settings.

Releases never publish to npm. The bot release commit on `main` is the one non-human commit; see [ADR 0011](docs/adr/0011-semantic-release-on-manual-dispatch.md) and [ADR 0010](docs/adr/0010-fork-lineage-with-personal-main-and-upstream-mirror.md).

## What's inside

- **`AGENTS.md`** - concise host-neutral instructions loaded by every supported host. Claude Code has no user-level `AGENTS.md`, so the bootstrap links `~/.claude/CLAUDE.md` to it. See [ADR 0008](docs/adr/0008-share-agent-config-across-hosts.md).
- **`rules/`** - detailed standards loaded directly by Claude Code and through the `rulebook` skill by other hosts.
- **`agents/`** - Claude Code expert teammate personas. Equivalent host mechanics are deferred; routing is in [`rules/agent-routing.md`](rules/agent-routing.md).
- **`skills/`** - shared workflows such as `grill-with-docs`, `build`, `debug`, `research`, and `verify-done`.
- **`hooks/`** - Claude Code automation wired into `settings.json`; host-specific parity is deferred.
- **`mods/`** - Claude Code mods loaded through `CLAUDE_CODE_PLUGIN_DIRS`: [session-focus](mods/session-focus/README.md), [pr-fleet](mods/pr-fleet/README.md), and [alerts](mods/alerts/README.md).
- **`scripts/`** - the multi-host bootstrap, its Claude compatibility wrapper, and utilities used by hooks and skills.
- **`shims/`** - the account shims the bootstrap links into `~/bin`, so each host reads the config dir for the working directory.
- **`docs/adr/`** - Architecture Decision Records.
- **`references/`** - long-form checklists (security, testing) loaded by skills on demand.
- **`templates/`** - boilerplate for new ADRs and docs.

## More

- **Security boundaries** - the deny list and Bash restrictions live in [`settings.json`](settings.json).
- **CI** - `.github/workflows/pull-request.yml` runs markdown linting, the rule budget, the extension tests, the type check, config integrity, and every shell suite through `npm run test:shell`. A single `Gate` check aggregates them.
- **Local gate** - `npm run verify` runs the same checks as CI; `npm run verify:fast` is the pre-push subset.
