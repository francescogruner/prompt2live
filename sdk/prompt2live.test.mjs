import test from 'node:test'
import assert from 'node:assert/strict'
import { preparePreview, tool } from './prompt2live.mjs'

const site = { name: 'A', html: '<!doctype html><html><body>Offline test</body></html>' }
const app = { name: 'B', source: 'export default function App() { return <h1>Demo</h1> }' }
const response = {
  publicUrl: 'https://site-0123456789abcdef.p2l.srvdevos.com/',
  expiresAt: '2030-01-02T03:04:05.000Z',
  manageUrl: 'https://prompt2live.mspincloud.com/join#' + 'x'.repeat(43)
}
const host = { approve: () => true, savePrivate: () => true }
function network(t, handler = () => Response.json(response, { status: 201 })) {
  return t.mock.method(globalThis, 'fetch', handler).mock
}

for (const project of [site, app]) {
  test('sends only the exact approved ' + (project.html ? 'HTML' : 'React') + ' version', async t => {
    const calls = network(t)
    const approve = t.mock.fn(async () => true)
    const savePrivate = t.mock.fn(async () => true)
    const initial = { ...project, token: 'unrelated', metadata: { directory: 'private' } }
    const invoke = preparePreview(initial, { approve, savePrivate })
    initial.name = 'Edited'
    const [result, second] = await Promise.all([invoke({}), invoke()])
    assert.deepEqual(second, result)
    assert.equal(calls.callCount(), 1)
    assert.equal(approve.mock.callCount(), 1)
    assert.deepEqual(approve.mock.calls[0].arguments[0], project)
    assert.ok(Object.isFrozen(approve.mock.calls[0].arguments[0]))
    const [url, options] = calls.calls[0].arguments
    assert.equal(url, 'https://prompt2live.mspincloud.com/api/trials')
    assert.equal(options.method, 'POST')
    assert.equal(options.redirect, 'error')
    assert.equal(options.credentials, 'omit')
    assert.deepEqual(options.headers, { 'Content-Type': 'application/json' })
    assert.deepEqual(JSON.parse(options.body), project)
    assert.equal(savePrivate.mock.callCount(), 1)
    assert.deepEqual(savePrivate.mock.calls[0].arguments[0], response)
    assert.deepEqual(result, { publicUrl: response.publicUrl, expiresAt: response.expiresAt, ownerLinkSaved: true })
  })
}

test('model cannot supply approval, private links or different code', async t => {
  const calls = network(t)
  assert.deepEqual(tool.parameters, { type: 'object', properties: {}, additionalProperties: false })
  const invoke = preparePreview(site, host)
  for (const args of [null, [], { approved: true }, { manageUrl: response.manageUrl }, app]) {
    await assert.rejects(invoke(args), { code: 'ARGUMENTS' })
  }
  assert.equal(calls.callCount(), 0)
})

test('requires a private owner destination and explicit trusted approval', async t => {
  const calls = network(t)
  assert.throws(() => preparePreview(site, { approve: () => true }), { code: 'HOST' })
  assert.throws(() => preparePreview(site, { savePrivate: () => true }), { code: 'HOST' })
  for (const approve of [() => false, () => 'yes', async () => { throw Error(response.manageUrl) }]) {
    await assert.rejects(preparePreview(app, { ...host, approve })(), { code: 'DECLINED' })
  }
  assert.equal(calls.callCount(), 0)
})

test('rejects malformed, oversized UTF-8 and common sensitive inputs without sending', async t => {
  const calls = network(t)
  for (const project of [null, { name: 'A' }, { ...app, html: '' }, { ...site, source: null },
    { ...site, name: ' ' }, { ...app, name: 'a'.repeat(71) }, { ...app, source: '\ud800' }]) {
    assert.throws(() => preparePreview(project, host), { code: 'INPUT' })
  }
  assert.throws(() => preparePreview({ ...site, html: 'é'.repeat(65537) }, host), { code: 'SIZE' })
  assert.doesNotThrow(() => preparePreview({ ...site, html: 'é'.repeat(65536) }, host))
  for (const text of [response.manageUrl, '<input type="password">', 'api_key = "example-test-value"']) {
    assert.throws(() => preparePreview({ ...app, source: text }, host), { code: 'PRIVATE' })
    assert.throws(() => preparePreview({ ...site, name: text.slice(-60) }, host), { code: 'PRIVATE' })
  }
  assert.equal(calls.callCount(), 0)
})

for (const [status, code] of [[422, 'REJECTED'], [429, 'LIMIT'], [500, 'UNKNOWN'], [200, 'UNKNOWN']]) {
  test('sanitizes ' + status + ' and never automatically retries', async t => {
    const calls = network(t, () => new Response(response.manageUrl, { status }))
    const invoke = preparePreview(site, host)
    for (let i = 0; i < 2; i++) {
      await assert.rejects(invoke(), error => error.code === code && error.status === status &&
        !String(error).includes(response.manageUrl))
    }
    assert.equal(calls.callCount(), 1)
  })
}

test('transport errors never reach the model or trigger retries', async t => {
  const calls = network(t, () => { throw Error(response.manageUrl) })
  const invoke = preparePreview(app, host)
  await assert.rejects(invoke(), e => e.code === 'UNKNOWN' && !String(e).includes(response.manageUrl))
  await assert.rejects(invoke(), { code: 'UNKNOWN' })
  assert.equal(calls.callCount(), 1)
})

test('rejects unexpected URLs and dates before handing off any result', async t => {
  const invalid = [
    { publicUrl: response.manageUrl }, { publicUrl: response.publicUrl + '#owner' },
    { manageUrl: 'https://example.org/' }, { expiresAt: response.manageUrl }, { expiresAt: [response.expiresAt] }
  ]
  const savePrivate = t.mock.fn()
  network(t, () => Response.json({ ...response, ...invalid.pop() }, { status: 201 }))
  while (invalid.length) await assert.rejects(preparePreview(app, { ...host, savePrivate })(), { code: 'UNKNOWN' })
  assert.equal(savePrivate.mock.callCount(), 0)
})

test('failed owner storage still reports live URL and a safe warning', async t => {
  const calls = network(t)
  for (const savePrivate of [() => undefined, () => { throw Error(response.manageUrl) }]) {
    const result = await preparePreview(app, { ...host, savePrivate })()
    assert.equal(result.ownerLinkSaved, false)
    assert.equal(result.publicUrl, response.publicUrl)
    assert.match(result.warning, /Do not republish/)
    assert.ok(!JSON.stringify(result).includes(response.manageUrl))
  }
  assert.equal(calls.callCount(), 2)
})
