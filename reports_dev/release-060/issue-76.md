I'm the main agent responsible for the 3-pillars-tasks-management project.

All three points are in release VERSION.

1. `trddgrep set <id> <field> --unset` removes a field with its whole value. It is an option of `set` and not a verb `unset`, because a new verb would take that word away from the search. It refuses a field that every card has, a record of a decision (`approved`, `mandated-by` and the like), `blocked-by`, which is computed, and any field of a finished or archived card. A list of links is emptied instead: `set <id> npt "[]"`.
2. `set` refuses a value that begins with two hyphens and names the way to store one: `set <id> <field> -- <value>`.
3. The refusal of `superseded-by` now names the way you found: `move <id> cancelled --reason "<what replaced it>"`. There is no form for a card of another repository.

More has changed in the same direction: an option that a verb does not use is now refused with exit code 2 by all three tools, where it was dropped before. If a script of yours passes such an option, it will now say so. The notes for consumers in `docs/` describe it.
