// requirements-drafts (TRDD-O5LUMKPW): save the messages the person sends as Markdown drafts
// in ~/.claude/requirements-drafts/, one file per draft, for every agent and session to read.
// Thin wiring only: every decision is a function in ./logic.ts.
import type { EngineInterface, On, PromptSubmitInput, SessionRepo } from 'claude-code'

import {
  DRAFTS_SUBDIR,
  HOTKEYS,
  type ProjectScope,
  type Via,
  appendRest,
  draftId,
  draftIsComplete,
  draftProjectRoot,
  draftsWithHash,
  existingDraft,
  hex,
  inProjectScope,
  isoLocal,
  parentPath,
  parseSwitch,
  preview,
  pushRecent,
  redact,
  redactedSummary,
  refusal,
  renderDraft,
  rowIsSaveable,
  shouldRecord,
  storedText,
} from './logic'
import { debugLogSwitch } from '../debug-log/logic'
import { logEvent, maskedLine } from '../debug-log/register'
import { type SwitchDef, byOf } from '../switches/logic'
import { allOn, defineSwitches, isOn, setSwitches } from '../switches/register'

const PANE = 'requirements-drafts-pick'
const MOD = 'requirements-drafts'

// TRDD-5IK59SQ2 (PRRD G13.1): each function of the mod switches on and off by itself, through the shared registry
// (../switches). The older release kept one switch for the whole mod under the store key `enabled`; each function reads
// it while it has no value of its own, so a mod switched off before stays off, and the session start then signs that
// value under each function's own key and drops the old one.
const ROW_BUTTON = 'requirements-drafts.row-button'
const SAVE_COMMAND = 'requirements-drafts.save-command'
const PICKER = 'requirements-drafts.picker'
// The functions /requirements-drafts on|off sets together. The debug log (TRDD-RWD5PW76) is not one of them: it is off
// by default and records the mod's errors, so turning the mod on must not turn it on; it switches in /mods-switches.
const FUNCTIONS = [ROW_BUTTON, SAVE_COMMAND, PICKER] as const
const SWITCHES: readonly SwitchDef[] = [
  { id: ROW_BUTTON, mod: MOD, label: 'Save button under each sent message', defaultOn: true, legacyKey: 'enabled' },
  { id: SAVE_COMMAND, mod: MOD, label: '/requirements-drafts-save', defaultOn: true, legacyKey: 'enabled' },
  { id: PICKER, mod: MOD, label: '/requirements-drafts-pick', defaultOn: true, legacyKey: 'enabled' },
  debugLogSwitch(MOD),
]
const offText = (command: string): string => `/${command} is off. Turn it on in /mods-switches, or with /requirements-drafts on.`

// Module variables, not $.state: $.state would need a `types` contract in the plugin manifest
// (claude plugin validate refused an undeclared key on 2.1.309), and the orchestrator ruled the
// manifest is left unchanged. A reload of this module empties them; the switches live in $.store.
// Both lists are keyed by $.session.id(): one module instance may serve more than one session in
// a process (not verified on 2.1.309), and one conversation's message must never be saved from,
// or marked saved in, another (review finding, 2026-10-23).
const recentBySession = new Map<string, string[]>()
// Per session: requestId of a UserMessage row -> id of the draft saved from it, so the row draws "saved".
const savedRowsBySession = new Map<string, Map<string, string>>()

async function recentOf($: EngineInterface): Promise<string[]> {
  return recentBySession.get(await $.session.id()) ?? []
}

/** Read-only: a render never creates an entry (second fix round, 2026-10-23). */
async function savedIdOf($: EngineInterface, requestId: string): Promise<string | undefined> {
  return savedRowsBySession.get(await $.session.id())?.get(requestId)
}

/** The only place a session's saved-rows map is created: after a save succeeded. */
async function markSaved($: EngineInterface, requestId: string, id: string): Promise<void> {
  const session = await $.session.id()
  const rows = savedRowsBySession.get(session) ?? new Map<string, string>()
  rows.set(requestId, id)
  savedRowsBySession.set(session, rows)
}

