---
"@openspec-ui/server": patch
"@openspec-ui/cli": patch
"openspec-ui-vscode": patch
---

The local Workbench server now uses a patched WebSocket library to prevent malformed frames from blocking the server or exhausting memory. This also covers the server launched by the CLI and the optional local server in VS Code.
