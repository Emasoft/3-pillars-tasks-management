// What Claude Code itself answers for the events the requirements-drafts hooks pass on, shared by the test files that
// start a session with that mod loaded: the start, a sent prompt, the reset after /clear, and the message row a save
// button goes under.
export function engineAnswers(on: any): void {
  on('session.start', ($: any, e: any) => ({ cwd: e.cwd }))
  on('prompt.submit', ($: any, e: any) => ({ text: e.text }))
  on('classic.SessionStart', () => ({}))
  on('ui.render', () => ({ type: 'Text', props: {}, children: ['engine row'] }))
}