/** Where `path` lands, every link followed. Rejects when it cannot be resolved: the save fails loudly. */
async function realPathOf($: EngineInterface, path: string): Promise<string> {
  const real = (await $.fs.stat(path, { resolve: true })).realPath
  if (real === undefined) throw new Error(`${path} cannot be resolved to a real path`)
  return real
}

/**
 * The project the list skill would show here, by drafts.py default_project() and run(): the git top
 * level with its subfolders, unless its real path is the home folder's; else the session root,
 * matched exactly. This session's paths are resolved at most once per save, and only when some file
 * carries the message's hash (see saveDraft); then a failure fails the save.
 *
 * Known gap: for a linked git worktree, $.session.repo().root is the MAIN working tree's root (the
 * SessionRepo type says so), while drafts.py's `git rev-parse --show-toplevel` answers the
 * worktree's own folder; what root a submodule gets is undocumented in the types. In those cases the
 * two rules can disagree, so a draft may be taken as saved here that the list in the worktree or
 * submodule does not show.
 */
async function projectScopeOf(
  $: EngineInterface,
  home: string,
  root: string,
  repo: SessionRepo | null,
): Promise<ProjectScope> {
  if (repo !== null) {
    const top = await realPathOf($, repo.root)
    if (top !== await realPathOf($, home)) return { base: top, subfolders: true }
  }
  return { base: root === '' ? '' : await realPathOf($, root), subfolders: false }
}

/**
 * Where `path` lands, the way Python's os.path.realpath (strict=False) answers it, which drafts.py
 * uses (review MAJOR, 2026-10-24): a path that exists resolves in full; a path that does not exist
 * resolves its deepest existing ancestor and keeps the rest as written, so a draft whose subfolder
 * was deleted is still filed under its project. "Does not exist" is told apart from a refusal by
 * $.fs.exists, which the types document as answering whether a path exists: a stat that rejects on
 * a path that exists (a hook's refusal, an OS error) rejects here too. undefined when the path, or
 * the ancestor it ends on, stats but leads nowhere, or when no ancestor exists at all. Unlike Python
 * it does not fold ".." or "." in the kept rest; the mod stores absolute session roots, which carry
 * neither. Known gaps, unverified and reachable only through a hand-edited or unusual root: a
 * dangling symlink most likely makes stat reject and exists answer false, so its own spelling is kept
 * under its ancestor where Python follows the link's text (if exists does not follow links, it is a
 * logged no-match instead); a relative root is made absolute against the engine's working folder,
 * which can differ from the folder drafts.py runs in; per the types, a network (UNC) root makes
 * $.fs.exists reject, which is logged. A stat refused on a path that does not exist is walked past
 * silently, as Python would; a refusal on a path that exists is logged with no match, where Python
 * keeps its spelling, a difference that can only make an extra draft.
 */
async function nonStrictRealPath($: EngineInterface, path: string): Promise<string | undefined> {
  let at = path
  for (;;) {
    let real: string | undefined
    try {
      real = (await $.fs.stat(at, { resolve: true })).realPath
    } catch (error) {
      if (await $.fs.exists(at)) throw error
      const up = parentPath(at)
      if (up === undefined) return undefined
      at = up
      continue
    }
    if (real === undefined) return undefined
    return at === path ? real : appendRest(real, path, at)
  }
}

/**
 * Where a saved draft's project-root lands now, or undefined for no match. A refused or failed
 * resolve is logged with the path and the error, and only means that draft does not match: it must
 * not fail this save, because the folder is another draft's project, and another project's folder
 * must not block saving in this one (coordinator ruling, 2026-10-24).
 */
async function storedRealPath($: EngineInterface, root: string | undefined): Promise<string | undefined> {
  if (root === undefined || root === '') return undefined
  try {
    return await nonStrictRealPath($, root)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    logEvent($, MOD, `requirements-drafts: a saved draft's project-root ${root} could not be resolved, so it is not compared: ${reason}`)
    return undefined
  }
}
type Saved = { id: string } | undefined

