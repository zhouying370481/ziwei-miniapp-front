---
name: agents
description: Universal bridge to ALL skills in .agents/skills/. Use agents:<name> or agent-skills:<name> to invoke any installed agent skill without manual registration
---
# Agent Skills — Universal Bridge

This skill auto-discovers and invokes ANY skill installed in `.agents/skills/`.

## How it works

1. You receive the invocation with `arguments` containing the skill name (e.g. "brainstorming" or "superpowers:brainstorming")
2. Parse the skill name from arguments
3. Look up the SKILL.md in `.agents/skills/` using this priority:
   - Exact match: `.agents/skills/<name>/SKILL.md`
   - Sub-skill: `.agents/skills/<package>/skills/<name>/SKILL.md`
   - Deep sub-skill: if name contains `:`, split on `:` and look up `<package>/skills/<sub>/SKILL.md`
4. Read the SKILL.md and follow its instructions

## Skill Discovery Map

Built at runtime. Read `.agents/skills/` to find all available skills.

## Usage

- `agents:brainstorming` → reads `.agents/skills/superpowers/skills/brainstorming/SKILL.md`
- `agents:design-taste-frontend` → reads `.agents/skills/design-taste-frontend/SKILL.md`
- `agents:karpathy-guidelines` → reads `.agents/skills/andrej-karpathy-skills/skills/karpathy-guidelines/SKILL.md`
- `agents:brandkit` → reads `.agents/skills/brandkit/SKILL.md`
