// @ts-nocheck
import { expect, test } from 'claude-code/testing'

function engine(on, record) {
  const store = {}
  on('env.get', () => ({ value: record.os ?? 'Windows_NT' }))
  on('store.get', (_, e) => ({ value: store[e.key], version: 0 }))
  on('store.set', (_, e) => { store[e.key] = e.value; return { value: { isSet: true, version: 1 } } })
  on('command.register', (_, e) => ({ value: { command: e.name } }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.run', () => ({ text: '' }))
  on('process.run', (_, e) => {
    record.ran = e.argv.slice(e.argv.indexOf('-Action') + 1).join(' ')
    const isStart = record.ran.startsWith('start')
    return { value: { exitCode: 0, stderr: '', stdout: JSON.stringify({ done: !record.problem, place: isStart ? record.place : '', problem: record.problem ?? null }) } }
  })
  return store
}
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