/** Shared by the row, the command and the picker: redact, refuse, dedup by hash within this project, then write once. */
async function saveDraft(
  $: EngineInterface,
  text: string,
  via: Via,
  surface: string,
  messageId: string,
): Promise<Saved> {
  // A secret is redacted, never a reason to refuse (owner ruling 2026-10-31). From here on only the
  // redacted text is used: the size check, the hash, the duplicate check and the file all see it, so
  // the secret reaches no file.
  const redacted = redact(text)
  const refused = refusal(redacted.text)
  if (refused !== undefined) {
    $.ui.toast(refused)
    return undefined
  }
  const home = await $.env.get('HOME')
  if (home === undefined || home === '') {
    $.ui.toast('Not saved: HOME is not set, so the drafts folder cannot be found.')
    return undefined
  }
  const dir = `${home}/${DRAFTS_SUBDIR}`
  // The hash covers the text exactly as the file stores it (finding L3): "X" and "X" plus a newline
  // are one draft. See storedText for why no saved draft is orphaned by this.
  const digest = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(storedText(redacted.text))))
  const names = (await $.fs.exists(dir)) ? (await $.fs.list(dir)).map((entry) => entry.name) : []
  const projectRoot = await $.session.root()
  const repo = await $.session.repo()
  // Dedup per project, not per machine (review finding M6, 2026-10-24): a draft with this hash
  // counts as "already saved" only when the list skill would show it in this project, by its own
  // rule (projectScopeOf). A read that fails (the file vanished, a mod refused the read) rejects,
  // and trySave reports it.
  const mine: string[] = []
  const candidates = draftsWithHash(names, digest)
  // The project scope is resolved only when some file carries this hash (coordinator decision after
  // the 2b review, 2026-10-24): a save with nothing to compare must not depend on $.fs.stat, so a
  // stat that a hook refuses or a path that resolves nowhere cannot stop it. With candidates present,
  // a failure to resolve this session's own paths still fails the save loudly.
  if (candidates.length > 0) {
    const scope = await projectScopeOf($, home, projectRoot, repo)
    for (const name of candidates) {
      const draft = await $.fs.read(`${dir}/${name}`)
      // drafts.py never lists a file without its end line (finding L2): such a file gets a fresh draft.
      if (!draftIsComplete(draft)) continue
      if (inProjectScope(await storedRealPath($, draftProjectRoot(draft)), scope)) mine.push(name)
    }
  }
  const already = existingDraft(mine, digest)
  if (already !== undefined) {
    // A reload forgets which rows were saved; the file on disk still knows.
    $.ui.toast(maskedLine(`already saved as ${already}`))
    return { id: already }
  }
  const now = await $.clock.now()
  // Minutes east of UTC; getTimezoneOffset counts the other way.
  const offset = -new Date(now).getTimezoneOffset()
  const id = draftId(now, offset, digest)
  // The id is <stamp>-<hash12>, so the same text saved from another project in the same second gets
  // this very name. The duplicate check above is per project, so a file of that name here was not
  // recognised as this project's draft (another project's, this project's under another spelling of
  // its root, or a file without a readable project-root), and $.fs.write would silently replace it
  // (adversarial review, 2026-10-24). Refuse loudly instead: no rename, since drafts.py expects the
  // id shape as it is. This covers only files already listed above; a file another session writes
  // between the list and the write is not covered.
  if (names.includes(`${id}.md`)) {
    throw new Error(`a file named ${id}.md already exists; save again in a second to make a separate draft`)
  }
  const body = renderDraft({
    id,
    created: isoLocal(now, offset),
    projectRoot,
    repo: repo === null ? '' : repo.root,
    session: await $.session.id(),
    messageId,
    via,
    surface,
    text: redacted.text,
  })
  await $.fs.write(`${dir}/${id}.md`, body)
  // The summary says the stored text differs from the message sent, and what was replaced, so a
  // redacted draft is no surprise (owner ruling of 2026-11-03, item 4): one line, kinds in plain words.
  $.ui.toast(redacted.count > 0 ? `Saved requirement draft ${id} (masked ${redactedSummary(redacted.kinds)})` : `Saved requirement draft ${id}`)
  return { id }
}

/**
 * Every press and command saves through here: a thrown $.fs or $.session error (a full disk, a
 * folder it may not write) reaches the person as a toast and the log, never as an engine error
 * on a button press, and never silently (review finding, 2026-10-23).
 */
