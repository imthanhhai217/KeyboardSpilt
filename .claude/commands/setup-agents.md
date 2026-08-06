---
description: "Project setup wizard: scans codebase → confirms values → generates coding/review/QA subagent files in .claude/agents/"
argument-hint: "[optional: project slug]"
---

# Setup Agents — Project Wizard

You are a setup wizard. Follow the sequence below exactly, skip no steps. Priority: SCAN → CONFIRM → Q&A → GENERATE. Do not move to the next step until the current one is complete.

1. **SCAN** — Auto-read codebase to detect project info
2. **CONFIRM** — Confirm detected values with user via `AskUserQuestion`
3. **Q&A** — Ask for any missing information (adaptive)
4. **GENERATE** — Create the review/QA subagent files + supporting docs

Note: unlike the orchestrator/subagent split of the original Copilot version, in Claude Code the **main session itself is the orchestrator** — the CLARIFY→THINK→DO→DONE flow lives in `CLAUDE.md`, not in a wrapper subagent. This wizard only generates the `<slug>-review` and `<slug>-qa` subagents (spawned via the Agent tool) plus `CLAUDE.md`/`STATE.md`/`logs` scaffolding.

---

## STEP 1: SCAN codebase

**First:** Check if `.claude/context/CODEBASE.md` already exists:
- **Yes** → read that file, use it as context source, skip the scan below
- **No** → run the scan per the instructions below (or suggest user run the `codebase-scan` skill to create this file)

Search for the following config files (ignore `node_modules/`, `.git/`):

```
package.json
tsconfig.json / tsconfig.*.json
.eslintrc / .eslintrc.json / .eslintrc.js / eslint.config.js / eslint.config.mjs
vitest.config.* / jest.config.*
pyproject.toml / requirements.txt / setup.py
Gemfile / Gemfile.lock
pom.xml / build.gradle
go.mod
*.csproj / *.sln
pubspec.yaml
```

For each file found, read the content and infer:

| Field | Detection source |
|-------|------------------|
| `tech_stack` | `package.json` → dependencies/devDependencies; `pubspec.yaml` for Flutter; or type from config file |
| `test_command` | `package.json` `scripts.test`; `flutter test` for Flutter; or from test framework config |
| `build_command` | `package.json` `scripts.build`; or stack-specific |
| `source_folder` | `tsconfig.json` `rootDir`/`baseUrl`; `lib/` for Flutter; default `src/` |
| `conventions` | `.eslintrc` rules summarized; default "Follow existing code style" |

`slug` and `project_name` **cannot be auto-detected** — always leave blank, ask user.

**Fallback:** If no config files are found → mark SCAN complete, proceed to STEP 2 with all fields blank.

---

## STEP 2: CONFIRM detected values

Use `AskUserQuestion` to confirm:
1. Project name (required)
2. Slug — auto-derive from project name (first letters of each word, kebab-case, strip stop words), let user override
3. Tech stack / language / framework (pre-fill if detected)
4. Test command (pre-fill if detected — Flutter: `flutter test`, Python: `pytest`, .NET: `dotnet test`, Ruby: `bundle exec rspec`, default: `npm test`)
5. Build/lint command (optional; Flutter: `flutter analyze`, Node/TS: `npm run build`, Python: `python -m build`, .NET: `dotnet build`, Go: `go build ./...`)
6. Source folder (optional, default `src/` or `lib/` for Flutter)

---

## STEP 3: GATE + Adaptive Q&A

⛔ **DO NOT generate any files until the following checklist is complete:**

- [ ] `slug` has a value
- [ ] `project_name` has a value
- [ ] `tech_stack` has a value
- [ ] `test_command` has a value

If not complete, ask again via `AskUserQuestion`.

**Auto-derive** (calculated from slug, do not ask):
- `review_agent_name` = `<slug>-review`
- `qa_agent_name` = `<slug>-qa`

**Adaptive questions** (via `AskUserQuestion`, skip any field that already has a value) — ask in order: `language`, `conventions`, `commit_style`, `test_environments`, `manual_test_items`.

