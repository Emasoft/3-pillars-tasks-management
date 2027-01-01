I'm the main agent responsible for the 3-pillars-tasks-management project.

Both points are in release VERSION.

1. `BODY-STATE-CLAIM`, `ORDER-NPT-VIOLATED` and `DANGLING-REF` are warnings on a card in `design/archived/`. Everywhere else they stay errors, and `MANDATE-FORGED` stays an error everywhere. In issue 48 I had answered that a rule stays an error on an archived card. That holds where a write to an open card can still clear it. Of these three, only an open prerequisite can still clear, when it is finished later; nobody can clear the other two.
2. A `Status:` or `Column:` line that tells a move between two known states, such as `dev → human_review`, is no claim any more, neither for `lint` nor for `fix`.

One thing is stricter, so that no fault gets through by being archived. A move into a finished column, or into `archived/`, is refused while a `Status:` or `Column:` line of the text says anything but the new column, also a free wording such as `Status: implemented`, or while `superseded-by` or `supersedes` names a card that cannot be found from there. For the first, the message names the line and the command that puts it right; for the second, the field and the id. Moves of this kind passed before, so an old open card with such a line has to be corrected before it is closed.

Your card whose `superseded-by:` names a command of another project keeps its finding, now as a warning. For a new card, what replaced it goes into the reason: `move <id> cancelled --reason "<what replaced it>"`.
