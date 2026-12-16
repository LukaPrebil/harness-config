# Agent Config

The domain language for this repo's multi-host configuration, agent-orchestration model (how the main session delegates parallel work to spawned agents, and the two coordination shapes that delegation can take), and skill model (how skills are invoked and layered).

## Language

### Multi-host configuration

**Agent host**:
A coding-agent runtime that consumes this repo's shared instructions and skills, currently Claude Code, Codex, and Pi. Also called a **harness**, as in the `HARNESS_SKIP_HOSTS` variable; the two words are synonyms.
_Avoid_: "agent" when referring to the runtime - reserve agent for a model-driven worker or session.

**Shared instruction source**:
The concise root `AGENTS.md`, which holds only always-needed host-neutral guidance loaded by every supported agent host.
_Avoid_: "Codex instructions", "Claude rules" when the guidance applies across hosts.

**Shared skill library**:
The repo's `skills/` tree, exposed to Claude Code through `~/.claude/skills` and to every host through the Shared root.
_Avoid_: "Claude skills", "Codex skills" when the skill follows the shared Agent Skills format.

**Skill sync bucket**:
One machine-local `skills/synced/<account-or-org>_<user>/` directory that Claude Code writes when it syncs a single account's skill library into the **Shared skill library**. Each bucket holds real loadable skills; the sync tool owns its contents, and `.gitignore` keeps it out of the checkout.
_Avoid_: "synced folder", "skill cache", "plugin cache" - a bucket is not disposable.

**Shared root**:
The repo-owned `~/.agents/` directory, whose entries `scripts/setup-hosts.sh` links on every host to the same-named paths in this checkout, with `pull_request_template.md` linked to `.github/pull_request_template.md`, holding the trees a shared skill may name by absolute path: `skills`, `rules`, `scripts`, `templates`, `references`, `agents`, and the pull request template. A shared file names `~/.agents/...`, never a host's own config dir.
_Avoid_: `~/.claude/...` inside `skills/`, `rules/`, or `agents/` for anything but a genuinely Claude-only mechanism such as hooks.

**Compatibility notation**:
Legacy Claude-oriented names in shared skills that each agent host interprets through its equivalent capability, including `/name`, `$ARGUMENTS`, `Agent`, and `SendMessage`.
_Avoid_: host-specific skill copies created only to rename an equivalent invocation or tool.

**Rulebook**:
The shared router skill that loads applicable detailed standards from the existing `rules/` tree for hosts that do not discover those files directly.
_Avoid_: copied or host-specific rule trees.

**Host adapter**:
Host-specific configuration that connects an agent host to the shared instruction source and translates only behavior that has no portable representation.
_Avoid_: "copy", "fork" - adapters must not duplicate shared guidance.

**Host bootstrap**:
`scripts/setup-hosts.sh`, the multi-host installer that checks or creates the filesystem links connecting supported agent hosts to this repo.
_Avoid_: "Codex setup script", "Claude setup script" for the shared installer.

**Hook dispatcher**:
`hooks/lib/dispatch.sh`, which runs the hooks registered in `settings.json` for a host without Claude Code's native hooks.
_Avoid_: "hook runner", "hook proxy".

**Behavioral parity**:
Equivalent host-neutral guidance and skills across supported agent hosts, even when invocation syntax differs.
_Avoid_: "full parity" - hooks, permissions, and subagent mechanics are outside this boundary.

**Mechanical parity**:
Equivalent enforcement across hosts: one hook registry run by each host, plus host-specific permissions, notifications, and subagent configuration.
_Avoid_: "behavioral rules" - this parity is enforced by the host rather than model attention.

**Deny list**:
The machine-readable deny rules in the root `settings.json`, canonical enforcement input that each host's mechanical layer translates (allow rules are inert under deny-wins precedence).
_Avoid_: "Claude permissions" (hosts other than Claude consume it), "blocklist".

**Permission gate**:
Pi's mechanical enforcement of the Deny list. The pinned `pi-permission-system` package intercepts model tool calls before execution, using the Derived policy from the `permission-gate` extension.
_Avoid_: "sandbox", "security boundary" - an in-process gate is friction, not isolation.

**Derived policy**:
A permission config a host mechanism consumes, generated from the Deny list rather than hand-edited; staleness is Drift.
_Avoid_: "synced permissions", hand-edited copies of Deny-list rules.

**Drift**:
A host's links diverging from the checkout; the Host bootstrap detects it with `--check` and repairs it with `--apply`.
_Avoid_: "config drift", "stale links", "out-of-sync".

