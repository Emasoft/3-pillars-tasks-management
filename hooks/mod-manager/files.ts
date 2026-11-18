// Where the home folder and Claude Code's configuration folder are: the four functions the ported mods use (the debug
// log and the switches), with their comments, taken unchanged from the source mod's files module (port card
// TRDD-SODNXZNY). The folder keeps the source's name, so the modules that import them stay byte-identical to their source.
import type { EngineInterface } from 'claude-code'

/** The home folder: HOME, or USERPROFILE where HOME is unset, as on Windows (settings chapter, line 453). */
export function homeFrom(home: string | undefined, userProfile: string | undefined): string {
  if (home !== undefined && home !== '') return home
  if (userProfile !== undefined && userProfile !== '') return userProfile
  throw new Error('Neither HOME nor USERPROFILE is set, so the profile files cannot be placed.')
}

/** The env names are string literals: the host refuses an $.env.get whose name the module does not spell. */
export async function homeFolder($: EngineInterface): Promise<string> {
  return homeFrom(await $.env.get('HOME'), await $.env.get('USERPROFILE'))
}

/** Claude Code's configuration folder: CLAUDE_CONFIG_DIR when set (settings chapter, line 453), else ~/.claude. */
export function configFrom(configDir: string | undefined, home: string): string {
  return configDir !== undefined && configDir !== '' ? configDir : `${home}/.claude`
}

export async function configFolder($: EngineInterface): Promise<string> {
  return configFrom(await $.env.get('CLAUDE_CONFIG_DIR'), await homeFolder($))
}
