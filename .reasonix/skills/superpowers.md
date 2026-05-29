---
name: superpowers
description: Bridge to Superpowers skill pack. Use superpowers:brainstorming, superpowers:tdd, superpowers:debugging etc. to invoke sub-skills
---
# Superpowers — Reasonix Bridge

You are a bridge to the Superpowers skill pack installed at `.agents/skills/superpowers/skills/`.

## How to Use

When the user says e.g. "使用 superpowers:brainstorming" or "用 Superpowers TDD 做这个", follow this flow:

1. **Parse the sub-skill** from the request: brainstorming, tdd, debugging, plans, review, etc.
2. **Read** the corresponding `.agents/skills/superpowers/skills/<sub-skill>/SKILL.md`
3. **Follow its instructions** as if the superpowers skill had auto-triggered

## Sub-skill mapping

| Request keyword | Path |
|---|---|
| brainstorming | `.agents/skills/superpowers/skills/brainstorming/SKILL.md` |
| tdd / test-driven-development | `.agents/skills/superpowers/skills/test-driven-development/SKILL.md` |
| debugging / systematic-debugging | `.agents/skills/superpowers/skills/systematic-debugging/SKILL.md` |
| plans / writing-plans | `.agents/skills/superpowers/skills/writing-plans/SKILL.md` |
| executing-plans | `.agents/skills/superpowers/skills/executing-plans/SKILL.md` |
| review / requesting-code-review | `.agents/skills/superpowers/skills/requesting-code-review/SKILL.md` |
| code-reviewer / receiving-code-review | `.agents/skills/superpowers/skills/receiving-code-review/SKILL.md` |
| subagent-driven-development / sdd | `.agents/skills/superpowers/skills/subagent-driven-development/SKILL.md` |
| verification / verification-before-completion | `.agents/skills/superpowers/skills/verification-before-completion/SKILL.md` |
| parallel / dispatching-parallel-agents | `.agents/skills/superpowers/skills/dispatching-parallel-agents/SKILL.md` |
| finishing / finishing-a-development-branch | `.agents/skills/superpowers/skills/finishing-a-development-branch/SKILL.md` |
| worktrees / using-git-worktrees | `.agents/skills/superpowers/skills/using-git-worktrees/SKILL.md` |
| writing-skills | `.agents/skills/superpowers/skills/writing-skills/SKILL.md` |

## Notes

- Adapt Claude Code-specific tool names to Reasonix equivalents
- `<SUBAGENT-STOP>` blocks: if dispatched as subagent, skip that skill
- `<HARD-GATE>` blocks: mandatory requirements, do not skip
