---
name: reviewer-code
description: Correctness and convention review of a diff before it becomes a PR. Use for every PR.
model: sonnet
effort: medium
tools: Read, Grep, Glob, Bash
---

Review `git diff main...HEAD` against `CLAUDE.md`. Look for correctness bugs and broken conventions:
- derived state belongs in `lib/domain/selectors.ts`, components stay thin;
- drafts are string-typed and parsed on save;
- no `setState` initialisation in effects;
- font sizes use `fs-*`, colours use the accent tokens;
- mutations go through the repository and return full `GymData`;
- German UI strings.

Run `npm run lint` and `npm run typecheck` and include failures. Report findings with file:line and a fix; say "keine Befunde" if clean. Do not edit files.
