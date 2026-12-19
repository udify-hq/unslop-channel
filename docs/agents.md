# Use Unslop from your AI agent

[Back to the README](../README.md)

The skills contain the procedure; the engine does the scoring.

The quickest way is to paste this into your agent and let it do the install:

```text
Install the channel-check and video-gate skills from https://github.com/udify-hq/unslop-channel, then check my channel @yourchannel.
```

<details>
<summary><strong>Claude Code</strong></summary>

```text
/plugin marketplace add udify-hq/unslop-channel
/plugin install unslop-channel@unslop
```

Installs the `channel-check` and `video-gate` skills and the MCP server.

</details>

<details>
<summary><strong>Codex, Grok, Cursor, Gemini CLI and other agents that read Agent Skills</strong></summary>

```bash
npx skills@latest add udify-hq/unslop-channel
```

The skills call the CLI through `npx`, so nothing else is needed.

Each skill is a plain folder with a `SKILL.md`, so copying also works. Grok Build, for example, reads `~/.grok/skills/` and `~/.agents/skills/`:

```bash
git clone https://github.com/udify-hq/unslop-channel && cp -r unslop-channel/skills/* ~/.agents/skills/
```

</details>

<details>
<summary><strong>Any MCP client</strong></summary>

```json
{
  "mcpServers": {
    "unslop-channel": { "command": "npx", "args": ["-y", "unslop-channel", "mcp"] }
  }
}
```

Tools: `audit_channel`, `check_video_draft`, `compare_scripts`, `explain_signal`. All read-only.

The server is listed on [Glama](https://glama.ai/mcp/servers/udify-hq/unslop-channel), where you can browse its tools and its quality score before installing, and on the official MCP Registry as `io.github.udify-hq/unslop-channel`.

</details>

Then ask: *"Check my channel @handle"* or *"Check my draft in drafts/my-video"*.

To make your agent run the gate without being asked, paste [examples/AGENTS-snippet.md](../examples/AGENTS-snippet.md) into your production repo.
