// @ts-nocheck
import { expect, test } from 'claude-code/testing'

import { unpainted } from '../hooks/frog'

function engine(on, record) {
  const store = {}
  on('env.get', () => ({ value: record.os ?? 'Windows_NT' }))
  on('store.get', (_, e) => ({ value: store[e.key], version: 0 }))
  on('store.set', (_, e) => { store[e.key] = e.value; return { value: { isSet: true, version: 1 } } })
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.run', () => ({ text: '' }))
  on('clock.now', () => ({ value: 1 }))
  on('theme.set', (_, e) => { (record.looks ??= []).push(e); return { value: { isDrawn: true } } })
  on('theme.clear', () => { (record.looks ??= []).push(null); return { value: { isDrawn: false } } })
  on('ui.place', async (_, e) => {
    (record.placed ??= []).push(e.id)
    if (record.isSlow) await new Promise(done => { record.ready = done })
    return { value: { isPlaced: true, requestId: e.id } }
  })
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  on('process.run', (_, e) => {
    record.ran = e.argv.slice(e.argv.indexOf('-Action') + 1).join(' ')
    const isStart = record.ran.startsWith('start')
    return { value: { exitCode: 0, stderr: '', stdout: JSON.stringify({ done: !record.problem, place: isStart ? record.place : '', problem: record.problem ?? null }) } }
  })
  return store
}
const START = { cwd: '/x', surface: 'desktop', isInteractive: true }
const svg = async ($, component, id, props) => {
  const row = await $.ui.mount({ plugin: 'stream-guest', component, requestId: id, surface: 'desktop', props })
  const found = await row.find({ type: 'Svg' })
  await row.unmount()
  return found
}
const isUp = async ($, id) => (await svg($, 'Placed', id, { id, plugin: 'stream-guest' })) !== undefined
const go = ($, args) => $.command.run({ command: 'on-stream', args })

test('start shapes the window and end puts back the first place, even after a second start', async ($, on) => {
  const record = { place: '10,20,800,600,0' }
  const store = engine(on, record)
  await $.session.start({ cwd: '/x', surface: 'desktop', isInteractive: true })
  expect((await go($, 'start')).text).toContain('choose Window, then Claude')
  record.place = '0,0,1521,1000,0'
  await go($, 'start')
  await go($, 'end')
  expect(record.ran).toBe('end -Place:10,20,800,600,0')
  expect(store.place).toBe('')
  await go($, 'end') // nothing kept: only the zoom
  expect(record.ran).toBe('end')
})

test('it says so when it cannot, and keeps the way back', async ($, on) => {
  const record = { place: '10,20,800,600,1' }
  const store = engine(on, record)
  await $.session.start({ cwd: '/x', surface: 'desktop', isInteractive: true })
  await go($, 'start')
  record.problem = 'not-in-front'
  expect((await go($, 'end')).text).toContain('try again')
  expect(store.place).toBe('10,20,800,600,1')
  expect((await go($, '')).text).toContain('/on-stream start')
  record.os = 'Darwin'
  expect((await go($, 'start')).text).toContain('only works on Windows')
})

test('the app can paint the frog skin', () => {
  expect(unpainted).toBe(undefined)
})

test('start puts the skin on, new chats get it too, and end takes it off', async ($, on) => {
  const record = { place: '10,20,800,600,0' }
  const store = engine(on, record)
  await $.session.start(START)
  expect(record.looks).toBe(undefined) // nothing changes until they ask
  await go($, 'start')
  expect(record.looks.at(-1).backdrop.scene).toBe('frog')
  expect(record.looks.at(-1).style.Text).toBe(undefined) // the window's zoom sizes the words
  expect(store.skin).toBe(true)
  expect(await svg($, 'Backdrop', 'b', { scene: 'frog', plugin: 'stream-guest', glass: { blur: 0, tint: '#000000', opacity: 0.15 } })).toBeDefined()
  await go($, 'end')
  expect(record.looks.at(-1)).toBe(null)
  expect(store.skin).toBe(false)
  store.skin = true // another chat put it on
  await $.turn.start({ text: 'x', turnId: 't' })
  expect(record.looks.at(-1).backdrop.scene).toBe('frog')
})

test('Froooging shows only while Claude works with the skin on', async ($, on) => {
  const record = { place: '10,20,800,600,0' }
  engine(on, record)
  await $.session.start(START)
  await $.turn.start({ text: 'x', turnId: 'a' })
  expect(record.placed).toBe(undefined)
  await $.turn.complete({ answer: '', durationMs: 5, isAborted: false, turnId: 'a', reason: 'answer' })
  await go($, 'start')
  await $.turn.start({ text: 'x', turnId: 'b' })
  await $.turn.start({ text: 'x', turnId: 'c', agentId: 'helper' })
  expect(record.placed.length).toBe(1)
  expect(await isUp($, record.placed[0])).toBe(true)
  await $.turn.complete({ answer: '', durationMs: 5, isAborted: false, turnId: 'b', reason: 'answer' })
  expect(await isUp($, record.placed[0])).toBe(false)
  // A reply that ends before its row is ready leaves no bubble behind.
  record.isSlow = true
  const started = $.turn.start({ text: 'x', turnId: 'd' })
  for (let n = 0; n < 50; n += 1) await Promise.resolve()
  await $.turn.complete({ answer: '', durationMs: 5, isAborted: false, turnId: 'd', reason: 'answer' })
  record.ready()
  await started
  expect(await isUp($, record.placed[1])).toBe(false)
})