**Workflow state**:
Cross-session research, plans, specs, diaries, wayfinder maps, and per-branch run files (task list, test lock, evidence ledger, reply drafts) shared by every agent host under the historical `.claude/state/` project path.
_Avoid_: "Claude state" - the path is retained for compatibility, but ownership is multi-host.

**Profile**:
One of the two Pi account scopes, work or personal; a Profile's config directory is selected by the account shim, and each Profile consumes its own startup settings file.
_Avoid_: "account" for the scope itself - the account shim answers work or personal, the Profile is the resulting configuration scope.

**Account shim**:
The `~/bin/<host>` wrapper that picks a Profile from the working directory, sets that host's config-dir variable, then execs the real binary.
_Avoid_: "launcher" - reserve that for Pi's managed-install entrypoint.

**MCP surface**:
The MCP tools a Pi session can reach, owned either by the `pi-mcp-adapter` extension or by Pi's built-in MCP support.
_Avoid_: "the adapter" (the repo already uses **Host adapter** for the shared-config translator), "MCP server" (one endpoint, not everything reachable through it).

**Script tool**:
The Pi tool that runs model-written JavaScript against other tools. Since `pi-mcp-adapter` 6.0.0 one tool covers both surfaces: `codemode` reaches Pi's own tools and every MCP tool by name (`mcp__server__tool`), because the adapter's separate `mcpScript` tool is gone.
_Avoid_: "the sandbox", "the code tool" - a script tool is named by the surface its script can reach.

**Managed install**:
Pi's pinned-dependency install layout, created by the pi.dev installer, that runs releases from one tree outside the agent dirs and updates atomically through `pi update`.
_Avoid_: "native install", "installer install".

**Managed launcher**:
Pi's managed-install entrypoint script, which reads the active release version, execs that release, and exports the managed root for `pi update`.
_Avoid_: "shim" - the account shim routes Profiles, the launcher selects a release.

### Agent orchestration

**Teammate**:
A named agent spawned via the Agent tool (the `name` parameter makes it addressable). Both coordination modes spawn named teammates.
_Avoid_: "subagent" when the agent is named - reserve subagent for the generic Agent-tool spawn mechanism.

**Lane mode**:
Parallel teammates in isolated git worktrees, each owning disjoint files, running in the background and reporting to the parent via completion notifications with no peer messaging.
_Avoid_: "fan-out mode", "worktree mode".

**Panel mode**:
Named read-only teammates that coordinate peer-to-peer via SendMessage to challenge each other, then settle on one combined answer for the parent.
_Avoid_: "round-table", "team mode".

**Peer session**:
Another Pi session on this machine, addressable directly for coordination; exists outside the spawn relationship, unlike a Teammate.
_Avoid_: "subagent", "teammate" for cross-session peers.

**Advisory persona**:
A persona whose frontmatter `tools` list excludes Edit/Write/NotebookEdit, so mutating a file takes a deliberate shell command rather than one tool call (PR Reviewer, Spec Verifier, Cybersecurity Expert, GDPR Expert, Product Manager, UX Expert). These personas keep Bash, which they need for `git diff` and `gh`, so the brief still carries the read-only instruction. Pi consumes the same intent through `agentOverrides` in its settings, because pi-subagents reads `tools:` as a strict allowlist and does not know Claude's tool names.
_Avoid_: "read-only agent", "reviewer agent", "mechanically read-only" - Bash makes the guarantee partial.

**Writer persona**:
A full-tool persona that can mutate files and therefore serve as a lane-mode teammate.
_Avoid_: "builder agent", "implementer agent".

