/**
 * Make every byte a CLI prints reach a pipe, and end in a defined way when the reader goes away (TRDD-8WYTUN2F).
 *
 * WHY: Node may write to a PIPE asynchronously (it does on macOS, measured; Node documents pipes as synchronous on
 * Linux; a file is written synchronously). Once the 64 KiB pipe buffer is full, the rest of the output waits in a
 * libuv queue, and process.exit() discards that queue. All three CLIs end with process.exit right after printing, so
 * `trddgrep --porcelain | consumer` lost every row past the first 65536 bytes (measured: a 5 MB write then exit(3)
 * delivered 65536 bytes). Flushing before each exit would mean touching ~100 call sites and still would not stop
 * control flow, so the fix is made ONCE per entry point: blocking pipe writes make every write complete before the
 * next statement runs, and process.exit then has nothing left to drop. A handle with no setBlocking (a file stream)
 * is left as it is; on a TTY it only makes terminal output synchronous.
 *
 * THE COST: output now waits for its reader. A caller that reads stdout and stderr one after the other, or not at all,
 * can stall the tool once a pipe is full; read both together, with a timeout.
 *
 * A READER THAT HANGS UP (`tool | head -1`, `2>&1 | head -1`) makes the next write fail with EPIPE. That ends the run
 * with exit 141 and no message (nothing can be printed to a closed stream). WHY 141 and not the code the run would
 * have had: 141 is 128+SIGPIPE, what `grep … | head -1` reports, and the answer WAS cut short, so under
 * `set -o pipefail` it must not read as a complete 0 (or as a "no match" 1).
 *
 * ANY OTHER stream error means the answer could not be delivered: exit 2 (could not run), with the usual
 * `<tool>: could not run — …` line on stderr when stderr itself still works. It is handled HERE, not rethrown: a
 * rethrow reached trddgrep's uncaughtException handler but crashed prrdgrep and specgrep with a stack trace and
 * exit 1, which those tools use for "no match".
 *
 * WHY the exit code is decided in an `exit` listener: a failed write marks the stream errored at once, but its `error`
 * event is only emitted on a later tick, and the tools call process.exit right after their last write, before that
 * tick (measured: `| head -1` exited 3, the code of the run, with only an `error` listener). The listener runs inside
 * process.exit, sees the errored stream, and overrides the code.
 */
type BlockableHandle = { setBlocking?: (blocking: boolean) => void }

// Once per process: runPillarCli is also driven in-process by tests, and a second call would stack more listeners
// per run (a MaxListenersExceededWarning after ten).
let armed = false
export function makeStdioPipeSafe(tool: string): void {
  if (armed) return
  armed = true
  const streams = [process.stdout, process.stderr]
  // The error each stream reported. WHY kept here and not read back from stream.errored alone: once the error event
  // has fired, stdout reads errored as undefined again (measured on Node 22: a trddgrep killed by EPIPE reached exit
  // with errored undefined and exit 0). stream.errored still covers the other order, exit before the event.
  const seen: (NodeJS.ErrnoException | undefined)[] = [undefined, undefined]
  streams.forEach((stream, i) => {
    // _handle is Node's internal libuv handle; it is not in the public WriteStream type, hence the cast.
    ;(stream as unknown as { _handle?: BlockableHandle })._handle?.setBlocking?.(true)
    // This listener only records the error and stops the run; the exit listener below picks the code.
    stream.on('error', (err: NodeJS.ErrnoException) => {
      seen[i] = err
      process.exit()
    })
  })
  process.on('exit', () => {
    const [outErr, errErr] = streams.map((s, i) => seen[i] ?? (s.errored as NodeJS.ErrnoException | null) ?? undefined)
    if (outErr?.code === 'EPIPE' || errErr?.code === 'EPIPE') {
      process.exitCode = 141
      return
    }
    if (!outErr && !errErr) return
    process.exitCode = 2
    if (outErr && !errErr) process.stderr.write(`${tool}: could not run — stdout: ${outErr.message}\n`)
  })
}