async function trySave(
  $: EngineInterface,
  text: string,
  via: Via,
  surface: string,
  messageId: string,
): Promise<Saved> {
  try {
    return await saveDraft($, text, via, surface, messageId)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    logEvent($, MOD, `requirements-drafts: save failed: ${reason}`)
    $.ui.toast(maskedLine(`Not saved: ${reason}`))
    return undefined
  }
}

/**
 * Called once per session.start by hooks/index.ts. Commands register last. The commands register whatever their
 * switches say: a switch turned on mid-session then works at once, and one turned off refuses in its handler.
 */
export async function startRequirementsDrafts($: EngineInterface): Promise<void> {
  try {
    await $.command.register({ name: 'requirements-drafts', description: 'Turn requirement drafts on or off', argumentHint: '[on|off]' })
    await $.command.register({ name: 'requirements-drafts-save', description: 'Save your last sent message as a requirement draft', immediate: true })
    await $.command.register({ name: 'requirements-drafts-pick', description: 'Pick one of your recent messages to save as a requirement draft' })
  } catch (error) {
    logEvent($, MOD, `requirements-drafts: command registration failed: ${String(error)}`)
  }
}

/**
 * The drafts' observer of a sent message: the body of what was this mod's prompt.submit hook. hooks/index.ts's one
 * prompt.submit hook calls it first (ruling 8 as amended, TRDD-RD1ISPMN: the engine refuses two plain hooks on one event
 * in one module), catches what it throws with sentMessageFailed, and passes the prompt on once itself, so this observer
 * can never drop the person's prompt. The sent messages feed the save command and the picker; with both off, nothing
 * is recorded. raisedBy is the plugin that raised the prompt (next.origin.plugin, read by the dispatcher).
 */
export async function observeSentMessage($: EngineInterface, e: PromptSubmitInput, raisedBy: string): Promise<void> {
  if (shouldRecord({
    raisedBy,
    originKind: e.origin.kind,
    hasCommand: e.command !== undefined,
    isMeta: e.isMeta === true,
    text: e.text,
  }) && ((await isOn($, SAVE_COMMAND)) || (await isOn($, PICKER)))) {
    const session = await $.session.id()
    recentBySession.set(session, pushRecent(recentBySession.get(session) ?? [], e.text))
    $.ui.invalidate('ui.render')
  }
}

/** A throw of observeSentMessage (from $.session.id, say) must not drop the message silently: the log says why. */
export function sentMessageFailed($: EngineInterface, error: unknown): void {
  // || not ??: an empty message falls back to the failure kind too.
  const { message, kind } = (error ?? {}) as { message?: unknown; kind?: unknown }
  logEvent($, MOD, `requirements-drafts: could not record a sent message: ${String(message || kind || error)}`)
}

