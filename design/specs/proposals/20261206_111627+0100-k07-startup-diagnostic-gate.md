DRAFT — not reviewed; not the authority for any run.

# K07 startup diagnostic gate (macOS, one attempt)

Owner: TRDD-C311PDCE (K07). Status: proposal.

## Purpose

One startup-only macOS diagnostic of the pinned notify 8.2.1 watcher. It is not acceptance evidence: it does not count toward the two-platform acceptance box, and it does not decide the notify pin.

## Measured basis (2026-12-06, before this spec)

- fseventsd (pid 575), `top -l 7 -s 10`, first placeholder sample dropped, six 10-second samples of CPU percent: 102.2, 105.6, 111.7, 99.5, 106.6, 101.1. Every sample is above 50%.
- Load average (1, 5, 15 min) before the sampling: 17.28, 23.77, 32.31. After: 20.98, 24.07, 31.82.
- Earlier K07 evidence (the single-control report and its run.log) carries no load reading, so the 5 s warm-up miss has no host-load context.

## Host gate

Immediately before and immediately after the run, record the 1-minute load average and six 10-second fseventsd CPU samples, and keep them beside the result.

- If fseventsd is persistently above 50% (as measured above: 99.5 to 111.7 on all six samples), it is treated as chronic. The run proceeds with the readings recorded beside the result. A missed callback is then classified "inconclusive under load", never "loss".
- Otherwise the run waits until the 1-minute load is below 14 and fseventsd is below 50%.

## Procedure

1. One attempt, no retry.
2. Build: 45 s cap, Rust 1.97, `--locked`, offline.
3. Probe: TERM at 20 s, kill at 22 s.
4. After `watch()` returns: 5 s gate for the exact-path callback and the event-applied record.
5. 5 s quiet observation.
6. Then a distinct marker write, with 5 s observation.
7. Buffer timestamps in memory and print nothing before the first write.
8. Record entry and completion of both writes.
9. Record the earliest receipt of each callback separately from the byte application.
10. A later receipt never rescues the first gate: if the first gate was missed, the result stays missed (classified per the host gate), whatever arrives afterwards.
