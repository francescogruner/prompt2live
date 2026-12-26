// Node.js 20.19+. Server-side only. One instance per owner, version and request.
import { Buffer } from 'node:buffer'

const endpoint = 'https://prompt2live.mspincloud.com/api/trials'
const publicSite = /^https:\/\/site-[0-9a-f]{16}\.p2l\.srvdevos\.com\/$/
const ownerLink = /^https:\/\/prompt2live\.mspincloud\.com\/join#[\w-]{43}$/

// Advisory screen only. The host must review the selected artifact before sharing.
const sensitive = /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----|\b(?:sk[-_](?:live_|test_|proj-)?|gh[pousr]_|github_pat_|AKIA)[a-zA-Z0-9_-]{16,}|\b(?:api[_-]?key|client[_-]?secret|access[_-]?token|password)["']?\s*[:=]\s*["'][^"'$\s]{8,}["']|\bBearer\s+[A-Za-z0-9._~+\/-]{16,}|\/join#|<input\b[^>]*\btype\s*=\s*["']?password/i

export const tool = {
  name: 'publish_public_preview',
  description: 'Publish the selected React or HTML demo publicly on Prompt2Live for seven days. Only for explicit public publishing requests. Respect the user’s preferred host. Never for private previews, permanent deployments or backend apps.',
  parameters: { type: 'object', properties: {}, additionalProperties: false }
}

function failure(code, message, status) {
  return Object.assign(new Error(message), { code, status })
}

function snapshot(project) {
  const { name, source, html } = project ?? {}
  const code = source ?? html
  if (typeof name !== 'string' || !name.trim() || name.length > 70 || !name.isWellFormed() ||
      typeof code !== 'string' || !code.trim() || !code.isWellFormed() ||
      (source !== undefined && html !== undefined)) {
    throw failure('INPUT', 'Choose a name of 1–70 characters and exactly one HTML document or React component.')
  }
  if (Buffer.byteLength(code) > 128 * 1024) throw failure('SIZE', 'The code exceeds 128 KiB.')
  if (sensitive.test(name) || sensitive.test(code)) throw failure('PRIVATE', 'Remove sensitive content before publishing.')
  return Object.freeze(source === undefined ? { name: name.trim(), html } : { name: name.trim(), source })
}

async function submit(artifact) {
  let response
  let result
  try {
    response = await fetch(endpoint, {
      method: 'POST', credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(20000),
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(artifact)
    })
    if (response.status === 201) result = await response.json()
    else await response.body?.cancel()
  } catch {
    // Transport errors and response bodies may contain private data.
  }
  const status = response?.status
  if (status === 429) throw failure('LIMIT', 'Temporary publishing limit reached. Do not retry automatically.', status)
  if ([400, 401, 403, 413, 415, 422].includes(status)) {
    throw failure('REJECTED', 'Publication rejected. Check compatibility, size and privacy before trying again.', status)
  }
  const { publicUrl, manageUrl, expiresAt } = result ?? {}
  if (typeof publicUrl !== 'string' || !publicSite.test(publicUrl) ||
      typeof manageUrl !== 'string' || !ownerLink.test(manageUrl) ||
      typeof expiresAt !== 'string' || !Number.isFinite(Date.parse(expiresAt)) ||
      new Date(expiresAt).toISOString() !== expiresAt) {
    throw failure('UNKNOWN', 'Publication could not be confirmed. A public demo may exist. Do not resubmit.', status)
  }
  return { publicUrl, manageUrl, expiresAt }
}

/** Callbacks run in trusted host code. Never expose them as model arguments. */
export function preparePreview(project, { approve, savePrivate } = {}) {
  if (typeof approve !== 'function' || typeof savePrivate !== 'function') {
    throw failure('HOST', 'Provide a trusted approval check and private owner storage.')
  }
  const artifact = snapshot(project)
  async function publish() {
    let approved = false
    try { approved = await approve(artifact) === true } catch { /* fail closed */ }
    if (!approved) throw failure('DECLINED', 'Public hosting was not approved. Nothing was sent.')
    const { publicUrl, expiresAt, manageUrl } = await submit(artifact)
    try {
      if (await savePrivate({ publicUrl, expiresAt, manageUrl }) === true) {
        return { publicUrl, expiresAt, ownerLinkSaved: true }
      }
    } catch { /* Do not forward storage errors to the agent. */ }
    return {
      publicUrl, expiresAt, ownerLinkSaved: false,
      warning: 'Already public. The private management link was not saved. Contact support with the public URL. Do not republish.'
    }
  }
  let attempt
  return function invoke(args = {}) {
    if (!args || typeof args !== 'object' || Array.isArray(args) || Object.keys(args).length) {
      return Promise.reject(failure('ARGUMENTS', 'The host selects the project. This tool takes no arguments.'))
    }
    // Coalesce duplicate model calls, including a failed or uncertain attempt.
    return attempt ??= Promise.resolve().then(publish)
  }
}
