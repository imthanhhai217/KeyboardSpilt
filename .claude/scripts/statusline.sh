#!/usr/bin/env bash
# Custom Claude Code status line — mirrors Copilot's "editing <file>" indicator.
# Reads the JSON payload Claude Code feeds statusLine on stdin, plus the
# current-edit-file state written by the PreToolUse Edit|Write hook.
input=$(cat)
cwd=$(echo "$input" | jq -r '.workspace.current_dir // .cwd // "."')
model=$(echo "$input" | jq -r '.model.display_name // .model.id // "Claude"')
branch=$(git -C "$cwd" branch --show-current 2>/dev/null)
statefile="$cwd/.claude/.current-edit-file"

file=""
if [ -f "$statefile" ]; then
  full=$(cat "$statefile" 2>/dev/null)
  if [ -n "$full" ]; then
    file="${full#"$cwd"/}"
  fi
fi

line="[$model]"
[ -n "$branch" ] && line="$line ($branch)"
[ -n "$file" ] && line="$line ✏️ $file"
echo "$line"
