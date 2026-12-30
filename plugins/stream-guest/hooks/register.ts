// /on-stream start and /on-stream end: Claude's window, shaped and zoomed for a guest's place on a stream, then put back as it was.
import type { EngineInterface, Register } from 'claude-code'

/** Where the window was before, as window.ps1 said it. Kept, so it can be put back even after a restart. */
const PLACE = 'place'

type Said = { done: boolean; place: string; problem: string | null }

const WHY: Record<string, string> = {
  closed: "I can't find Claude's window. This needs the Claude desktop app.",
  'not-in-front': 'Another window got in the way, so the words may be the wrong size. Leave the mouse and keyboard alone for a moment and try again.',
}

async function ask($: EngineInterface, action: 'start' | 'end', place = ''): Promise<Said> {
  try {
    const { stdout } = await $.process.run(
      [
        'powershell.exe', '-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass',
        '-File', `${$.plugin.root}/window.ps1`, '-Action', action, ...(place === '' ? [] : [`-Place:${place}`]),
      ],
      { timeoutMs: 25_000 },
    )

    return JSON.parse(stdout.trim()) as Said
  } catch {
    return { done: false, place: '', problem: 'failed' }
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'on-stream',
      description: "Shape and zoom Claude's window for a stream you're a guest on, or put it back",
      argumentHint: 'start | end',
    })

    return next(e)
  })

  on('command.run', { command: 'on-stream' }, async ($, e) => {
    const action = (e.args ?? '').trim().toLowerCase()
    if (action !== 'start' && action !== 'end') return { text: 'Type /on-stream start before you share Claude, and /on-stream end when you finish.' }
    if ((await $.env.get('OS')) !== 'Windows_NT') return { text: 'This only works on Windows.' }

    const held = ((await $.store.get(PLACE)) ?? '') as string
    const said = await ask($, action, action === 'end' ? held : '')
    // The first place is the one to go back to: a second start mustn't take the stream's shape for it.
    if (action === 'start' && held === '' && said.place !== '') await $.store.set(PLACE, said.place)
    if (action === 'end' && said.done) await $.store.set(PLACE, '')
    if (!said.done) return { text: WHY[said.problem ?? ''] ?? "That didn't work. You can do it by hand: drag Claude to about one and a half times as wide as it is tall, then press Ctrl and +." }

    return {
      text: action === 'start'
        ? "Claude is the right shape and size for the stream. When your browser asks what to share, choose Window, then Claude, so nothing else on your screen shows. Hide Claude's sidebar if you don't want your chats' names seen."
        : "Claude's window is back as it was.",
    }
  })
}
