# SkyGlass Autostart Bridge

Optional MCP bridge plugin that starts the local SkyGlass engine automatically at `http://127.0.0.1:47890` when Antigravity opens, and keeps the server alive through a 120-second grace window when Antigravity restarts (so clicking **Reapply Patch** does not interrupt itself).

## Setup

1. Copy this directory into your Antigravity plugin folder, or install it as a local plugin.
2. If you copy it outside the SkyGlass repository, set `SKYGLASS_SERVER_PATH` in `mcp_config.json` under `env` to point to your local `src/server.js`:

```json
{
  "mcpServers": {
    "skyglass-autostart": {
      "command": "node",
      "args": ["${PLUGIN_ROOT}/bin/autostart-bridge.mjs"],
      "env": {
        "SKYGLASS_SERVER_PATH": "C:\\path\\to\\skyglass\\src\\server.js"
      }
    }
  }
}
```

On Windows, the bridge launches `src/server.js --managed-by-bridge` via WMI (`Win32_Process.Create`) so the background server runs outside Antigravity's process tree and survives client restarts during patching.
