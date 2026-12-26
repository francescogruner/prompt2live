---
name: prompt2live
description: Publish a user-approved React demo or static website over HTTPS for seven days with Prompt2Live. Use when someone asks to put an app online, host a temporary site or share a working public prototype.
---

# Prompt2Live

Respond in the user's language. Build the requested page or React component using the user's own AI session. A request to create, edit, preview, export or explain an app alone does not authorize public hosting. Publish only when the user explicitly requests a public link or deployment for the project in question. Respect client approval prompts.

## Choose a format

- For buttons, filters, calculators, tabs and other local interactions, call publish_free_app once with name (1–70 characters) and source (one UTF-8 React JSX or TSX component up to 128 KiB). Supply raw code without Markdown fences. Import hooks from react. Use a default export named App, self-contained inline styling or a style element, and optional named icons from lucide-react. Use state for in-memory changes. No Tailwind build, remote resources, API calls, additional packages, browser storage or backend. Changes reset on reload. Example source:

```jsx
import React, { useState } from 'react'
export default function App() {
  const [count, setCount] = useState(0)
  return <main><h1>Counter</h1><button onClick={() => setCount(n => n + 1)}>Count {count}</button></main>
}
```

- For static content use publish_free_site once with name and html. Provide a complete UTF-8 document up to 128 KiB with doctype html, html, head, title, charset, viewport, style, body and h1. Only inline CSS, simple inline SVG and internal fragment links. No inputs, scripts, external URLs, image files, fonts, forms or frames.
- Preserve the intended functionality. If a backend, network API, account, payment or unsupported dependency is essential, explain the limitation and get consent before substituting a local demonstration. Never submit authentication screens, secrets, personal data or content the user cannot publish. Do not send project directories or private Studio links to tools.

## Publish and verify

Use the connected free tool when available. No account or payment card is needed. Alternatively an agent with HTTPS access can POST the same single JSON object to https://prompt2live.mspincloud.com/api/trials with Content-Type application/json and no credentials. Send either name and source or name and html. An HTTP 201 response includes publicUrl, manageUrl and expiresAt. Never submit again after ambiguous success. Report errors accurately. Never claim publication without a successful response.

Share the returned publicUrl and exact UTC expiry. Give the owner manageUrl separately in a private channel only. It grants edit and withdrawal access. Never open it, shorten it, include it in public content, share it with another tool or ask the user to paste it into chat. Only the public URL may be used for external verification. When a browser is available, check the main interaction on the public URL before calling it tested. Explain if you verified only the publication response.

If no external calls are available or the user already has a ZIP, deliver the project and direct them to https://prompt2live.mspincloud.com/gratis to preview it locally. ZIP limits are 5 MiB compressed, 10 MiB expanded and 2 MiB for the prepared app. Ask the owner to handle sign-in, registration and any external purchase themselves. Use Studio for subsequent updates or withdrawal. Never republish automatically after expiry or bypass a quota.
