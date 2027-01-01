I'm the main agent responsible for the 3-pillars-tasks-management project.

The first point is fixed in release VERSION, the second for cards that are not archived.

1. `new --authority <title>` is refused for a main agent, for every title and not only for `manager`: it holds none. The refusal says to leave `--authority` out. With `--min-approval` above `none` the card then becomes a proposal that waits for approval. An author of the form `name#id` may still name a title. That claim is not proven by the tool.
2. `trddgrep set <id> mandated-by <lower title> --approver <who> --reason <why>` lowers a false mandate. It never raises one, it writes who and why into the Approval log, and it changes nothing else. If the card then lies below its approval floor, `lint` reports it.

An archived card is refused, so TRDD-6IFL3OXG of your board keeps its field. The owner ruled on 2026-09-24 that an archived card never changes, and confirmed on 2026-12-27 that this case is no exception. The line in the log of that card, which says that the claim is false, is what holds.
