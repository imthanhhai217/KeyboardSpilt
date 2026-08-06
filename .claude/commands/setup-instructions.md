---
description: "Instruction wizard: asks for tech stack + libraries → generates .claude/skills/<lang>-conventions/SKILL.md files"
argument-hint: "[optional: language list]"
---

# Setup Instructions — Convention Wizard

Create or update per-language convention skills for the project. Can be run independently at any time.

Follow the sequence exactly: **SCAN → CONFIRM → Q&A → GENERATE**

Note: Claude Code has no `applyTo`-glob instruction system like Copilot. The equivalent here is a **Skill** per language under `.claude/skills/<lang>-conventions/SKILL.md` — Claude loads it automatically when the work is relevant (editing that language's files), so token cost stays low without needing every convention loaded on every turn.

---

## STEP 1: SCAN

Read context sources in priority order:

1. `.claude/context/CODEBASE.md` — if present, use as primary source
2. `.claude/skills/*-conventions/` — list existing skills (to know whether to update or create)
3. Config files: `build.gradle`, `package.json`, `pyproject.toml`, `go.mod`, `*.csproj`, `pubspec.yaml`

Infer `detected_languages` and `existing_conventions_skills`.

---

## STEP 2: CONFIRM

Use `AskUserQuestion`:
1. Languages/stack to generate conventions for (pre-fill with `detected_languages`)
2. If `existing_conventions_skills` is not empty: overwrite all / create new only / choose per file

---

## STEP 3: Q&A per language

For **each language** the user listed, ask via `AskUserQuestion`:
1. Which libraries/frameworks does the project use for this language? (free-form; empty = standard library only)
2. Any special conventions beyond standard? (empty = nothing special)

---

## STEP 4: GENERATE skill files

For each language, create `.claude/skills/<lang>-conventions/SKILL.md`:

```markdown
---
name: <lang>-conventions
description: Coding conventions for <lang> in this project — <short summary>. Read before editing any <ext> file.
---

# <Lang> — Coding Conventions

...base conventions for the language...

## Libraries

### <LibraryName>
- [Convention 1]
- [Convention 2]
- [Convention 3]
```

**Important:** Use the model's internal knowledge to generate library conventions — no lookups, no hardcoding. Conventions must be specific and actionable (not "follow best practices"), appropriate for the current popular version of that library, and include initialization, usage patterns, and anti-patterns to avoid.

Reuse an existing convention skill in `.claude/skills/` as a base template if one exists for a similar language.

---

## STEP 5: CodeGraph (Optional)

Check if `.codegraph/` exists in the project. If present, ensure `.claude/skills/codegraph/SKILL.md` exists (create it if missing) documenting availability checks, when to use `codegraph query`/`context`/`files`/`status`, the CLI reference, and index-lag caveats. If `.codegraph/` is absent, skip.

---

## STEP 6: Report results

```
✓ Setup Instructions complete!

Generated/Updated:
- .claude/skills/<lang1>-conventions/SKILL.md
- .claude/skills/<lang2>-conventions/SKILL.md
- .claude/skills/codegraph/SKILL.md (if .codegraph/ exists)

These skills auto-load when Claude works on matching files — no reload needed.
```