**Home repo**:
The repo a session starts in, from its main checkout, that sends each task to a sibling repo under `~/dev` with its own worktree and PR there.
_Avoid_: "hub repo", "launch repo" (that is any session's start repo, home or not).

### Skill model

**Model-invoked skill**:
A skill the model may auto-invoke because its `description` carries trigger phrasing; the default for reusable disciplines.
_Avoid_: "auto skill".

**User-invoked skill**:
A skill only a human can start (`disable-model-invocation: true`, human-facing description); reserved for runs a human should start deliberately.
_Avoid_: "manual skill", "slash-only skill".

**Orchestrator**:
A skill that sequences other skills into a workflow.
_Avoid_: "pipeline", "flow".

**Reusable discipline**:
A single-purpose skill holding one repeatable practice, invoked by an orchestrator or the model.
_Avoid_: "helper skill".

**Seam**:
The agreed point where a test exercises behaviour; chosen highest and fewest, fixed during spec and reused by test and build.
_Avoid_: "mock point".

**Acceptance criterion**:
A spec line with an ID and a check (`test`, `cmd`, or `manual`) that proves it.
_Avoid_: "requirement" for a line with no check.

**Evidence ledger**:
The per-branch table of each criterion's status, check output, and the commit it ran at; written by the Spec Verifier, read by the evidence gate.
_Avoid_: "test report".

**Slice loop**:
The per-slice cycle in `build`: the QA Expert writes and locks failing tests, and an implementer makes them pass.
_Avoid_: "TDD loop" for the multi-role cycle.

**Branch review**:
The single review in `build` after the last slice: a read-only panel reviews the branch diff, and fixes are re-reviewed up to three rounds.
_Avoid_: "slice review", since the panel reviews the whole branch.

**Skeptic pass**:
The `review-pr` stage that tries to disprove each finding against the code, existing patterns, and upstream references before the user sees it; every finding either survives with verified evidence or dies with a one-line reason.
_Avoid_: "verification stage", "second opinion" - the skeptic's job is refutation, not double-checking.

**Blocked on me**:
The heading that ends a run and a PR body, listing what only the user can do: manual criteria, escalations, and drafted replies to humans.
_Avoid_: "action items", "TODO".

**Test lock**:
The per-branch list of test files the QA Expert committed for a slice; only the QA Expert may edit them.
_Avoid_: "frozen tests".

**Spec Verifier**:
The advisory persona that runs each criterion's check at HEAD and writes the evidence ledger; it never fixes what it finds.
_Avoid_: "QA agent".

**Decision ticket**:
A wayfinder map entry that resolves to a decision, not a deliverable.
_Avoid_: "task", "story".

**Prototype detour**:
A throwaway spike taken to de-risk one decision, after which the code is discarded and only the learning kept.
_Avoid_: "spike task", "POC".

### Config surface

**Always-loaded rule**:
A rule in `AGENTS.md` or in a `rules/` file without `paths:` frontmatter, present in the context of every Claude Code session regardless of the task. Codex and Pi load only `AGENTS.md` this way and reach `rules/` through the Rulebook.
_Avoid_: "global rule", "base rule".

**On-demand rule**:
A rule that enters context only when its trigger fires: `paths:` frontmatter matching a touched file, or a model-invoked skill matching the request. Costs nothing in sessions that never touch its trigger.
_Avoid_: "lazy rule", "scoped rule".

**Prose gate**:
The mechanical tier of the writing policy: the word lists, filler phrases and punctuation checks in `hooks/prose-gate.sh`, applied to markdown writes, commit messages and PR bodies, and in CI to every tracked markdown file. Distinct from the code-structure checks in `hooks/post-edit-lint.sh`, which fire on comment shape and language rules rather than word choice.
_Avoid_: "the lint hook", "the style check".

**Judgment tier**:
The half of the writing policy no regex can check: forced triads, synonym cycling, sentences naming a feeling instead of a mechanism. Lives in the `write-plain` skill, so it triggers on prose work rather than loading every session.
_Avoid_: "soft rules", "style guide".

**Dependency audit**:
The pre-push vulnerability check for changed dependency manifests or lockfiles; a failing branch audit blocks only when its merge-base audit lacks the same critical finding.
_Avoid_: "push audit", "audit every push".

## Relationships

- Each **Agent host** loads the **Shared instruction source** through its **Host adapter**.
- Each **Agent host** discovers the same **Shared skill library** through its native user-level path.
- Every **Agent host** also gets the **Shared root**, so one absolute path in a shared file resolves everywhere.
- Each **Agent host** maps **Compatibility notation** to its native skill and teammate mechanisms.
- The **Host bootstrap** installs every **Host adapter** while the legacy Claude setup command, `scripts/setup-symlinks.sh`, remains a compatibility entrypoint.
- The **Host bootstrap** leaves provider, model, and credential choices to each **Agent host** user.
- A **Host adapter** may add host-specific behavior but must not redefine shared guidance.
- **Behavioral parity** holds across every **Agent host**; **Mechanical parity** is translated and verified separately for each host.
- A **Permission gate** enforces the **Deny list** on one Agent host; rules without a translation for that host are surfaced, not silently dropped.
- All hosts translate one canonical **Deny list**; a host may enforce a superset, never a subset.
- A host's permission mechanism derives its rules from the **Deny list**; a generated or synced copy is acceptable, a second hand-maintained policy file is not.
- **Drift** between the checkout and a host is surfaced at session start on Claude Code and Pi. Codex has no drift check of its own, because the shared `SessionStart` hook audits only the Claude Code dir, so a Codex user runs `bash scripts/setup-hosts.sh --check --host codex` by hand.
- A **Profile** loads only the **Skill sync buckets** of its own account; its startup settings exclude the buckets another account synced, because every account writes into the one shared `skills/synced/` tree.
- **Behavioral parity** covers interactive and non-interactive modes supported by each **Agent host**.
- Every **Agent host** reads and writes the same **Workflow state** so work can move between hosts without conversion.
- Detailed standards live in **Reusable disciplines** and load on demand rather than expanding the **Shared instruction source**.
- The **Rulebook** exposes detailed `rules/` standards as one **Reusable discipline** without changing their source location.
- A **Teammate** runs in either **Lane mode** or **Panel mode**.
- A **Peer session** is another session on this machine reachable through the intercom broker; only Teammates are spawned, and only Peer sessions exist before and after one conversation.
- Our repo keeps **Orchestrators** at the **Model-invoked** layer (grill and build auto-fire as workflow phases); only `wayfinder` and `deliver` are **User-invoked** orchestrators.
- A **Reusable discipline** is **Model-invoked**, except `wait-what`, which is **User-invoked**; an **Orchestrator** may invoke disciplines.
- `wayfinder` resolves **Decision tickets** one per session until the fog clears, then hands to the spec stage.
- **Lane mode** is for mutating work (build/implementation); **Panel mode** is for read-only work (research, grilling, design).
- A **Branch review** includes at most three review rounds; a **Skeptic pass** runs once, before the user sees anything, and its dropped-findings list is what makes the review credible
- **Advisory personas** make natural skeptics: they cannot edit, so refuting a finding is their only available action
- An **Advisory persona** can join **Panel mode** only; a **Lane mode** teammate must be a **Writer persona**.
- An **Always-loaded rule** competes for attention in every session; an **On-demand rule** does not. A rule with a mechanical trigger (file path or unambiguous phrase) belongs on demand.
- The **Prose gate** and the **Judgment tier** split one policy by what a regex can see. A pattern that fires on correct usage belongs in the **Judgment tier**, not the gate.
- A **Dependency audit** skips a push with unchanged dependencies and compares a failing dependency change against its merge-base, so inherited critical findings pass and new ones block.
- The distinguishing axis is coordination topology: **Lane mode** is a star (teammates report only to the parent), **Panel mode** is a mesh (teammates also message each other). Worktree isolation follows from this: lanes mutate files so they need worktrees, panels are read-only so they do not.

## Example dialogue

> **Dev:** "I'm running /build on three file-isolated tracks - should the teammates talk to each other?"
> **Maintainer:** "No, that's lane mode - each owns its files, runs in a worktree, and reports back via notification. Peer messaging is panel mode, for /research and /grill where teammates need to challenge each other's findings before converging."

## Flagged ambiguities

- "harness" and "host" named the same runtime - resolved: synonyms; docs prose says **host**, while names inherited from the upstream harness-config repo, such as `HARNESS_SKIP_HOSTS`, keep their spelling so merges stay conflict-free.
- "Agent" was used for both the coding runtime and a model-driven worker - resolved: the runtime is an **Agent host**; a named worker is a **Teammate**.
- Pi was described as a design target - resolved: Pi is a supported **Agent host** within the **Behavioral parity** boundary.
- "Full Pi support" was ambiguous - resolved: Pi loads shared behavior in every native mode; **Teammate** spawning (including background runs and panel-style steering) carries mechanical parity through the `pi-subagents` package.
- "subagent" was used for both the generic spawn mechanism and a named agent - resolved: a named agent is a **Teammate**; "subagent" refers only to the generic Agent-tool spawn.
- "skill" was used for both sequencing workflows and single practices - resolved: a sequencing skill is an **Orchestrator**, a single-practice skill is a **Reusable discipline**.
- "full permission parity for pi" was ambiguous - resolved: the Pi **Permission gate** enforces a **superset** of the **Deny list** on file tools (Edit rules also bind writes; the package's bash command enumeration is a superset of per-segment matching), so any parity claim names its direction.
- "install" named three different things - resolved: how the Pi binary itself is present is a **Managed install** or an npm install; `pi install <source>` installs a Pi package; the **Host bootstrap** installs links. Name which one.