export function registerRequirementsDrafts(on: On): void {
  defineSwitches(SWITCHES)

  // /clear, /resume and /branch start another conversation: its last sent message starts empty.
  // Only this session's entry is dropped; another session served by this module keeps its own.
  on('classic.SessionStart', async ($, e, next) => {
    if (e.source === 'clear' || e.source === 'resume' || e.source === 'fork') {
      const session = await $.session.id()
      recentBySession.delete(session)
      savedRowsBySession.delete(session)
    }
    return next(e)
  }).catch(async ($, e, next) => {
    // Same rule for the reset: a failure is logged, and the event goes on.
    logEvent($, MOD, `requirements-drafts: could not reset the sent messages: ${next.error.message || next.error.kind}`)
    return next(e)
  })

  // The mod's own switch sets all three functions together, through the registry's one writer; the pane switches
  // each one by itself. With no argument it toggles from "all on".
  on('command.run', { command: 'requirements-drafts' }, async ($, e) => {
    const answer = parseSwitch(e.args, await allOn($, FUNCTIONS))
    if ('usage' in answer) return { text: answer.usage }
    // The person types it from the terminal, Remote Control or an SDK host; any other origin ran it for the model.
    const outcome = await setSwitches($, FUNCTIONS, answer.enabled, byOf(e.origin.kind))
    return { text: 'refuse' in outcome ? outcome.refuse : answer.text }
  })

  on('command.run', { command: 'requirements-drafts-save' }, async ($) => {
    if (!(await isOn($, SAVE_COMMAND))) {
      $.ui.toast(offText('requirements-drafts-save'))
      return {}
    }
    const last = (await recentOf($))[0]
    if (last === undefined) {
      $.ui.toast('No sent message to save yet in this conversation.')
      return {}
    }
    // command.run names no surface, and the command's message has no id it can read: both stay empty.
    await trySave($, last, 'command', '', '')
    return {}
  })

  on('command.run', { command: 'requirements-drafts-pick' }, async ($) => {
    if (!(await isOn($, PICKER))) {
      $.ui.toast(offText('requirements-drafts-pick'))
      return {}
    }
    await $.ui.open({ id: PANE, title: 'Save a requirement draft', focus: true, closeOnEscape: true })
    return {}
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Text } = $.ui.resolve(e)
    // The preview gets what is left of the pane body after the brackets `[ ` and ` ]` (4 columns), the
    // "a: " prefix (3) and one spare column, so a choice never wraps onto a second line.
    const room = e.props.bodyColumns - 8
    const choices = (await recentOf($)).slice(0, HOTKEYS.length)
    return Box({
      flexDirection: 'column',
      children: [
        choices.length === 0
          ? Text({ dimColor: true, children: ['No sent message yet in this conversation.'] })
          : Text({ children: ['Press a letter to save that message as a requirement draft.'] }),
        // Bracketed Buttons, as every button in this mod (house convention): the terminal draws `[ label ]` and
        // shows no hotkey, so the label names its letter itself; the hotkey prop still makes the letter work.
        ...choices.map((text, i) =>
          Button({
            key: `pick-${i}`,
            label: `${HOTKEYS[i]}: ${preview(text, room)}`,
            hotkey: HOTKEYS[i],
            onPress: async (pe) => {
              // A press reads the switch again (B4): the picker turned off while open saves nothing.
              if (await isOn($, PICKER)) await trySave($, text, 'picker', pe.surface, '')
              else $.ui.toast(offText('requirements-drafts-pick'))
              await $.ui.close({ id: PANE })
            },
          }),
        ),
        Text({ dimColor: true, children: ['Esc closes'] }),
      ],
    })
  })

  // A Button under a message the person sent (a click fired it in the fullscreen terminal on 2.1.309; the
  // classic renderer delivered no click). One render path for every surface.
  on('ui.render', { component: 'UserMessage' }, async ($, e, next) => {
    const theirs = await next(e)
    if (!rowIsSaveable(e.props.origin.kind, e.requestId)) return theirs
    // A switch that cannot be read draws no button, and says why in the log: the person's own row must still draw.
    let drawn: boolean
    try {
      drawn = await isOn($, ROW_BUTTON)
    } catch (error) {
      logEvent($, MOD, `requirements-drafts: the row-button switch could not be read, so no button is drawn: ${error instanceof Error ? error.message : String(error)}`)
      return theirs
    }
    if (!drawn) return theirs
    const { Box, Button, Text } = $.ui.resolve(e)
    const savedId = await savedIdOf($, e.requestId)
    const mark = savedId !== undefined
      ? Text({ dimColor: true, children: [`✓ saved as requirement draft ${savedId}`] })
      : Button({
          key: `rd-save-${e.requestId}`,
          label: '+ save as requirement draft',
          dimColor: true,
          onPress: async (pe) => {
            // A press reads the switch again (B4): a button still on screen after the switch went off saves nothing.
            if (!(await isOn($, ROW_BUTTON))) {
              $.ui.toast('The save button is off. Turn it on in /mods-switches, or with /requirements-drafts on.')
              $.ui.invalidate('ui.render')
              return
            }
            const saved = await trySave($, e.props.text, 'row', pe.surface, e.requestId)
            if (saved !== undefined) {
              await markSaved($, e.requestId, saved.id)
              $.ui.invalidate('ui.render')
            }
          },
        })
    return Box({ flexDirection: 'column', children: [theirs, mark] })
  })
}
