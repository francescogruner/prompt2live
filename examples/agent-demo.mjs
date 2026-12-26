// Offline walkthrough. Run as a standalone script. All data is fictional.
import assert from 'node:assert/strict'
import { mock } from 'node:test'
import { preparePreview, tool } from '../sdk/prompt2live.mjs'

const draft = {
  name: 'Counter',
  source: `import React, { useState } from 'react'
export default function App() {
  const [count, setCount] = useState(0)
  return <main><h1>Counter</h1><button onClick={() => setCount(n => n + 1)}>Count {count}</button></main>
}`
}
const preview = {
  publicUrl: 'https://site-0000000000000000.p2l.srvdevos.com/',
  expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
  manageUrl: 'https://prompt2live.mspincloud.com/join#' + 'x'.repeat(43)
}
const request = mock.method(globalThis, 'fetch', async (_, options) => {
  assert.deepEqual(JSON.parse(options.body), draft)
  return Response.json(preview, { status: 201 })
})
try {
  console.log('Offline simulation. No external calls. No demo will be created.')
  const ownerInbox = new Map()
  function bind(owner, approvedVersion) {
    return preparePreview(draft, {
      // Simulated host approval record. Production must check authenticated ownership
      // and the exact content the user approved for a seven-day public demo.
      approve: selected => approvedVersion?.name === selected.name &&
        approvedVersion?.source === selected.source,
      async savePrivate(record) {
        // In production, persist in a durable, owner-only vault before returning true.
        ownerInbox.set(owner, record)
        return true
      }
    })
  }
  const denied = bind('test-owner', null)
  await assert.rejects(denied({}), { code: 'DECLINED' })
  assert.equal(request.mock.callCount(), 0)
  console.log('Private preview → no upload.')

  const invoke = bind('test-owner', { ...draft })
  const result = await invoke({})
  assert.equal(request.mock.callCount(), 1)
  assert.equal(ownerInbox.get('test-owner').manageUrl, preview.manageUrl)
  assert.equal(JSON.stringify(result).includes(preview.manageUrl), false)
  console.log('Simulated tool result for', tool.name, result)
  console.log('Only the owner inbox received the mock management link.')
} finally {
  mock.restoreAll()
}
