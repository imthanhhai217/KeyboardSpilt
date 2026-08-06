---
name: maw-workflow
description: MAW (Minimal AI Workflow) — CLARIFY -> THINK -> DO -> DONE task workflow, phase gates, user flags, and cross-session STATE tracking. Read for any non-trivial task before writing code.
---

# Workflow: MAW (Minimal AI Workflow)

Every non-trivial task goes through **CLARIFY → THINK → DO → DONE**.

```
Phase 0: CLARIFY  → Classify the task (Clear / Ambiguous / Complex)
                    ⛔ GATE: Ambiguous → ask up to 3 questions, wait for a reply before continuing

Phase 1: THINK    → Output a Plan block (task, type, files, approach, risks)
                    ⛔ GATE: no code before there's a Plan

Phase 2: DO       → Code → Review (ely-review) → QA (ely-qa)
                    ⛔ GATE: review HIGH=0 + QA HIGH=0 before moving to Phase 3

Phase 3: DONE     → DoD checklist → commit → write task-history
```

## User flags
Append to the end of a request to control behavior:

| Flag | Action |
|------|--------|
| _(none)_ | defaults to `--auto` |
| `--auto` | auto-classify the tier |
| `--simple` | skip Phase 0, go straight to Plan |
| `--deep` | run the `full_analyze` skill before planning |
| `--skip-qa` | skip QA (only for `docs`/`chore`) |

> Example: `fix button color --simple` · `refactor auth module --deep`

## Phase 0 — CLARIFY tiers

| Tier | When | Action |
|------|------|--------|
| **Clear** | Outcome, scope, files all known | Skip Phase 0, go to Phase 1 |
| **Ambiguous** | Intent or scope unclear | Ask up to 3 domain-relevant questions, wait for a reply |
| **Complex** | Multiple modules, unknown root cause, architectural impact | Read `.claude/context/CODEBASE.md` → run the `analyze` skill (`analyze_lite` by default, `full_analyze` for `--deep`) |

⛔ **Default is Ambiguous.** Only choose Clear when ALL THREE hold: (1) the outcome is clear, (2) scope/files are specifically stated, (3) no conflicting edge cases. When in doubt → ask, then end the turn and wait for the reply — never ask and keep working in the same turn.

## Phase 1 — THINK

Required output before writing any code:

```
## Plan
- Task: [summary]
- Type: feat | fix | docs | refactor | chore
- Files: [list of files to change]
- Approach: [1-3 sentences]
- Risks: [ambiguous points / "none"]
```

## Phase 2 — DO

1. Write code per the Plan, respecting the Critical Guidelines in CLAUDE.md.
2. Run `flutter analyze` and `dart lib/tool/verify_convension.dart --all` (hard gate).
3. Run `flutter test` → all PASS (including regression).
4. `git diff --name-only` → no unintended files. If the diff is empty → skip review/QA, go to Phase 3 noting "No changes detected".
5. **Review** (max 3 rounds): spawn the `ely-review` subagent with a self-contained prompt — task, files, diff, test result. Fix all HIGH findings before continuing.
6. **QA** (max 3 rounds, skip if `--skip-qa` and type is `docs`/`chore`): spawn the `ely-qa` subagent with task, files, test result, expected behavior from the Plan block.
7. ⛔ GATE: tests PASS + review HIGH=0 + QA HIGH=0 before Phase 3.

## Phase 3 — DONE

1. Read the `vcs/commit-prep` skill and commit in that format (`type(scope): desc`). One task = one commit.
2. If `【Needs human confirmation】` applies, ask the user first and wait before committing.
3. After committing, output the DoD summary:
   ```
   ## DoD
   - [x] Tests: ___
   - [x] Review: ___
   - [x] QA: ___
   - [x] No unintended file changes
   - [ ] 【Needs human confirmation】: ___   ← only if applicable
   ```

## Escalation
```
⚠️ ESCALATE
- Reason: [...]
- Tried: [...]
- Need human: [decision needed]
```

---

## STATE tracking

`.claude/STATE.md` is the cross-session state file — overwrite the entire file after each phase (no patching):

```markdown
### task-20260731-1
task: "description"
phase: THINK_DONE | IN_REVIEW | IN_QA
type: feat | fix | docs | refactor | chore
plan: "1-line summary"
files: "file1, file2"
review: 1/3
```

At the start of each task, read `.claude/STATE.md`:
- No file / no active task → proceed normally
- A task with `phase != DONE` found → ask: "Task [task] đang dở. Tiếp tục hay bắt đầu task mới?"
- ≥ 3 active tasks → warn, require closing old tasks first

On DONE: remove the task from STATE, append to `.claude/logs/task-history.md`:
```
- task-20260731-1: description → DONE 2026-07-31 | type: feat | files: ... | review: 1 | note: "..."
```

If writing STATE fails: fall back to single-session mode, skip further STATE writes, note "STATE unavailable" in the DONE output.
