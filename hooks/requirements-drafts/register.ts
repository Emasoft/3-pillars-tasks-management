// requirements-drafts (TRDD-O5LUMKPW): save the messages the person sends as Markdown drafts
// in <base>/design/requirements-drafts/ of the project (TRDD-4CMN5E0B), one file per draft, for every agent and session to read.
// Thin wiring only: every decision is a function in ./logic.ts.
import type { EngineInterface, On, PromptSubmitInput, SessionRepo } from 'claude-code'

import {
  HOTKEYS,
  type ProjectScope,
  type Via,
  appendRest,
  draftId,
  draftIsComplete,
  draftsFolder,
  draftsWithHash,
  existingDraft,
  firstSaveKey,
  firstSaveNotice,
  hex,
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
import { logEvent, maskedLine, maskedLog } from '../debug-log/register'
import { type SwitchDef, byOf } from '../switches/logic'
import { allOn, defineSwitches, isOn, readSigned, setSwitches, writeSigned } from '../switches/register'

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

/**
 * Where `path` lands, every link followed. Rejects when it cannot be resolved: the save fails loudly. saveDraft
 * resolves the home folder, the session root and the repository root all through this one call, and it must stay so:
 * draftsFolder compares two resolved paths as exact text to tell the home folder from a project, so both sides of
 * that comparison have to come from the same resolver, or a difference in spelling alone would pass the home folder
 * as a project.
 */
async function realPathOf($: EngineInterface, path: string): Promise<string> {
  const real = (await $.fs.stat(path, { resolve: true })).realPath
  if (real === undefined) throw new Error(`${path} cannot be resolved to a real path`)
  return real
}

// Unused since increment 2 of TRDD-4CMN5E0B: projectScopeOf, nonStrictRealPath and storedRealPath below, with what they
// import, are called by nothing now that saveDraft finds duplicates by folder. They are kept until the design of step
// 7 (TRDD-DLD9SKY0) says whether moving the old drafts reads their `project-root` with them. Do not delete them before.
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

/**
 * The first-save notice of a project (TRDD-4CMN5E0B): one transcript line after the first draft saved there, then a
 * signed mark under `key`, so that later saves in that project stay quiet. It runs after the draft is written, so it
 * must not reject: a draft that was saved must not reach the catch of trySave, which would toast "Not saved" and
 * leave the row without its saved mark. The two store calls are the only calls awaited here, and each has its own
 * catch; the log calls return nothing to await. A store that cannot be read or written is logged, and the notice is
 * then shown once more rather than never.
 */
async function tellFirstSave($: EngineInterface, key: string, dir: string, inRepository: boolean): Promise<void> {
  let told = false
  try {
    const mark = await readSigned($, key)
    // Told only by a value this plugin signed: the store is a file anything can write, and a `true` put there from
    // outside must not silence the notice, which says what a pushed draft can hold.
    told = mark.value === true && !mark.outside
  } catch (error) {
    // A mark that cannot be read is not "told": the notice is shown, once, in this save.
    logEvent($, MOD, `requirements-drafts: the first-save mark of this project could not be read, so the notice is shown: ${error instanceof Error ? error.message : String(error)}`)
  }
  if (told) return
  // maskedLog, not logEvent: the notice is no error, so it is one masked line of the transcript whatever the debug
  // switch says, and no line of the debug file.
  maskedLog($, firstSaveNotice(dir, inRepository))
  try {
    await writeSigned($, key, true)
  } catch (error) {
    // Without this catch a store that cannot be written would fail a save whose draft is already on disk.
    logEvent($, MOD, `requirements-drafts: the first-save mark of this project could not be written, so the notice shows again at the next save here: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/**
 * Shared by the row, the command and the picker: redact, refuse, find the drafts folder of the project, dedup by hash
 * within that folder, then write once.
 */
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
  // Without the home folder the folder rule cannot tell it from a project, and a draft must never land in ~/design:
  // the save is refused rather than the home folder guessed.
  if (home === undefined || home === '') {
    $.ui.toast('Not saved: HOME is not set, so the home folder cannot be told from a project folder.')
    return undefined
  }
  const root = await $.session.root()
  const repo = await $.session.repo()
  // Every save now decides a folder, so no save has "nothing to compare": the real paths are resolved on every save,
  // and a $.fs.stat that a hook refuses, or a path that resolves nowhere, throws here and reaches trySave. The save
  // then fails loudly, before anything is listed or written (cost accepted on the card TRDD-4CMN5E0B as default U4).
  const realHome = await realPathOf($, home)
  // An empty root is not statted: it names no path, and draftsFolder refuses it by its text.
  const realRoot = root === '' ? '' : await realPathOf($, root)
  const folder = draftsFolder(
    repo === null
      ? { root, realRoot, realHome, repoRoot: null, realRepoRoot: null }
      : { root, realRoot, realHome, repoRoot: repo.root, realRepoRoot: await realPathOf($, repo.root) },
  )
  // A session with no project has no drafts folder: the rule's answer is the whole toast text, and nothing is listed
  // or written. Without this return the save would go on with no folder to write to.
  if ('refuse' in folder) {
    $.ui.toast(folder.refuse)
    return undefined
  }
  // The hash covers the text exactly as the file stores it (finding L3): "X" and "X" plus a newline
  // are one draft. See storedText for why no saved draft is orphaned by this.
  const digest = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(storedText(redacted.text))))
  // A project with no draft yet has no drafts folder, and a folder that is not there cannot be listed: it holds no
  // draft. $.fs.write makes the folder with the first draft.
  const names = (await $.fs.exists(folder.dir)) ? (await $.fs.list(folder.dir)).map((entry) => entry.name) : []
  // Dedup by folder (TRDD-4CMN5E0B): the folder is the project's own, so every complete draft in it that carries this
  // hash is this project's draft, whatever project-root it names: an older draft names an absolute path, a draft
  // saved here names none. A read that fails (the file vanished, a mod refused the read) rejects, and trySave
  // reports it.
  const mine: string[] = []
  for (const name of draftsWithHash(names, digest)) {
    // The list skill never lists a file without its end line (finding L2), so taking such a file as "already saved"
    // would leave the message in no list: it is passed over, and the message gets a fresh draft.
    if (draftIsComplete(await $.fs.read(`${folder.dir}/${name}`))) mine.push(name)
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
  const body = renderDraft({
    id,
    created: isoLocal(now, offset),
    // Both stay empty (default U2 of the card TRDD-4CMN5E0B): the file lies in the project's design folder, which is
    // pushed, and an absolute local path in a pushed file cannot be taken back. The file's own place says its
    // project. The keys and their order stay as they were.
    projectRoot: '',
    repo: '',
    session: await $.session.id(),
    messageId,
    via,
    surface,
    text: redacted.text,
  })
  // Built before the write, because nothing that can reject may stand between the write and the end of the save. The
  // key holds the start of a hash of the real path of the base, never the path (firstSaveKey).
  const toldKey = firstSaveKey(hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(folder.realBase))))
  const target = `${folder.dir}/${id}.md`
  // The id is <stamp>-<hash12>, so the same text saved in the same second gets this very name, and $.fs.write would
  // silently replace a file of that name: one the duplicate check passed over (it has no end line, so it is not
  // "already saved"), or one another session wrote after the listing above. Asked right before the write, this
  // narrows the window between the listing and the write. It does not close it: $.fs has no create-only write. The
  // save is refused loudly, with no rename, since the list skill expects the id shape as it is.
  if (await $.fs.exists(target)) {
    throw new Error(`a file named ${id}.md already exists; save again in a second to make a separate draft`)
  }
  await $.fs.write(target, body)
  // The summary says the stored text differs from the message sent, and what was replaced, so a
  // redacted draft is no surprise (owner ruling of 2026-11-03, item 4): one line, kinds in plain words.
  $.ui.toast(redacted.count > 0 ? `Saved requirement draft ${id} (masked ${redactedSummary(redacted.kinds)})` : `Saved requirement draft ${id}`)
  // "In a repository" is whether the session has one, not whether its root is the base: with a repository at the home
  // folder the base is the session root, which still lies in that working tree. tellFirstSave catches a failure of
  // each of its two store calls; its log calls are not guarded.
  await tellFirstSave($, toldKey, folder.dir, repo !== null)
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
