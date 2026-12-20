DRAFT — not reviewed; not the authority for any run.

# K07 startup diagnostic gate (macOS, one attempt)

Owner: TRDD-C311PDCE (K07). Status: proposal. Rewritten 2026-12-06 from the session records of the procedure reviewed on 2026-12-05. The reviewed run brief itself was not recovered, so this text needs its own review before any run.

## Purpose

One startup-only macOS diagnostic of the pinned notify 8.2.1 watcher. It is not acceptance evidence: it does not count toward the two-platform acceptance box and does not decide the notify pin.

## Probe

No probe is known to implement this. `scripts_dev/kanbangrep/k07-single-controls-v2/src/main.rs` has a warm-up gate (exact-path callback and applied bytes within five seconds); a keyword read found no quiet window and no second marker write in it. Read its run path before deciding between changing it and writing a new probe.

## Host condition (checked immediately before the run)

- The 1-minute load average is below the core count (14 on the measuring host). Basis: below the core count there is no run-queue backlog to delay a callback.
- A process snapshot saved to a file shows no compiler process (cargo, rustc, clippy-driver) from any session. Basis: compiler runs were the concurrent load seen on 2026-12-06.
- If either check fails, wait. After three failed readings at least 30 minutes apart, report to the user; do not spend the attempt.
- No fseventsd threshold is set: on 2026-12-06 it read 99.5 to 111.7 percent CPU on six 10 s samples under a 1-minute load of 17 to 28, and one minute gives no baseline. Record six 10 s fseventsd samples and the load before and after the run, beside the result.
- A callback missed while the condition held is a finding. Any other miss is inconclusive, never loss.

## Build

- `rustup run 1.97 cargo build --locked --offline`, capped at 45 seconds.
- Clear compiler and wrapper overrides, check the Cargo configuration for overrides, and verify the locked inputs.
- The build trace must name the resolved Rust 1.97 compiler path, not just `rustc`.

## Run (one attempt)

1. Buffer all timestamps; print nothing before the first write.
2. Start the watch. After `watch()` returns, write the first marker; record entry and completion of the write on the monotonic clock of the callback handler.
3. Gate 1 (five seconds): the exact-path callback is received and the event-applied bytes equal the written bytes. Record the earliest exact-path receipt and the byte application separately. Application after the deadline is reported separately and is not delayed receipt. A later duplicate never reclassifies the earliest receipt and never rescues this gate.
4. Quiet observation (five seconds): no write is made.
5. Write a distinct second marker; record entry and completion on the same clock; observe for five seconds.
6. A first-marker callback counts as quiet only if it falls inside the quiet window and strictly precedes the entry of the second write. A callback at the boundary or during the write does not qualify.
7. Send TERM at 20 seconds from process launch; force-kill at 22 seconds if the probe is still running. A timeout is inconclusive.

## Result

Report pass, fail or inconclusive, with the raw log as the authority. No acceptance box is ticked and the notify pin is unchanged, whatever the result.
