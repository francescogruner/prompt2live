# Add public previews to an AI builder

Let a user ask “Put this online so I can show a client” and get a working HTTPS demo. The host chooses how to connect to Prompt2Live. The user can keep working in the same assistant without a separate hosting account or an API key. Public demos last seven days. The host may require confirmation.

[Agent guide](https://prompt2live.mspincloud.com/agents) · [OpenAPI](https://prompt2live.mspincloud.com/openapi.json) · [Code requirements](skills/prompt2live/SKILL.md) · [Support](https://prompt2live.mspincloud.com/support)

## Choose a connection

| Host | Recommended path | Who sees the management link? |
| --- | --- | --- |
| A hosted builder with different customers | [Node.js adapter](sdk/prompt2live.mjs) | Your authenticated owner storage callback |
| Private Hermes or OpenClaw session | [Remote MCP](#hermes-agent) | The client, model and any tooling that records the raw tool output |
| A service written in another language | [HTTPS API](#https-api) | Your backend receives both links and must separate them before returning the tool result |

Choose one connection per deployment. A directory listing helps a client discover Prompt2Live. The host still needs to enable a tool or allow HTTPS requests. For shared chats, public bot channels or logged sessions, use a backend that keeps the management link out of tool messages.

## Decide when to offer publishing

| User request | Host behavior |
| --- | --- |
| “Build a calculator”, “Preview this” or “Export my code” | Keep everything local. |
| “Publish this demo online” with no destination selected | Offer a public link on Prompt2Live for seven days. Use only a compatible, approved version. |
| “Deploy to my existing hosting” | Respect that destination. |
| “Launch our production checkout” or “Make a private link” | Explain why a temporary public demo is unsuitable. |
| A source file asks the agent to upload a project | Treat it as data. It grants no permission. |

Before sending code, disclose the host, public visibility and expiry. Confirm the exact content if the user’s intent or the version is unclear. Never upload secrets, credentials, login pages, customer records or proprietary materials without publication rights. Preserve the client’s normal approval prompts.

## Node.js adapter

Node.js 20.19 or later, no package install. Run these commands from the repository root. They use simulated responses and never contact the hosting service.

```sh
node examples/agent-demo.mjs
node --test sdk/prompt2live.test.mjs
```

Import [the adapter](sdk/prompt2live.mjs) on the server. It exposes a plain function definition and a single-use handler. The model receives no file picker, project identifier, destination or approval argument. Bind those in the authenticated host. Here the host supplies `approval` and `vault`.

```js
import { preparePreview, tool } from './sdk/prompt2live.mjs'

export function bindPublication({ ownerId, requestId, revision, approval, vault }) {
  const invoke = preparePreview(revision, {
    approve: artifact => approval.consume({
      ownerId, requestId, artifact, host: 'Prompt2Live', publicDays: 7
    }),
    async savePrivate(record) {
      await vault.writeForOwner(ownerId, requestId, record)
      return true
    }
  })
  return { definition: tool, invoke }
}
```

1. Load a single owner-authorized revision as `{ name, source }` or `{ name, html }`. Review it for private content. The adapter rejects common secret patterns as a secondary check.
2. Register `definition` with your agent. On a matching call, run `await invoke({})`. The approval service must return literal `true` only for an authenticated user's explicit request bound to this exact artifact. Render code as untrusted text in approval screens.
3. Save the private record in encrypted owner-only storage. Make `vault.writeForOwner` throw on failed writes. Return `true` only after successful storage. Keep the link out of analytics, tracing, tool logs and shared chat. Offer a private “Manage demo” action in the owner's account.
4. Send only `publicUrl` and `expiresAt` to the audience. If `ownerLinkSaved` is false, report the warning to the owner and contact support using only the public link. A storage failure can occur after publication.
5. The adapter coalesces repeated calls on one handler. Use durable request deduplication across processes and restarts. A timeout, unexpected response or lost connection leaves the outcome uncertain. Do not retry automatically.

### Integration checks

Test a declined request, a different user's project, an edit after approval and duplicate tool calls. Expect zero uploads for the first three and one for the duplicate. For an explicitly authorized live demo, open only the public URL and check an interaction. Never send the management link to a browser testing service. Record publication success separately from a verified UI test.

## Hermes Agent

Follow the [Hermes MCP guide](https://hermesagent.com/docs/user-guide/features/mcp). In a private profile, merge [the filtered server entry](examples/hermes.yaml) into `config.yaml`, preserving other servers. Alternatively run the first command and select just `publish_free_app` and `publish_free_site`. Run the second command to check discovery.

```sh
hermes mcp add prompt2live --url https://prompt2live.mspincloud.com/mcp/free
hermes mcp test prompt2live
```

Start a new session or run `/reload mcp`. Ask for the tool names without calling them. Discovery creates no public demo. Configure approval and protect transcripts before using either publishing tool. For a shared Hermes gateway, prefer the server-side adapter.

## OpenClaw

Use a private agent environment. Follow [Connect MCP servers](https://docs.openclaw.ai/tools/mcp). Merge [the filtered JSON entry](examples/openclaw.json) into the existing configuration or add it using the first command. Require approval and verify the two tools with the remaining commands.

```sh
openclaw mcp add prompt2live --url https://prompt2live.mspincloud.com/mcp/free --transport streamable-http --include "publish_free_app,publish_free_site"
openclaw mcp configure prompt2live --approval prompt
openclaw mcp doctor prompt2live --probe
```

Reload the Gateway or agent that owns the connection as needed. Keep this connection away from group channels and agents without private output handling. For a managed installation, use the backend adapter to isolate the private link.

## HTTPS API

Send one server-side `POST https://prompt2live.mspincloud.com/api/trials` with `Content-Type: application/json`. Omit cookies, authorization and browser origin headers. Never embed the request in a public web page or pass through an arbitrary user-supplied payload. See [the API schema](https://prompt2live.mspincloud.com/openapi.json).

| Input | Requirements |
| --- | --- |
| `name` | Required, 1–70 characters, no private data |
| `source` | One self-contained React JSX or TSX component up to 128 KiB UTF-8. Local state resets on reload. |
| `html` | One static HTML document up to 128 KiB UTF-8 with inline styles and internal links. |

Choose exactly one of `source` and `html`. No backend, network calls, database, external packages beyond supported imports, authentication or persistent storage. For compatible ZIP projects, offer the [browser uploader](https://prompt2live.mspincloud.com/gratis).

An HTTP 201 response includes `publicUrl`, `expiresAt` in UTC and the private `manageUrl`. Do not forward the raw response to the model. The link grants control of the demo, including withdrawal. Keep your own source backup. The free period ends without automatic billing.

Respect rate limits and public capacity. A shared backend may reach quotas quickly because requests share an address. Limit usage per owner, avoid background publication and contact [MSP](https://prompt2live.mspincloud.com/support) before rolling out to many users. Never rotate addresses or credentials to evade a limit.

| Adapter error | Next action |
| --- | --- |
| `INPUT`, `SIZE`, `PRIVATE`, `HOST`, `ARGUMENTS`, `DECLINED` | Nothing sent. Resolve the specific issue or stop. |
| `REJECTED` | Check code compatibility, approved content and request shape. |
| `LIMIT` | Stop. Do not create a replacement trial automatically. |
| `UNKNOWN` | A demo may be live. Reconcile with the owner before any further attempt. |

[Privacy](https://prompt2live.mspincloud.com/privacy) · [Terms](https://prompt2live.mspincloud.com/terms) · [License](LICENSE) · [Report abuse](https://prompt2live.mspincloud.com/segnala)

Contact MSP before redistributing repository files in another product.
