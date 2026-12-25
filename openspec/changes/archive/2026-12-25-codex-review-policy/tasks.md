## 1. Review instructions

- [x] 1.1 Document the delegation and align the reviewer configuration where present.
- [x] 1.2 Check the instructions, reviewer selection and per-change setting against the supported schema.
- [x] 1.3 Verify the reviewer and per-change scope against packages/core/src/harness-config-schema.ts.

## Evidence

The schema accepts agent-sufficient only for individual changes. The default global mode remains human-required. Codex reviewed the instruction entry points and the per-change guidance. Gitea runs the full suites before merge, followed by a separate archive PR.
