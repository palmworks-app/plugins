// /on-stream start and /on-stream end: Claude's window, shaped and zoomed for a guest's place on a stream, then put back as it was.
// In between, Claude wears the frog skin (frog.ts), and viewers see only the speech bubbles.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import { FROOOGING, FROOOGING_SIZE, LOOK, POND, STYLE, unpainted } from './frog'

/** Where the window was before, as window.ps1 said it. Kept, so it can be put back even after a restart. */
const PLACE = 'place'
/** Whether the skin is on, for every chat on this computer. */
const SKIN = 'skin'

const isOn = atom({ plugin: 'stream-guest', key: 'isOn' } as const, false)
const bubble = atom({ plugin: 'stream-guest', key: 'bubble' } as const, null as string | null)
const ABOVE_BOX = 'above-box'

// Whether Claude has said something since the bubble was last put at the end of the chat.
let hasSpoken = false
let bubbles = 0
// The reply Claude is giving now; undefined in between.
let turn: string | undefined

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

// Puts the skin on this chat, or takes it off.
async function wear($: EngineInterface, on: boolean) {
  if (!on) {
    await $.theme.clear()
  } else {
    if (unpainted !== undefined) $.ui.log(unpainted)
    try {
      await $.theme.set({ ...LOOK, style: STYLE })
    } catch (error) {
      // An older app can't restyle the messages: keep the colours and the pond.
      $.ui.log(String(error))
      await $.theme.set(LOOK)
    }
  }
  await update($, isOn, () => on)
}

// A chat that was open already when the skin changed catches up here.
async function catchUp($: EngineInterface) {
  const on = (await $.store.get(SKIN)) === true
  if (on !== (await read($, isOn))) await wear($, on)
}

async function putBubble($: EngineInterface) {
  hasSpoken = false
  if (!(await read($, isOn))) return
  const mine = turn
  bubbles += 1
  const id = `froooging-${await $.clock.now()}-${bubbles}`
  let row = ABOVE_BOX

  try {
    // The app holds 500 of these rows for a chat. After that the bubble goes above the message box.
    if ((await $.ui.place({ id })).requestId !== undefined) row = id
  } catch (error) {
    $.ui.log(String(error)) // an older app has no such rows
  }
  // A short reply can be over before its row is ready: then nothing would be left to take the bubble away.
  if (turn === mine && mine !== undefined) await update($, bubble, () => row)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'on-stream',
      description: "Shape and zoom Claude's window for a stream you're a guest on, or put it back",
      argumentHint: 'start | end',
    })
    // The skin must never stop a chat from starting.
    await catchUp($).catch(error => $.ui.log(String(error)))

    return next(e)
  })

  // A helper's turns come here too: they don't count.
  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      turn = e.turnId
      await catchUp($).catch(error => $.ui.log(String(error)))
      await putBubble($)
    }

    return next(e)
  })
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      if (turn === e.turnId) turn = undefined
      await update($, bubble, () => null)
    }

    return next(e)
  })
  // Claude's words push the bubble up, so it's put back under them as the work goes on.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId === undefined && hasSpoken) await putBubble($)
    const result = yield* next(e)
    if (e.agentId === undefined && result.answer.trim() !== '') hasSpoken = true

    return result
  })
  on('tool.call', async ($, e, next) => {
    if (e.agentId !== undefined) return next(e)
    // While a question waits, it's the guest's turn, not Claude's.
    if (e.tool === 'AskUserQuestion') {
      await update($, bubble, () => null)
      hasSpoken = true

      return next(e)
    }
    if (hasSpoken) await putBubble($)

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.props.plugin !== 'stream-guest' || (e.surface !== 'desktop' && e.surface !== 'mobile')) return next(e)
    const { Svg } = $.ui.resolve(e)

    return <Svg source={POND} alt="A frog's pond at night" />
  })
  on('ui.render', { component: 'Placed' }, async ($, e, next) => {
    if (e.props.plugin !== 'stream-guest') return next(e)
    const { Box } = $.ui.resolve(e)
    if (e.surface === 'terminal' || e.props.id !== (await read($, bubble)) || !(await read($, isOn))) return <Box />
    const { Svg } = $.ui.resolve(e)

    return <Svg source={FROOOGING} alt="Froooging: Claude is working" {...FROOOGING_SIZE} />
  })
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.surface === 'terminal' || e.props.hasSurvey || (await read($, bubble)) !== ABOVE_BOX || !(await read($, isOn))) return next(e)
    const { Svg } = $.ui.resolve(e)

    return <Svg source={FROOOGING} alt="Froooging: Claude is working" {...FROOOGING_SIZE} />
  })

  // The lines for files read and commands run could show viewers something private: with the skin on they draw as nothing.
  // Questions and approvals still show, and so does every line in the verbose view.
  on('ui.render', { component: 'Spinner' }, async ($, e, next) =>
    next(e.props.message === null && (await read($, isOn)) ? { ...e, props: { ...e.props, word: 'Working' } } : e))
  on('ui.render', { component: 'ToolUse' }, async ($, e, next) => {
    const { Box } = $.ui.resolve(e)

    return e.props.isExpanded === true || !(await read($, isOn)) ? next(e) : <Box />
  })
  on('ui.render', { component: 'ToolResult' }, async ($, e, next) => {
    const { Box } = $.ui.resolve(e)

    return e.props.isExpanded === true || !(await read($, isOn)) ? next(e) : <Box />
  })
  on('ui.render', { component: 'ToolGroup' }, async ($, e, next) => {
    const { Box } = $.ui.resolve(e)

    return e.props.isExpanded || !(await read($, isOn)) ? next(e) : <Box />
  })

  on('command.run', { command: 'on-stream' }, async ($, e) => {
    const action = (e.args ?? '').trim().toLowerCase()
    if (action !== 'start' && action !== 'end') return { text: 'Type /on-stream start before you share Claude, and /on-stream end when you finish.' }
    if ((await $.env.get('OS')) !== 'Windows_NT') return { text: 'This only works on Windows.' }

    // The skin first: it still goes on and off if the window won't move.
    await $.store.set(SKIN, action === 'start')
    await wear($, action === 'start').catch(error => $.ui.log(String(error)))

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
