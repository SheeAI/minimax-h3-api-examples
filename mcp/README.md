# vgenv Video MCP

[Setup and OAuth](https://vgenv.com/mcp) · [API details](https://vgenv.com/en/minimax-h3-api) · [Revoke access](https://vgenv.com/mcp/connections)

This is a hosted Streamable HTTP server. This directory contains registry metadata and an optional agent skill. No local backend or API key is required.

```sh
codex mcp add vgenv-video --url https://api.vgenv.com/mcp
codex mcp login vgenv-video
```

Start with “Quote a 5-second 768p video of mist over a lake. Do not generate it.” Check the project, currency and amount before authorizing a paid request. Only grant create access to trusted clients. The server checks OAuth scopes and the spending limit on a request. The client must ask for consent before creating a paid job. Signed result URLs are private.