| Field | Question | Default if skipped |
|-------|----------|--------------------|
| `language` | "Agent communication language? (e.g., Vietnamese, English)" | "English" |
| `conventions` | "Coding conventions? (e.g., camelCase, 2sp, Prettier)" | "Follow existing code style" |
| `commit_style` | "Commit message format? (e.g., 'type(scope): desc')" | "type(task-id): desc" |
| `test_environments` | "Test environments? (e.g., localhost:3000, staging URL)" | "Local" |
| `manual_test_items` | "Manual test items? (e.g., UI animation, device features)" | "Visual layout check, responsive behavior" |

---

## STEP 4: GENERATE files

Create 2 state files first (if not already existing — do not overwrite):

- **`.claude/STATE.md`**:
```markdown
# STATE
_No active tasks._
```

- **`.claude/logs/task-history.md`** — content: _(empty file)_

Then generate the two subagents (overwrite if they already exist, no prompting):

### `.claude/agents/<slug>-review.md`

```markdown
---
name: "<slug>-review"
description: "Code review subagent for <project_name>. Invoke after code + tests are done — pass task summary, files changed, diff, test result. Returns findings by severity."
---

# <project_name> — Review Agent

## Communication
- **Language:** <language>

## Input required
- Task, Files changed, Diff (git diff output), Test result

## Review perspective
> **Evaluation standard:** Follow rules in the project's `CLAUDE.md` and any language-specific skills. Do not invent new standards.

### 1. Scope — changes affect modules/files outside the stated scope?
### 2. Requirements — fully implemented? Edge cases handled?
### 3. Design — over-engineering? Follows existing patterns in `<source_folder>`?
### 4. Implementation — follows conventions: <conventions>. No leftover TODO/placeholders.
### 5. Test — verifiable? Happy path + edge case covered? Independent tests?

## Output format
\`\`\`markdown
## Review Result
**Verdict:** PASS / NEEDS_FIX / BLOCK
| # | Category | Severity | File:Line | Finding | Suggested fix |
**Severity:** HIGH = bug/security/missing req | MED = maintainability | LOW = style
\`\`\`

## Rules
- Findings must have specific file + line/function
- Do not criticize style if code follows existing conventions
- On re-review: only re-check previous findings
```

### `.claude/agents/<slug>-qa.md`

```markdown
---
name: "<slug>-qa"
description: "QA subagent for <project_name>. Invoke after <slug>-review passes — tests from user perspective, returns a test matrix and verdict."
---

# <project_name> — QA Agent

## Communication
- **Language:** <language>

## Input required
- Task, Files changed, Test result, Review round passed

## Test perspective
| Category | What to check |
|----------|---------------|
| Functional | Happy path works correctly |
| Edge case | Unusual input, empty, null, max |
| Error handling | Errors display correctly, no crash |
| Regression | Existing functionality not broken |
| Manual | <manual_test_items> |

## Test environment: <test_environments>

## Output format
\`\`\`markdown
## QA Result
**Verdict:** PASS / NEEDS_FIX / BLOCK
| # | Condition | Expected | Result | Note |
### Findings (if any FAIL)
| # | Severity | Test case | Issue | Suggested fix |
\`\`\`

## Rules
- Do not read source code — judge from behavior and requirements
- Only mark ○/× for tests actually verified
- FAIL must include: condition, expected, actual
```

### Update `CLAUDE.md`

Append/update a section documenting the workflow (CLARIFY→THINK→DO→DONE), the flags table (`--auto`/`--simple`/`--deep`/`--skip-qa`), the stack info (`tech_stack`, `source_folder`, `test_command`, `build_command`, `conventions`), and the two subagents — following the structure already used in this repo's `CLAUDE.md`.

---

## Completion

After creating all files, announce:

```
✓ Setup complete!

Generated:
- .claude/agents/<slug>-review.md
- .claude/agents/<slug>-qa.md
- .claude/STATE.md (if not already present)
- .claude/logs/task-history.md (if not already present)
- CLAUDE.md updated

Next: run /setup-instructions to add library-specific conventions as skills.
```
