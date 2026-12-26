# The five 3.0.0 board columns — normative meanings

On-demand reference for `rules/universal-kanban.md`, the rule that owns the column vocabulary: it lists the 22 columns and the 27 legal values.

- `approval` — the card waits for the approver its `min-approval-requirement:` names: in a standalone project, the USER, or the project's Claude (main agent) for a card inside its mandate. `backburner` now means only *not yet approved*.
- `design` — the TRDD is expanded IN PLACE with detailed design and specs (**no
  second file**). An expert agent of the TRDD's domain writes it, or the project's Claude (main agent)
  where there is no such expert, after Haiku subagents have researched what it depends on
  (`trdd-design-tasks.md` step 20). It sits BEFORE
  `todo` now, so `todo` asserts approved AND designed.
- `design_ai_review` — another expert agent reviews the design body, never the author; where no
  expert is available the project's Claude (main agent) reviews it (`trdd-design-tasks.md` step 20).
- `design_human_review` — the USER reviews it; a UI design MUST ship a visual artifact to
  annotate. SKIPPED entirely when `min-approval-requirement: none`.
- `verify_assumptions` — every claim in the card is verified; where a fact cannot be checked
  directly a TEST is created to verify it. Passes only when nothing in the card is still an
  assumption.
- `plan` — the implementation is planned by Claude Code's plan-mode steps run
  NON-interactively, every choice made autonomously from verified facts. An expert agent writes the
  plan, or the project's Claude (main agent) where there is none, after Haiku subagents have
  researched what it depends on, and another expert agent reviews it, or the main agent where no
  expert is available (`trdd-design-tasks.md` step 20). Passes only when a
  complete plan FILE exists and that review is done. `dev` gains one obligation: the plan's steps are
  ENFORCED — executed and their execution verified — so they persist across sessions.
