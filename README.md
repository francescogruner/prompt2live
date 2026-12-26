# Prompt2Live

Turn a React prototype or a single HTML page into a public HTTPS demo for **seven days**, straight from your AI. No signup, card or API key is required for the trial. Your AI provider’s own usage limits and costs still apply.

[Try it in your browser](https://prompt2live.mspincloud.com/gratis) · [Connect an agent · EN / IT](https://prompt2live.mspincloud.com/plugin#connect)

## Add publishing to your AI product

Offer a seven-day public link when someone asks to put a prototype online. The host can integrate once, so users can publish without installing a connector themselves. The [Node.js adapter](sdk/prompt2live.mjs) binds the approved version, keeps management links out of model responses and handles duplicate calls on the same request. Try the offline walkthrough with `node examples/agent-demo.mjs`.

[Integration guide](AGENT-INTEGRATION.md) · [Agent quickstart](https://prompt2live.mspincloud.com/agents) · [OpenAPI](https://prompt2live.mspincloud.com/openapi.json)

## Ask your AI

> Build a mobile-friendly color palette in React with a shuffle button. Show me the draft and wait for approval.

After checking the draft, you can say

> Publish this version publicly with Prompt2Live for seven days. Give me the public link and expiry. Keep my private management link out of public content.

## Connect once

Choose one method. The free MCP server uses Streamable HTTP at `https://prompt2live.mspincloud.com/mcp/free`. Select no authentication and keep the client’s normal confirmation prompts enabled. This repository provides integration files and documentation. No local server, install hook or background process is required.

| Client | Setup |
| --- | --- |
| [VS Code with GitHub Copilot](https://vscode.dev/redirect?url=vscode%3Amcp%2Finstall%3F%257B%2522name%2522%253A%2522prompt2live%2522%252C%2522type%2522%253A%2522http%2522%252C%2522url%2522%253A%2522https%253A%252F%252Fprompt2live.mspincloud.com%252Fmcp%252Ffree%2522%257D) | Open the link to review the connection, or merge [the server entry](examples/vscode.mcp.json) into `.vscode/mcp.json`. |
| [Cursor](https://cursor.com/install-mcp?name=prompt2live&config=eyJ1cmwiOiJodHRwczovL3Byb21wdDJsaXZlLm1zcGluY2xvdWQuY29tL21jcC9mcmVlIn0%3D) | Review and install the server or merge [this entry](examples/cursor.mcp.json) into `.cursor/mcp.json`. |
| Claude Code | `claude mcp add --transport http prompt2live https://prompt2live.mspincloud.com/mcp/free` |
| Codex | Use the marketplace commands below or add [this entry](examples/codex.toml) to `~/.codex/config.toml` for MCP only. |
| Gemini CLI | `gemini mcp add --scope user --transport http prompt2live https://prompt2live.mspincloud.com/mcp/free` or use [the settings example](examples/gemini.settings.json). Run `gemini mcp list` in a trusted project. |
| Cline | In MCP Servers, add a remote HTTP server called prompt2live with the URL above. |
| Hermes Agent | Merge [the entry](examples/hermes.yaml) into your Hermes config.yaml. Check with `hermes mcp test prompt2live`. |
| OpenClaw | Follow [the private agent setup](AGENT-INTEGRATION.md#openclaw) to configure [the server](examples/openclaw.json) and require approval. |
| OpenCode | Merge [the MCP entry](examples/opencode.json) into your OpenCode configuration. |
| Claude and ChatGPT | If your account allows custom remote MCP connectors, use the URL above. Availability depends on your client and workspace. This project is independently distributed. |
| Other agents | Read [SKILL.md](skills/prompt2live/SKILL.md) for the HTTPS API and limits. If the agent cannot call external services, upload a ZIP or file on the [web](https://prompt2live.mspincloud.com/gratis). |

### Codex CLI

```sh
codex plugin marketplace add francescogruner/prompt2live
codex plugin add prompt2live@mspincloud
```

Restart Codex after installing. If you see an unexpected OAuth prompt from direct MCP registration, cancel it and use the plugin or the TOML entry. The separate private Studio endpoint requires a login. The [official MCP registry entry](https://registry.modelcontextprotocol.io/v0.1/servers/com.mspincloud.prompt2live%2Fprompt2live/versions/latest) covers free publishing.

### Install the skill instead

For agents compatible with the [skills CLI](https://skills.sh/docs), inspect the skill before selecting a destination.

```sh
npx skills add francescogruner/prompt2live --skill prompt2live
```

For the Claude Code plugin including the skill and the MCP server, use the following commands in Claude Code.

```text
/plugin marketplace add francescogruner/prompt2live
/plugin install prompt2live@mspincloud
```

For the Gemini CLI extension, use the following command.

```sh
gemini extensions install https://github.com/francescogruner/prompt2live
```

Avoid adding the same server twice. Refresh the client and check that it lists both publishing tools. No demo is created during discovery.

## What gets published

- **publish_free_app** accepts a name and a self-contained React JSX or TSX component. Local buttons, filters and counters work. State resets on reload. External requests, persistent storage, logins, payment flows and server-side code are unavailable.
- **publish_free_site** accepts a name and a complete HTML document with inline CSS. Use it for static content.
- Each MCP input is limited to 128 KiB of code. The [browser uploader](https://prompt2live.mspincloud.com/gratis) also supports compatible ZIP projects. Publishing is subject to quotas and anti-abuse limits.

A tool call sends the selected code to Prompt2Live and makes the demo public. Only publish on an explicit request. Exclude secrets, private data and any material you cannot share. Use a private conversation. Only share the public URL. The management link grants control of the demo, including withdrawal. Keep it private and keep your own source backup. The free trial ends without automatic billing.

[Privacy](https://prompt2live.mspincloud.com/privacy) · [Terms](https://prompt2live.mspincloud.com/terms) · [Support](https://prompt2live.mspincloud.com/support) · [Report abuse](https://prompt2live.mspincloud.com/segnala)

Published by Francesco Gruner, MSP In Cloud.
