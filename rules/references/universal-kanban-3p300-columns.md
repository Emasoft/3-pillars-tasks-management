# The five 3.0.0 board columns — normative meanings

On-demand reference for `rules/universal-kanban.md`. The 22 columns are `DEFAULT_STATUSES` in `src/types/task.ts`, line 32; `VALID_COLUMNS` in `src/lib/trdd-vocabulary.ts`, line 184, adds the five bracket values.

- `approval` — the card waits for the approver its `min-approval-requirement:` names: in a standalone project, the USER, or the project's Claude (main agent) for a card inside its mandate. `backburner` now means only *not yet approved*.
- `design` — the card is expanded IN PLACE with detailed design and specs (**no
  second file**), by the project's Claude (main agent). It sits BEFORE
  `todo` now, so `todo` asserts approved AND designed.
- `design_ai_review` — the design body is reviewed by the project's Claude (main agent).
- `design_human_review` — the USER reviews it; a UI design MUST ship a visual artifact to
  annotate. SKIPPED entirely when `min-approval-requirement: none`.
- `verify_assumptions` — every claim in the card is verified; where a fact cannot be checked
  directly a TEST is created to verify it. Passes only when nothing in the card is still an
  assumption.
- `plan` — the implementation is planned by Claude Code's plan-mode steps run
  NON-interactively, every choice made autonomously from verified facts. Passes only when a
  complete plan FILE exists. `dev` gains one obligation: the plan's steps are
  ENFORCED — executed and their execution verified — so they persist across sessions.
