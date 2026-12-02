// 1.4 Contract test: the server correctly serializes/deserializes every
// `Event` variant from the `execution-core` protocol, over real HTTP/WS
// connections (not a node:http mock) — the `AgentRunner` registry is
// substituted with a fake one, so this test does not require real CLI
// agents (see tasks.md 3.1 for a separate live smoke test with a real agent).

import { execFile } from "node:child_process";
import { EventEmitter } from "node:events";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import WebSocket from "ws";

// The "chain" contract test below needs `HarnessChainRunner`'s
// `determineStartStage` to resolve without a real `openspec` CLI on PATH —
// mock `cross-spawn` the same way `packages/core/src/harness-chain-
// runner.test.ts` does, rather than the real binary.
class FakeChildProcess extends EventEmitter {
  stdout = new EventEmitter();
  stderr = new EventEmitter();
}
const spawnMock = vi.fn();
vi.mock("cross-spawn", () => ({
  default: (...args: unknown[]) => spawnMock(...args),
}));
function mockCliJson(stdout: unknown): void {
  spawnMock.mockImplementationOnce(() => {
    const child = new FakeChildProcess();
    queueMicrotask(() => {
      child.stdout.emit("data", Buffer.from(JSON.stringify(stdout), "utf8"));
      child.emit("close", 0);
    });
    return child;
  });
}
import {
  DEFAULT_AGENT_ID,
  EnrolmentRefusedError,
  FileAuditLog,
  auditLogPath,
  createAgentRunner,
  createFileRunLogs,
  getCoreVersion,
  OpenSpecCliCompatibilityError,
  WorkbenchRunJournal,
  captureCheckpoint,
  finalizeCheckpoint,
  serializeCheckpoint,
  type AgentAdapter,
  type AgentRunner,
  type Command,
  type Event,
} from "@openspec-ui/core";

const SERVER_VERSION: string = (createRequire(import.meta.url)("../package.json") as { version: string }).version;
const execFileAsync = promisify(execFile);
import { createServer, type OpenSpecUiServer } from "./server.js";

const statusChangeMock = vi.fn();
const listChangesMock = vi.fn();
const listSpecsMock = vi.fn();
const initOpenSpecMock = vi.fn();
const detectAvailableAgentsMock = vi.fn();
const confirmEnrolmentForMock = vi.fn();
const readChangeStandingsMock = vi.fn();
const readChangeStagesMock = vi.fn();
vi.mock("@openspec-ui/core", async () => {
  const actual = await vi.importActual<typeof import("@openspec-ui/core")>("@openspec-ui/core");
  return {
    ...actual,
    statusChange: (...args: unknown[]) => statusChangeMock(...args),
    listChanges: (...args: unknown[]) => listChangesMock(...args),
    listSpecs: (...args: unknown[]) => listSpecsMock(...args),
    confirmEnrolmentFor: (...args: unknown[]) => confirmEnrolmentForMock(...args),
    readChangeStandings: (...args: unknown[]) => readChangeStandingsMock(...args),
    readChangeStagesOfWorkspace: (...args: unknown[]) => readChangeStagesMock(...args),
    initOpenSpec: (...args: unknown[]) => initOpenSpecMock(...args),
    detectAvailableAgents: (...args: unknown[]) => detectAvailableAgentsMock(...args),
  };
});

function fakeRunner(events: Event[]): AgentRunner {
  return {
    async *run(): AsyncIterable<Event> {
      for (const event of events) yield event;
    },
  };
}

const ALL_EVENT_VARIANTS: Event[] = [
  { kind: "started", runId: "run-1", timestamp: "t1", command: "implement", cwd: "/repo" },
  { kind: "stdout", runId: "run-1", timestamp: "t2", chunk: "building...\n" },
  { kind: "stderr", runId: "run-1", timestamp: "t3", chunk: "warning\n" },
  { kind: "progress", runId: "run-1", timestamp: "t4", message: "3/7" },
  // acp-agent-adapters: additive, non-terminal — a thin pass-through, no
  // server-side special-casing, same as every kind above (ADR 0001).
  { kind: "agentUpdate", runId: "run-1", timestamp: "t4a", update: { sessionUpdate: "plan", entries: [] } },
  { kind: "permissionRequest", runId: "run-1", timestamp: "t4b", requestId: "perm-1", description: "Write to x" },
  // a-change-is-run-from-its-card 1.3: non-terminal, carried like the rest.
  { kind: "stopRequested", runId: "run-1", timestamp: "t4c", reason: "wrong branch", by: "ada@example.com", outcome: "asked" },
  { kind: "usageReported", runId: "run-1", timestamp: "t4d", usage: {
    inputTokens: 12, outputTokens: 3, cacheReadInputTokens: 86656, thoughtTokens: 2,
    byModel: { "reported-model": { inputTokens: 12, outputTokens: 3, cacheReadInputTokens: 86656, cacheCreationInputTokens: 0, thoughtTokens: 2 } },
    byModelAttribution: "current-model",
  } },
  { kind: "completed", runId: "run-1", timestamp: "t5", summary: "diff --git a/x b/x" },
  { kind: "failed", runId: "run-1", timestamp: "t6", reason: "boom" },
  { kind: "cancelled", runId: "run-1", timestamp: "t7" },
];

const implementCommand: Command = {
  kind: "implement",
  cwd: "/workspace/repo",
  runId: "run-1",
  agentId: "fake-agent",
  context: { changeDir: "/workspace/repo/openspec/changes/x" },
};

const statusCommand: Command = {
  kind: "status",
  cwd: "/workspace/repo",
  runId: "run-status",
  agentId: "fake-agent",
  context: { changeDir: "/workspace/repo/openspec/changes/x" },
};

let server: OpenSpecUiServer;
let baseUrl: string;
let wsUrl: string;
const tempDirs: string[] = [];
const ACCESS_TOKEN = "server-test-token";
const JSON_HEADERS = {
  "content-type": "application/json",
  "x-openspec-ui-token": ACCESS_TOKEN,
};

async function createTempWorkspace(): Promise<string> {
  const dir = await mkdtemp(path.join(os.tmpdir(), "openspec-ui-server-test-"));
  tempDirs.push(dir);
  return dir;
}

async function startServer(runners: Map<string, AgentRunner>) {
  server = createServer({
    workspaceRoot: "/workspace/repo",
    host: "127.0.0.1",
    port: 0,
    runners,
    accessToken: ACCESS_TOKEN,
    allowExternalCwd: true,
  });
  const address = await server.listen();
  baseUrl = `http://127.0.0.1:${address.port}`;
  wsUrl = `ws://127.0.0.1:${address.port}/api/ws`;
}

/** A WebSocket `implement` run's "completed" event reaches the test's
 * client as soon as the fake agent's event stream ends — before the
 * server has finished its own async side effects for that same run
 * (WorkbenchRecoveryService.runMutating awaits persist() only *after*
 * scheduler.start(...).completion resolves, which is itself after the
 * "completed" event has already gone out over the socket). A test can
 * therefore reach this afterEach and call rm() on the temp workspace
 * while the server is still mid-write to its .openspec-ui/ journal file
 * inside it — a real, reproducible race (ENOTEMPTY/EBUSY on rmdir, seen
 * on both Windows and Linux CI), not something the client should have to
 * synchronize on (it has no business knowing about server-internal
 * journal persistence). Retrying rm() a few times is the correct fix
 * here, not delaying the "completed" event or the client's done promise
 * — both would add artificial latency to real usage for a test-only
 * concern. */
async function rmWithRetry(dir: string, attempts = 5): Promise<void> {
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      await rm(dir, { recursive: true, force: true });
      return;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (attempt === attempts || (code !== "ENOTEMPTY" && code !== "EBUSY" && code !== "EPERM")) throw error;
      await new Promise((resolve) => setTimeout(resolve, 50 * attempt));
    }
  }
}

afterEach(async () => {
  statusChangeMock.mockReset();
  listChangesMock.mockReset();
  listSpecsMock.mockReset();
  initOpenSpecMock.mockReset();
  detectAvailableAgentsMock.mockReset();
  await server?.close();
  await Promise.all(tempDirs.splice(0).map((dir) => rmWithRetry(dir)));
});

describe("server — REST /api/status", () => {
  beforeEach(async () => {
    await startServer(new Map([["fake-agent", fakeRunner(ALL_EVENT_VARIANTS)]]));
  });

  it("returns every event variant produced by the resolved AgentRunner", async () => {
    const res = await fetch(`${baseUrl}/api/status`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify(statusCommand),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { events: Event[] };
    expect(body.events).toEqual(ALL_EVENT_VARIANTS);
  });

  it("returns 400 for a malformed body", async () => {
    const res = await fetch(`${baseUrl}/api/status`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ not: "a command" }),
    });
    expect(res.status).toBe(400);
  });

  it("returns 400 for an unknown agentId", async () => {
    const res = await fetch(`${baseUrl}/api/status`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ...statusCommand, agentId: "does-not-exist" }),
    });
    expect(res.status).toBe(400);
  });

  it("binds to 127.0.0.1 by default, not 0.0.0.0", () => {
    const address = server.httpServer.address();
    expect(address && typeof address === "object" ? address.address : address).toBe("127.0.0.1");
  });

  it("serves canonical requirement history through the authenticated route", async () => {
    const dir = await createTempWorkspace();
    const canonical = path.join(dir, "openspec", "specs", "checkout");
    await mkdir(canonical, { recursive: true });
    await writeFile(path.join(canonical, "spec.md"), "# Checkout\n### Requirement: Address validation\n#### Scenario: An empty postal code\n");
    const http = (body: unknown, headers: HeadersInit = JSON_HEADERS) => fetch(`${baseUrl}/api/requirement-history`, {
      method: "POST", headers, body: JSON.stringify(body),
    });
    const input = { cwd: dir, capability: "checkout", requirement: "Address validation" };
    expect((await http(input, { "content-type": "application/json" })).status).toBe(401);
    const response = await http(input);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ capability: "checkout", requirements: ["Address validation"],
      source: { file: "openspec/specs/checkout/spec.md", line: 2, scenarios: ["An empty postal code"] }, changes: [] });
    expect((await http({ ...input, capability: "../checkout" })).status).toBe(422);
  });

  it("returns 400 for malformed /api/overview request body", async () => {
    const res = await fetch(`${baseUrl}/api/overview`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd: "" }),
    });
    expect(res.status).toBe(400);
  });

  it("returns startup workspaceRoot for authenticated clients", async () => {
    const authorized = await fetch(`${baseUrl}/api/workspace-root`, {
      method: "GET",
      headers: { "x-openspec-ui-token": ACCESS_TOKEN },
    });
    expect(authorized.status).toBe(200);
    expect(await authorized.json()).toEqual({ workspaceRoot: path.resolve("/workspace/repo") });

    const unauthorized = await fetch(`${baseUrl}/api/workspace-root`, {
      method: "GET",
    });
    expect(unauthorized.status).toBe(401);
  });

  it("returns core and server package versions for /api/versions", async () => {
    const res = await fetch(`${baseUrl}/api/versions`, {
      method: "GET",
      headers: { "x-openspec-ui-token": ACCESS_TOKEN },
    });
    expect(res.status).toBe(200);
    const payload = await res.json();
    expect(payload).toEqual({ core: getCoreVersion(), server: SERVER_VERSION });
  });

  it("returns synthesized protocol events for /api/status-json", async () => {
    statusChangeMock.mockResolvedValueOnce({
      changeName: "x",
      schemaName: "spec-driven",
      progress: { total: 3, complete: 2, remaining: 1 },
      artifacts: [],
      root: { path: "/workspace/repo", source: "nearest" },
    });

    const res = await fetch(`${baseUrl}/api/status-json`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify(statusCommand),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as { events: Event[] };
    expect(body.events[0]).toMatchObject({ kind: "started", runId: statusCommand.runId });
    expect(body.events[1]).toMatchObject({ kind: "stdout", runId: statusCommand.runId });
    expect(body.events[2]).toMatchObject({ kind: "completed", runId: statusCommand.runId });
  });

  it("returns synthesized protocol events for /api/command-json list", async () => {
    listChangesMock.mockResolvedValueOnce({
      changes: [
        {
          name: "direct-openspec-mode",
          completedTasks: 1,
          totalTasks: 1,
          lastModified: "2026-08-05T00:00:00.000Z",
          status: "complete",
        },
      ],
      root: { path: "/workspace/repo", source: "nearest" },
    });

    const res = await fetch(`${baseUrl}/api/command-json`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ ...statusCommand, kind: "list" }),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as { events: Event[] };
    expect(body.events[0]).toMatchObject({ kind: "started", runId: statusCommand.runId, command: "list" });
    expect(body.events[1]).toMatchObject({ kind: "stdout", runId: statusCommand.runId });
    expect(body.events[2]).toMatchObject({ kind: "completed", runId: statusCommand.runId });
  });

  it("lists archived change names in the overview, independent of listChanges", async () => {
    const cwd = await createTempWorkspace();
    const changeDir = path.join(cwd, "openspec", "changes", "archive", "old-change");
    await mkdir(changeDir, { recursive: true });
    await writeFile(path.join(changeDir, "tasks.md"), "- [x] Done\n- [ ] Not done\n");
    await writeFile(path.join(cwd, "openspec", "config.yaml"), "schema: spec-driven\n");
    listChangesMock.mockResolvedValueOnce({ changes: [], root: { path: cwd, source: "nearest" } });
    listSpecsMock.mockResolvedValueOnce({ specs: [], root: { path: cwd, source: "nearest" } });

    const res = await fetch(`${baseUrl}/api/overview`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      archivedChanges: string[];
      archivedChangeSummaries: Array<{ name: string; completedTasks: number; totalTasks: number; lastModified: string }>;
    };
    expect(body.archivedChanges).toEqual(["old-change"]);
    expect(body.archivedChangeSummaries).toHaveLength(1);
    expect(body.archivedChangeSummaries[0]).toMatchObject({
      name: "old-change",
      completedTasks: 1,
      totalTasks: 2,
    });
    expect(typeof body.archivedChangeSummaries[0]?.lastModified).toBe("string");
  });

  it("returns overview with canInitialize=true for workspace without OpenSpec artifacts", async () => {
    const cwd = await createTempWorkspace();

    const res = await fetch(`${baseUrl}/api/overview`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      changes: unknown[];
      specs: unknown[];
      initialization: { hasOpenSpecDir: boolean; hasInitializationArtifacts: boolean; canInitialize: boolean };
    };
    expect(body.changes).toEqual([]);
    expect(body.specs).toEqual([]);
    expect(body.initialization).toEqual({
      hasOpenSpecDir: false,
      hasInitializationArtifacts: false,
      canInitialize: true,
    });
  });

  it("returns actionable guidance for incompatible OpenSpec CLI JSON", async () => {
    const cwd = await createTempWorkspace();
    await mkdir(path.join(cwd, "openspec"), { recursive: true });
    await writeFile(path.join(cwd, "openspec", "config.yaml"), "schema: spec-driven\n", "utf8");
    listChangesMock.mockRejectedValueOnce(new OpenSpecCliCompatibilityError(
      "incompatible-output",
      "list --json",
      "changes[] and root",
      '{"changes":{}}',
    ));
    listSpecsMock.mockResolvedValueOnce({ specs: [], root: { path: cwd, source: "nearest" } });

    const response = await fetch(`${baseUrl}/api/overview`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: expect.stringContaining("Update OpenSpec CLI or OpenSpec Workbench to compatible versions"),
    });
  });

  it("initializes OpenSpec when tools are provided", async () => {
    const cwd = await createTempWorkspace();
    initOpenSpecMock.mockImplementationOnce(async () => {
      await mkdir(path.join(cwd, "openspec", "changes"), { recursive: true });
      await mkdir(path.join(cwd, "openspec", "specs"), { recursive: true });
      await writeFile(path.join(cwd, "openspec", "config.yaml"), "# test\n", "utf8");
      return { stdout: "ok", stderr: "" };
    });

    const res = await fetch(`${baseUrl}/api/openspec/init`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, tools: ["github-copilot", "codex"] }),
    });

    expect(res.status).toBe(200);
    expect(initOpenSpecMock).toHaveBeenCalledWith({ cwd }, { tools: ["github-copilot", "codex"] });
    const body = (await res.json()) as {
      initialization: { hasOpenSpecDir: boolean; hasInitializationArtifacts: boolean; canInitialize: boolean };
    };
    expect(body.initialization.hasInitializationArtifacts).toBe(true);
    expect(body.initialization.canInitialize).toBe(false);
  });

  // agents-are-told-how-work-is-done-here 2.2.
  it("writes how work is done here when it initializes, and adds it to a file of somebody else's only when asked", async () => {
    const initialize = (cwd: string) => async () => {
      await mkdir(path.join(cwd, "openspec", "changes"), { recursive: true });
      await writeFile(path.join(cwd, "openspec", "config.yaml"), "# test\n", "utf8");
      await writeFile(path.join(cwd, "AGENTS.md"), "# OpenSpec's own\n", "utf8");
      return { stdout: "ok", stderr: "" };
    };

    const declined = await createTempWorkspace();
    initOpenSpecMock.mockImplementationOnce(initialize(declined));
    const first = await fetch(`${baseUrl}/api/openspec/init`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd: declined, tools: ["claude"] }),
    });
    expect(first.status).toBe(200);
    expect(((await first.json()) as { workflowRules: Record<string, string> }).workflowRules).toEqual({ "CLAUDE.md": "created", "AGENTS.md": "skipped-foreign" });
    expect(await readFile(path.join(declined, "CLAUDE.md"), "utf8")).toContain("Every change in a working directory of its own");
    expect(await readFile(path.join(declined, "AGENTS.md"), "utf8")).toBe("# OpenSpec's own\n");

    const agreed = await createTempWorkspace();
    initOpenSpecMock.mockImplementationOnce(initialize(agreed));
    const second = await fetch(`${baseUrl}/api/openspec/init`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd: agreed, tools: ["claude"], appendWorkflowRules: true }),
    });
    expect(((await second.json()) as { workflowRules: Record<string, string> }).workflowRules["AGENTS.md"]).toBe("appended");
    const agents = await readFile(path.join(agreed, "AGENTS.md"), "utf8");
    expect(agents.startsWith("# OpenSpec's own\n")).toBe(true);
    expect(agents).toContain("Who does which stage");
  });

  // agents-are-told-how-work-is-done-here 1.5: with nothing on the server,
  // an agent had nothing to cut its change from (2026-10-07).
  it("commits what initializing made to main and pushes it, where the form says so", async () => {
    const { execFileSync } = await import("node:child_process");
    const cwd = await createTempWorkspace();
    const remote = `${cwd}-remote.git`;
    const git = (args: string[], at = cwd) => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: at });
    git(["init", "-q", "--bare", "-b", "main", remote], path.dirname(cwd));
    git(["init", "-q", "-b", "main"]);
    git(["config", "user.name", "Fixture"]);
    git(["config", "user.email", "fixture@example.com"]);
    await writeFile(path.join(cwd, "README.md"), "fixture\n", "utf8");
    await writeFile(path.join(cwd, "notes.txt"), "mine, not committed\n", "utf8");
    git(["add", "README.md"]);
    git(["commit", "-q", "-m", "init"]);
    git(["remote", "add", "origin", remote]);
    git(["push", "-q", "-u", "origin", "main"]);
    initOpenSpecMock.mockImplementationOnce(async () => {
      await mkdir(path.join(cwd, "openspec", "changes"), { recursive: true });
      await writeFile(path.join(cwd, "openspec", "config.yaml"), "# test\n", "utf8");
      return { stdout: "ok", stderr: "" };
    });

    const res = await fetch(`${baseUrl}/api/openspec/init`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, tools: ["claude"], commitSetup: true }),
    });

    const body = (await res.json()) as { setupCommit: { state: string; paths: string[]; said: string } };
    expect(body.setupCommit.state).toBe("pushed");
    expect(body.setupCommit.paths).toEqual(expect.arrayContaining(["AGENTS.md", "CLAUDE.md"]));
    expect(body.setupCommit.paths.some((entry) => entry.startsWith("openspec/"))).toBe(true);
    expect(body.setupCommit.paths).not.toContain("notes.txt");
    expect(git(["ls-tree", "--name-only", "main"], remote).toString()).toContain("openspec");
    await rm(remote, { recursive: true, force: true });
    // every-varying-check-has-a-budget: real git, eight processes. Measured
    // 2026-10-07 at 5 s alone and 35 s on a loaded machine.
  }, 60_000);

  it("rejects init request with unsupported tools", async () => {
    const cwd = await createTempWorkspace();

    const res = await fetch(`${baseUrl}/api/openspec/init`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, tools: ["unknown-tool"] }),
    });

    expect(res.status).toBe(400);
    expect(initOpenSpecMock).not.toHaveBeenCalled();
  });

  it("rejects missing authentication and a hostile browser Origin", async () => {
    const missingToken = await fetch(`${baseUrl}/api/overview`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cwd: "/workspace/repo" }),
    });
    expect(missingToken.status).toBe(401);

    const hostileOrigin = await fetch(`${baseUrl}/api/overview`, {
      method: "POST",
      headers: { ...JSON_HEADERS, origin: "https://attacker.example" },
      body: JSON.stringify({ cwd: "/workspace/repo" }),
    });
    expect(hostileOrigin.status).toBe(403);
  });

  // agents-are-told-how-work-is-done-here, ADR 0043: a change made in a
  // working directory of its own is worked there from the page too; a
  // sibling of that directory, or another repository's, is still outside.
  it("allows the repository's own working directories, and nothing else outside the workspace", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "openspec-worktree-policy-"));
    const previous = process.env.OPENSPEC_UI_WORKTREE_ROOT;
    process.env.OPENSPEC_UI_WORKTREE_ROOT = path.join(root, "trees");
    try {
      await server.close();
      server = createServer({ workspaceRoot: path.join(root, "repo"), host: "127.0.0.1", port: 0, accessToken: ACCESS_TOKEN });
      const address = await server.listen();
      baseUrl = `http://127.0.0.1:${address.port}`;
      const status = async (cwd: string) => (await fetch(`${baseUrl}/api/overview`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd }) })).status;

      await vi.waitFor(async () => expect(await status(path.join(root, "trees", "repo", "a-change"))).not.toBe(403));
      expect(await status(path.join(root, "trees", "other-repo", "a-change"))).toBe(403);
      expect(await status(path.join(root, "trees"))).toBe(403);
    } finally {
      if (previous === undefined) delete process.env.OPENSPEC_UI_WORKTREE_ROOT;
      else process.env.OPENSPEC_UI_WORKTREE_ROOT = previous;
      await rm(root, { recursive: true, force: true });
    }
  });

  it("rejects an external cwd by default and oversized request bodies", async () => {
    await server.close();
    server = createServer({
      workspaceRoot: "/workspace/repo",
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
      maxPayloadBytes: 64,
    });
    const address = await server.listen();
    baseUrl = `http://127.0.0.1:${address.port}`;

    const external = await fetch(`${baseUrl}/api/overview`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd: "/outside/repo" }),
    });
    expect(external.status).toBe(403);

    const oversized = await fetch(`${baseUrl}/api/overview`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd: "/workspace/repo", padding: "x".repeat(128) }),
    });
    expect(oversized.status).toBe(413);
  });

  it("saves Change Editor documents by revision and rejects stale edits", async () => {
    const cwd = await createTempWorkspace();
    const readResponse = await fetch(`${baseUrl}/api/change-editor/read`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "safe-save" }),
    });
    const loaded = (await readResponse.json()) as { revision: string; files: Record<string, string> };
    expect(readResponse.status).toBe(200);
    expect(loaded.revision).toMatch(/^[a-f0-9]{64}$/);

    const files = { proposal: "proposal", design: "design", tasks: "tasks", spec: "spec" };
    const saveResponse = await fetch(`${baseUrl}/api/change-editor/save`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "safe-save", files, revision: loaded.revision }),
    });
    const saved = (await saveResponse.json()) as { revision: string };
    expect(saveResponse.status).toBe(200);
    expect(saved.revision).not.toBe(loaded.revision);

    const conflictResponse = await fetch(`${baseUrl}/api/change-editor/save`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "safe-save", files, revision: loaded.revision }),
    });
    expect(conflictResponse.status).toBe(409);
  });

  it("returns an archived change's tasks as a checkbox-reset template", async () => {
    const cwd = await createTempWorkspace();
    const archived = path.join(cwd, "openspec", "changes", "archive", "old-change");
    await mkdir(archived, { recursive: true });
    await writeFile(path.join(archived, "tasks.md"), "## 1. Setup\n\n- [x] done\n- [ ] todo\n");

    const response = await fetch(`${baseUrl}/api/change-editor/archive-tasks-template`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "old-change" }),
    });
    const body = (await response.json()) as { template: string };

    expect(response.status).toBe(200);
    expect(body.template).toBe("## 1. Setup\n\n- [ ] done\n- [ ] todo\n");
  });

  it("rejects a tasks-template request for a name that is not an archived change", async () => {
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/change-editor/archive-tasks-template`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "does-not-exist" }),
    });

    expect(response.status).toBe(404);
  });

  // a-screen-says-what-it-is-doing 1.8. Real git processes in a temporary
  // repository, as core's change-diff.test.ts, so a ceiling of their own:
  // every-varying-check-has-a-budget, measured 2026-09-16 at about 1.3 s a
  // repository there.
  it("answers a change's uncommitted diff through /api/change-diff", async () => {
    const cwd = await createTempWorkspace();
    const git = (args: string[]) => execFileAsync("git", [
      "-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false", "-c", "core.autocrlf=false",
      ...args,
    ], { cwd });
    const changeDir = path.join(cwd, "openspec", "changes", "my-change");
    await mkdir(changeDir, { recursive: true });
    await writeFile(path.join(changeDir, "tasks.md"), "- [ ] 1.1 One\n");
    await git(["init", "-q"]);
    await git(["add", "."]);
    await git(["commit", "-q", "-m", "change"]);
    await writeFile(path.join(changeDir, "tasks.md"), "- [x] 1.1 One\n");

    const response = await fetch(`${baseUrl}/api/change-diff`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "my-change" }),
    });
    const body = (await response.json()) as { diff: string; files: string[]; truncated: boolean };

    expect(response.status).toBe(200);
    expect(body.diff).toContain("+- [x] 1.1 One");
    expect(body.files).toEqual(["openspec/changes/my-change/tasks.md"]);
    expect(body.truncated).toBe(false);
  }, 30_000);

  it("refuses a change-diff request for a name that is not an active change (404)", async () => {
    const cwd = await createTempWorkspace();
    await mkdir(path.join(cwd, "openspec", "changes"), { recursive: true });

    const response = await fetch(`${baseUrl}/api/change-diff`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "does-not-exist" }),
    });

    expect(response.status).toBe(404);
    expect(((await response.json()) as { error: string }).error).toBe('"does-not-exist" is not an active change of this workspace.');
  });

  it("says a workspace is not a repository rather than answering an empty diff (409)", async () => {
    const cwd = await createTempWorkspace();
    await mkdir(path.join(cwd, "openspec", "changes", "my-change"), { recursive: true });
    await writeFile(path.join(cwd, "openspec", "changes", "my-change", "tasks.md"), "- [ ] 1.1 One\n");

    const response = await fetch(`${baseUrl}/api/change-diff`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "my-change" }),
    });

    expect(response.status).toBe(409);
    expect(((await response.json()) as { error: string }).error).toBe("This workspace is not a git repository, so there is no diff to show.");
  }, 20_000);

  // every-varying-check-has-a-budget:
  // measured 2026-09-05 at 229ms test time (5.40s wall) idle and 7.30s
  // test time (55.53s wall for the two-case run) under deliberate 8-worker
  // co-load; this is slow-under-load, not stalled.
  it("returns a change timeline with best-effort dates for a non-git workspace", async () => {
    const cwd = await createTempWorkspace();
    const changeDir = path.join(cwd, "openspec", "changes", "my-change");
    await mkdir(changeDir, { recursive: true });
    await writeFile(path.join(changeDir, "proposal.md"), "## Why\n\nBecause.\n");
    await writeFile(path.join(changeDir, "tasks.md"), "- [x] done\n- [ ] todo\n");

    const response = await fetch(`${baseUrl}/api/change-timeline`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "my-change", archived: false }),
    });
    const body = (await response.json()) as {
      changeName: string;
      archived: boolean;
      createdDate: string | null;
      archivedDate: string | null;
      proposal: string;
      tasks: Array<{ text: string; done: boolean; date: string | null; lastTouchedDate: string | null }>;
    };

    expect(response.status).toBe(200);
    expect(body.changeName).toBe("my-change");
    expect(body.archived).toBe(false);
    expect(body.archivedDate).toBeNull();
    expect(body.createdDate).toBeNull();
    expect(body.proposal).toContain("Because.");
    expect(body.tasks).toEqual([
      { lineNumber: 0, text: "done", done: true, ending: "done", date: null, lastTouchedDate: null },
      { lineNumber: 1, text: "todo", done: false, date: null, lastTouchedDate: null },
    ]);
  }, 20_000);

  it("returns multiple change timelines in one request", async () => {
    const cwd = await createTempWorkspace();
    for (const name of ["first-change", "second-change"]) {
      const changeDir = path.join(cwd, "openspec", "changes", name);
      await mkdir(changeDir, { recursive: true });
      await writeFile(path.join(changeDir, "tasks.md"), "- [ ] todo\n");
    }

    const response = await fetch(`${baseUrl}/api/change-timelines`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        cwd,
        entries: [
          { changeName: "first-change", archived: false },
          { changeName: "second-change", archived: false },
        ],
      }),
    });
    const body = (await response.json()) as Array<{ changeName: string }>;

    expect(response.status).toBe(200);
    expect(body.map((t) => t.changeName)).toEqual(["first-change", "second-change"]);
  });

  it("dates work from the audit log it reads for the request", async () => {
    // a-date-is-one-day-in-every-source, 2.1. `getChangeTimelines` took
    // no audit timestamps and is the only production entry from either
    // host, so `firstWorked.source === "audit-log"` was reachable from
    // tests and from no workspace. The route reads the log once, the
    // way the run-statistics route already does.
    const cwd = await createTempWorkspace();
    const changeDir = path.join(cwd, "openspec", "changes", "ran-first");
    await mkdir(changeDir, { recursive: true });
    await writeFile(path.join(changeDir, "tasks.md"), "- [ ] todo\n");
    await mkdir(path.dirname(auditLogPath(cwd)), { recursive: true });
    await writeFile(auditLogPath(cwd), `${JSON.stringify({
      runId: "run-1",
      agent: "claude-cli",
      outcome: "completed",
      cwd,
      timestamp: "2026-02-02T09:00:00.000Z",
      changeDir,
    })}\n`, "utf8");

    const response = await fetch(`${baseUrl}/api/change-timelines`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, entries: [{ changeName: "ran-first", archived: false }] }),
    });
    const body = (await response.json()) as Array<{ dates: { firstWorked: { source: string; date: string | null } } }>;

    expect(response.status).toBe(200);
    expect(body[0]?.dates.firstWorked.source).toBe("audit-log");
    expect(body[0]?.dates.firstWorked.date).toBe("2026-02-02T09:00:00.000Z");
  });

  // the-timeline-compares-changes 4.2. The comparison draws from this
  // route before it has read a single history.
  it("returns every change's dates and task counts in one pass", async () => {
    const cwd = await createTempWorkspace();
    const lists: Array<[string, string]> = [
      ["first-change", "- [x] done\n- [ ] todo\n"],
      ["second-change", "- [ ] todo\n"],
    ];
    for (const [name, tasks] of lists) {
      const changeDir = path.join(cwd, "openspec", "changes", name);
      await mkdir(changeDir, { recursive: true });
      await writeFile(path.join(changeDir, "proposal.md"), "## Why\n\nBecause.\n");
      await writeFile(path.join(changeDir, "tasks.md"), tasks);
    }

    const response = await fetch(`${baseUrl}/api/change-spans`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = (await response.json()) as {
      readAt: string;
      spans: Array<{ changeName: string; archived: boolean; tasks: { done: number; total: number } | null; dates: { proposed: { source: string } } }>;
    };

    expect(response.status).toBe(200);
    expect(body.spans.map((span) => span.changeName).sort()).toEqual(["first-change", "second-change"]);
    const first = body.spans.find((span) => span.changeName === "first-change");
    expect(first?.tasks).toEqual({ done: 1, total: 2 });
    // A temporary workspace has no history, so the dates are absent and
    // say so rather than being guessed.
    expect(first?.dates.proposed.source).toBe("none");
    expect(Number.isNaN(Date.parse(body.readAt))).toBe(false);
  }, 20_000);

  it("rejects a change-spans request that names no workspace", async () => {
    const response = await fetch(`${baseUrl}/api/change-spans`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
  });

  it("rejects a change-timeline request missing archived", async () => {
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/change-timeline`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "my-change" }),
    });

    expect(response.status).toBe(400);
  });

  it("serves the sprint summary as data, for the browser to draw", async () => {
    const cwd = await createTempWorkspace();
    const changeDir = path.join(cwd, "openspec", "changes", "my-change");
    await mkdir(changeDir, { recursive: true });
    await writeFile(path.join(changeDir, "proposal.md"), "## Why\n\nBecause reasons.\n");
    await writeFile(path.join(changeDir, "tasks.md"), "- [ ] todo\n");

    const response = await fetch(`${baseUrl}/api/sprint-report`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        cwd,
        entries: [{ changeName: "my-change", archived: false }],
        rangeStart: "2026-01-01T00:00:00.000Z",
        rangeEnd: "2026-01-14T00:00:00.000Z",
      }),
    });
    const report = await response.json();

    expect(response.status).toBe(200);
    // Data, not a document: the page that draws it is the browser's half
    // (the-sprint-report-is-a-page-of-the-product).
    expect(response.headers.get("content-type")).toBe("application/json");
    expect(response.headers.get("content-disposition")).toBeNull();
    expect(report.entries.map((entry: { changeName: string }) => entry.changeName)).toEqual(["my-change"]);
    expect(report.stats.totalChanges).toBe(1);
  });

  it("rejects a sprint-report request missing the date range", async () => {
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/sprint-report`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, entries: [] }),
    });

    expect(response.status).toBe(400);
  });

  it("lists the seed built-in template plus a real project-level fixture", async () => {
    const cwd = await createTempWorkspace();
    const projectDir = path.join(cwd, "openspec", "templates", "my-template");
    await mkdir(projectDir, { recursive: true });
    await writeFile(
      path.join(projectDir, "template.json"),
      JSON.stringify({ id: "my-template", title: "Mine", category: "c", version: "1.0.0", summary: "s", variables: [] }),
    );
    await writeFile(path.join(projectDir, "proposal.md"), "## Why\n");
    await writeFile(path.join(projectDir, "design.md"), "## Context\n");
    await writeFile(path.join(projectDir, "tasks.md"), "## 1. X\n");

    const response = await fetch(`${baseUrl}/api/templates/list`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = (await response.json()) as { builtIn: Array<{ manifest: { id: string } }>; project: Array<{ manifest: { id: string } }> };

    expect(response.status).toBe(200);
    expect(body.builtIn.some((t) => t.manifest.id === "python-sqlalchemy-alembic")).toBe(true);
    expect(body.project).toHaveLength(1);
    expect(body.project[0]?.manifest.id).toBe("my-template");
  });

  it("resolves the documented default harness config when no file exists", async () => {
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/harness-config/resolve`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({ stepAgents: {}, autonomyLevel: "assisted", reviewGate: { mode: "human-required" } });
  });

  it("merges a per-change override over the global harness config", async () => {
    const cwd = await createTempWorkspace();
    await mkdir(path.join(cwd, "openspec"), { recursive: true });
    await writeFile(
      path.join(cwd, "openspec", "agent-harness.json"),
      JSON.stringify({ stepAgents: { propose: "claude-cli", apply: "gemini-cli" } }),
    );
    await mkdir(path.join(cwd, "openspec", "changes", "demo"), { recursive: true });
    await writeFile(
      path.join(cwd, "openspec", "changes", "demo", "harness.json"),
      JSON.stringify({ reviewGate: { mode: "agent-sufficient" } }),
    );

    const response = await fetch(`${baseUrl}/api/harness-config/resolve`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "demo" }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.stepAgents).toEqual({ propose: "claude-cli", apply: "gemini-cli" });
    expect(body.reviewGate).toEqual({ mode: "agent-sufficient" });
  });

  it("aggregates the workspace's recorded runs, excluding changes that no longer exist", async () => {
    // dialog-shows-what-runs-cost. A change that is neither active nor
    // archived was deleted, which makes its runs experiments rather than
    // part of the record — see what-runs-cost-here.
    const cwd = await createTempWorkspace();
    await mkdir(path.join(cwd, "openspec", "changes", "kept"), { recursive: true });
    await mkdir(path.join(cwd, ".openspec-ui"), { recursive: true });

    const run = (change: string, runId: string, cost?: number) => [
      { agent: "claude-cli-acp", changeDir: path.join(cwd, "openspec", "changes", change), cwd, runId, outcome: "started", timestamp: "2026-09-09T00:00:00.000Z" },
      { agent: "claude-cli-acp", changeDir: path.join(cwd, "openspec", "changes", change), cwd, runId, outcome: "completed", timestamp: "2026-09-09T00:02:00.000Z", ...(cost === undefined ? {} : { usage: { costUsd: cost } }) },
    ];
    await writeFile(
      path.join(cwd, ".openspec-ui", "audit.jsonl"),
      [...run("kept", "a", 2), ...run("deleted-smoke", "b", 99)].map((e) => JSON.stringify(e)).join("\n"),
    );

    const response = await fetch(`${baseUrl}/api/workspace-run-stats`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.entriesRead).toBe(4);
    expect(body.entriesFromDeletedChanges).toBe(2);
    expect(body.runs).toBe(1);
    expect(body.byAgent).toHaveLength(1);
    expect(body.byAgent[0].medianCostUsd).toBe(2);
  });

  it("returns an empty aggregate for a workspace that has never run anything", async () => {
    // Not an error: a missing audit file is the ordinary state of a new
    // workspace, and the dialog reports it as "nothing recorded yet".
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/workspace-run-stats`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.entriesRead).toBe(0);
    expect(body.runs).toBe(0);
  });

  it("refuses a run-stats request with no cwd", async () => {
    const response = await fetch(`${baseUrl}/api/workspace-run-stats`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
  });

  it("keeps a schedule across reads, and removes the one that started", async () => {
    // a-run-can-be-scheduled. The whole point is the case where nothing
    // is running at the appointed time, so the schedule has to outlive
    // the process — which means a file, which means this route.
    const cwd = await createTempWorkspace();
    const entry = {
      changeName: "demo",
      path: "chain",
      startAt: "2026-09-09T18:00:00.000Z",
      requestedAt: "2026-09-09T12:00:00.000Z",
    };

    const added = await (await fetch(`${baseUrl}/api/scheduled-runs`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, add: entry }),
    })).json();
    expect(added.entries).toEqual([entry]);

    const read = await (await fetch(`${baseUrl}/api/scheduled-runs`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    })).json();
    expect(read.entries).toEqual([entry]);

    const removed = await (await fetch(`${baseUrl}/api/scheduled-runs`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, remove: entry }),
    })).json();
    expect(removed.entries).toEqual([]);
  });

  it("refuses an entry the reader would discard, naming the field (400)", async () => {
    // a-name-is-checked-before-it-is-used, tasks 2.1/4.3. The route
    // used to append `add` as sent, so `{changeName: 5}` answered 200
    // with the junk row and the next read returned nothing: the
    // response and the file disagreed.
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/scheduled-runs`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, add: { changeName: 5, path: "chain", startAt: "x", requestedAt: "y" } }),
    });

    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/^add: changeName /u);

    const read = await (await fetch(`${baseUrl}/api/scheduled-runs`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    })).json();
    expect(read.entries).toEqual([]);
  });

  it("refuses a scheduled entry whose change name would leave the workspace (400)", async () => {
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/scheduled-runs`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        cwd,
        add: {
          changeName: "../../escaped",
          path: "chain",
          startAt: "2026-09-09T18:00:00.000Z",
          requestedAt: "2026-09-09T12:00:00.000Z",
        },
      }),
    });

    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/is not a valid change name/u);
  });

  it("refuses a body carrying both an addition and a removal (400)", async () => {
    // There is no order in which both are what the sender meant.
    // `add` used to win and `remove` was dropped without a word.
    const cwd = await createTempWorkspace();
    const entry = {
      changeName: "demo",
      path: "chain",
      startAt: "2026-09-09T18:00:00.000Z",
      requestedAt: "2026-09-09T12:00:00.000Z",
    };

    const response = await fetch(`${baseUrl}/api/scheduled-runs`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, add: entry, remove: entry }),
    });

    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/not both/u);

    const read = await (await fetch(`${baseUrl}/api/scheduled-runs`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    })).json();
    expect(read.entries).toEqual([]);
  });

  it("returns an empty schedule for a workspace with none", async () => {
    // The ordinary state, and not an error.
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/scheduled-runs`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });

    expect(response.status).toBe(200);
    expect((await response.json()).entries).toEqual([]);
  });

  it("returns the custom agents a workspace defines, with where they were looked for", async () => {
    // custom-agent-picker. The discovery reads directories, so the
    // browser cannot call it; this route is the whole reason a picker
    // can exist at all.
    const cwd = await createTempWorkspace();
    await mkdir(path.join(cwd, ".claude", "agents"), { recursive: true });
    await writeFile(
      path.join(cwd, ".claude", "agents", "reviewer.md"),
      ["---", "description: Reviews a change against its spec", "---", "", "Body."].join("\n"),
    );

    const response = await fetch(`${baseUrl}/api/custom-agents`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    // Asserted by name rather than by count: the route reads the
    // server's own home as well, and whoever runs this may have defined
    // agents there. A count would fail on their machine and pass on CI,
    // which is the worst way for a test to be wrong.
    expect(body.agents.find((entry: { name: string }) => entry.name === "reviewer")).toMatchObject({
      name: "reviewer",
      family: "claude",
      description: "Reviews a change against its spec",
    });
    // The directories travel with the answer, so a surface reporting
    // "none defined" can say where one would go without rebuilding a
    // convention it cannot see.
    expect(body.directories.some((entry: { path: string }) => entry.path.includes(".github"))).toBe(true);
  });

  it("returns an empty list for a workspace that defines none", async () => {
    // The ordinary case, including in this repository. Not an error.
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/custom-agents`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    // Nothing from this workspace. Same reason as above: a bare
    // `toEqual([])` would be asserting that the machine running the test
    // defines none of its own.
    expect(body.agents.filter((entry: { filePath: string }) => entry.filePath.startsWith(cwd))).toEqual([]);
    expect(body.directories.length).toBeGreaterThan(0);
  });

  it("refuses a custom-agents request with no cwd", async () => {
    const response = await fetch(`${baseUrl}/api/custom-agents`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
  });

  it("writes the global harness config, and it round-trips through resolve", async () => {
    const cwd = await createTempWorkspace();

    const writeResponse = await fetch(`${baseUrl}/api/harness-config/write`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, config: { stepAgents: { propose: "claude-cli" }, autonomyLevel: "assisted" } }),
    });
    expect(writeResponse.status).toBe(200);

    const resolveResponse = await fetch(`${baseUrl}/api/harness-config/resolve`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = await resolveResponse.json();
    expect(body.stepAgents).toEqual({ propose: "claude-cli" });
  });

  it("rejects writing a global config with reviewGate.mode: agent-sufficient (422)", async () => {
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/harness-config/write`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, config: { reviewGate: { mode: "agent-sufficient" } } }),
    });

    expect(response.status).toBe(422);
  });

  it("writes a per-change harness override without touching the global config", async () => {
    const cwd = await createTempWorkspace();
    await mkdir(path.join(cwd, "openspec", "changes", "demo"), { recursive: true });

    const writeResponse = await fetch(`${baseUrl}/api/harness-config/write`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "demo", config: { reviewGate: { mode: "agent-sufficient" } } }),
    });
    expect(writeResponse.status).toBe(200);

    const globalResponse = await fetch(`${baseUrl}/api/harness-config/resolve`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    expect((await globalResponse.json()).reviewGate).toEqual({ mode: "human-required" });
  });

  it("reads the raw per-change override, distinct from the merged resolve result", async () => {
    const cwd = await createTempWorkspace();
    await mkdir(path.join(cwd, "openspec"), { recursive: true });
    await writeFile(
      path.join(cwd, "openspec", "agent-harness.json"),
      JSON.stringify({ stepAgents: { propose: "claude-cli" } }),
    );
    await mkdir(path.join(cwd, "openspec", "changes", "demo"), { recursive: true });
    await writeFile(
      path.join(cwd, "openspec", "changes", "demo", "harness.json"),
      JSON.stringify({ reviewGate: { mode: "agent-sufficient" } }),
    );

    const response = await fetch(`${baseUrl}/api/harness-config/read-change-override`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "demo" }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    // Only what's explicitly in harness.json — not the inherited stepAgents.
    expect(body.override).toEqual({ reviewGate: { mode: "agent-sufficient" } });
  });

  it("refuses a change name that would write outside the workspace (400)", async () => {
    // a-name-is-checked-before-it-is-used, tasks 1.3/4.3. The guard
    // used to check only that `changeName` was a non-empty string, so
    // `../../..` decided where a `harness.json` was written. The check
    // is in core now, and this route carries the refusal as a 400 —
    // the request was understood and is being refused.
    const cwd = await createTempWorkspace();
    const escaped = path.join(cwd, "..", "escaped-harness");

    const response = await fetch(`${baseUrl}/api/harness-config/write`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        cwd,
        changeName: "../../escaped-harness",
        config: { autonomyLevel: "assisted" },
      }),
    });

    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/Invalid OpenSpec change name/u);
    await expect(stat(escaped)).rejects.toThrow();
  });

  it("refuses a traversal change name on the read route too, with the same status", async () => {
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/harness-config/read-change-override`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "../../escaped-harness" }),
    });

    expect(response.status).toBe(400);
    expect((await response.json()).error).toMatch(/Invalid OpenSpec change name/u);
  });

  it("returns override: null when no per-change override file exists", async () => {
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/harness-config/read-change-override`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "no-override-here" }),
    });
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.override).toBeNull();
  });

  it("reports a malformed global harness config as 422, not 500", async () => {
    const cwd = await createTempWorkspace();
    await mkdir(path.join(cwd, "openspec"), { recursive: true });
    await writeFile(
      path.join(cwd, "openspec", "agent-harness.json"),
      JSON.stringify({ reviewGate: { mode: "agent-sufficient" } }),
    );

    const response = await fetch(`${baseUrl}/api/harness-config/resolve`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });

    expect(response.status).toBe(422);
  });

  it("reports agent detection results for an authorized cwd", async () => {
    const cwd = await createTempWorkspace();
    detectAvailableAgentsMock.mockResolvedValue({
      "claude-cli": true,
      "copilot-cli": false,
      "codex-cli": false,
      "gemini-cli": false,
      "local-llm": false,
    });

    const response = await fetch(`${baseUrl}/api/agents/detect`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = (await response.json()) as { agents: Record<string, boolean> };

    expect(response.status).toBe(200);
    expect(body.agents["claude-cli"]).toBe(true);
    expect(body.agents["copilot-cli"]).toBe(false);
    expect(detectAvailableAgentsMock).toHaveBeenCalledWith({ localLlmBaseUrl: undefined });
  });

  it("rejects an agent-detection request for a cwd outside the workspace", async () => {
    await server.close();
    server = createServer({
      workspaceRoot: "/workspace/repo",
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
    });
    const address = await server.listen();
    baseUrl = `http://127.0.0.1:${address.port}`;

    const response = await fetch(`${baseUrl}/api/agents/detect`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd: "/outside/repo" }),
    });

    expect(response.status).toBe(403);
    expect(detectAvailableAgentsMock).not.toHaveBeenCalled();
  });

  // the-timeline-compares-changes 4.2: the comparison reads a whole
  // workspace, so the route is held to the same boundary as every other.
  it("rejects a change-spans request for a cwd outside the workspace", async () => {
    await server.close();
    server = createServer({
      workspaceRoot: "/workspace/repo",
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
    });
    const address = await server.listen();
    baseUrl = `http://127.0.0.1:${address.port}`;

    const response = await fetch(`${baseUrl}/api/change-spans`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd: "/outside/repo" }),
    });

    expect(response.status).toBe(403);
  });

  // what-the-others-are-doing 4.1: the survey travels in the shape core
  // returns. A temporary workspace is not a git repository, so the survey
  // falls back to the one directory it was asked about.
  it("reports the worktree survey for an authorized cwd", async () => {
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/worktree-survey`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = (await response.json()) as { directories: Array<{ isThis: boolean }>; runsElsewhere: unknown[] };

    expect(response.status).toBe(200);
    expect(body.directories).toHaveLength(1);
    expect(body.directories[0]?.isThis).toBe(true);
    expect(Array.isArray(body.runsElsewhere)).toBe(true);
  });

  // the-workspace-clears-what-it-left-behind 3.3: the reading sweeps
  // first, and says what it cleared, what it kept and why.
  it("clears an archived change's leavings and names what it kept", async () => {
    const cwd = await createTempWorkspace();
    const changes = path.join(cwd, "openspec", "changes");
    await mkdir(path.join(changes, "left-behind"), { recursive: true });
    await writeFile(path.join(changes, "left-behind", "harness.json"), "{}", "utf8");
    await mkdir(path.join(changes, "archive", "2026-09-10-left-behind"), { recursive: true });
    await writeFile(path.join(changes, "archive", "2026-09-10-left-behind", "proposal.md"), "## Why\n", "utf8");
    await mkdir(path.join(changes, "my-idea"), { recursive: true });
    await writeFile(path.join(changes, "my-idea", "harness.json"), "{}", "utf8");

    const response = await fetch(`${baseUrl}/api/workspace-leftovers`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = (await response.json()) as {
      cleared: Array<{ name: string }>;
      kept: Array<{ name: string }>;
      failures: unknown[];
      finishedWith: unknown[];
    };

    expect(response.status).toBe(200);
    expect(body.cleared.map((one) => one.name)).toEqual(["left-behind"]);
    expect(body.kept.map((one) => one.name)).toEqual(["my-idea"]);
    expect(body.failures).toEqual([]);
    expect(Array.isArray(body.finishedWith)).toBe(true);
  });

  it("refuses to remove a directory that is not a leftover", async () => {
    const cwd = await createTempWorkspace();
    const changes = path.join(cwd, "openspec", "changes");
    await mkdir(path.join(changes, "real-work"), { recursive: true });
    await writeFile(path.join(changes, "real-work", "tasks.md"), "- [ ] 1.1 Something\n", "utf8");

    const response = await fetch(`${baseUrl}/api/workspace-leftovers/remove`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, name: "real-work" }),
    });

    expect(response.status).toBe(400);
    expect((await response.json() as { error: string }).error).toContain("not a leftover");
  });

  it("refuses a leftover request for a cwd outside the workspace", async () => {
    // A workspace boundary of its own, as the neighbouring routes are
    // held to: this one removes directories.
    await server.close();
    server = createServer({
      workspaceRoot: "/workspace/repo",
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
    });
    const address = await server.listen();
    baseUrl = `http://127.0.0.1:${address.port}`;

    const response = await fetch(`${baseUrl}/api/workspace-leftovers`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd: "/outside/repo" }),
    });

    expect(response.status).toBe(403);
  });

  it("rejects a worktree survey request that names no workspace", async () => {
    const response = await fetch(`${baseUrl}/api/worktree-survey`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
  });

  // a-change-says-where-it-stands 8.5: a delegated run's reply, kept in the
  // workspace's audit log, travels with its item.
  it("carries a delegated item's latest reply in the inbox", async () => {
    const cwd = await createTempWorkspace();
    const changeDir = path.join(cwd, "openspec", "changes", "demo");
    await mkdir(changeDir, { recursive: true });
    await writeFile(path.join(cwd, "openspec", "config.yaml"), "schema: spec-driven\n", "utf8");
    await writeFile(path.join(changeDir, "proposal.md"), "## Why\n\nBecause.\n", "utf8");
    await writeFile(path.join(changeDir, "tasks.md"), "- [ ] 2.1 **Delegated to copilot-cli**: check the server\n", "utf8");
    await mkdir(path.join(cwd, ".openspec-ui"), { recursive: true });
    const at = "2026-09-14T00:05:00.000Z";
    const entry = {
      runId: "run-1",
      agent: "copilot-cli",
      outcome: "message",
      cwd,
      timestamp: at,
      changeDir,
      taskNumber: "2.1",
      message: { id: "m-2", kind: "reply", inReplyTo: "m-1", from: { agent: "copilot-cli" }, to: { person: "ada@example.com" }, at, body: "It stays open: the server was down.", outcome: "left-open" },
    };
    await writeFile(path.join(cwd, ".openspec-ui", "audit.jsonl"), `${JSON.stringify(entry)}\n`, "utf8");

    const response = await fetch(`${baseUrl}/api/human-only-inbox`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd }) });
    const body = (await response.json()) as { items: Array<{ reply?: unknown }> };

    expect(response.status).toBe(200);
    expect(body.items[0]?.reply).toEqual({ at, body: "It stays open: the server was down.", outcome: "left-open" });
  });

  // a-change-says-where-it-stands 4.1: the reading is core's, in the shape
  // core returns; the route decides only how fresh the refs must be.
  describe("POST /api/change-standings", () => {
    const READING = { readAt: "2026-09-14T00:00:00.000Z", standings: [], sources: { fetch: { attempted: false }, pullRequests: { read: true } } };

    it("reads standings fetching only past the interval, and fetches now when asked", async () => {
      const cwd = await createTempWorkspace();
      readChangeStandingsMock.mockResolvedValue(READING);

      const interval = await fetch(`${baseUrl}/api/change-standings`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd }) });
      const now = await fetch(`${baseUrl}/api/change-standings`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd, fetch: "now" }) });

      expect(interval.status).toBe(200);
      expect(await interval.json()).toEqual(READING);
      expect(now.status).toBe(200);
      expect(readChangeStandingsMock.mock.calls.map((call) => call[1])).toEqual([
        { fetch: { ifOlderThan: 5 * 60_000 } },
        { fetch: "now" },
      ]);
    });

    it("rejects a fetch it does not know, before reading anything", async () => {
      const cwd = await createTempWorkspace();
      readChangeStandingsMock.mockClear();

      const response = await fetch(`${baseUrl}/api/change-standings`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ cwd, fetch: "always" }),
      });

      expect(response.status).toBe(400);
      expect(readChangeStandingsMock).not.toHaveBeenCalled();
    });
  });

  // the-board-shows-the-stages: where each change is, and who holds it,
  // without the visits a board draws none of.
  describe("POST /api/change-stages", () => {
    it("answers a summary per change, leaving the visits behind", async () => {
      const cwd = await createTempWorkspace();
      readChangeStagesMock.mockResolvedValue([{
        changeName: "alpha",
        stage: "in-review",
        since: "2026-09-22T10:00:00.000Z",
        roles: { owner: "ada" },
        totals: [{ stage: "in-review", visits: 1, ms: 3_600_000 }],
        visits: [{ stage: "in-review", from: "2026-09-22T10:00:00.000Z", enteredBy: { stage: "in-review", at: "2026-09-22T10:00:00.000Z", source: "forge", what: "#1 opened" } }],
      }]);

      const response = await fetch(`${baseUrl}/api/change-stages`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd }) });

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual([{
        changeName: "alpha",
        stage: "in-review",
        since: "2026-09-22T10:00:00.000Z",
        roles: { owner: "ada" },
        totals: [{ stage: "in-review", visits: 1, ms: 3_600_000 }],
      }]);
      expect(readChangeStagesMock.mock.calls[0]?.[0]).toBe(cwd);
    });

    it("refuses a body with no cwd, before reading anything", async () => {
      readChangeStagesMock.mockClear();

      const response = await fetch(`${baseUrl}/api/change-stages`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({}) });

      expect(response.status).toBe(400);
      expect(readChangeStagesMock).not.toHaveBeenCalled();
    });
  });

  // a-team-names-its-columns: the rules are core's; the route reads the
  // workspace's file and answers what core made of it.
  describe("POST /api/board-columns", () => {
    it("answers none without the file, and the columns with a good one", async () => {
      const cwd = await createTempWorkspace();
      const none = await fetch(`${baseUrl}/api/board-columns`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd }) });
      expect(await none.json()).toEqual({ kind: "none" });

      await mkdir(path.join(cwd, "openspec"), { recursive: true });
      await writeFile(path.join(cwd, "openspec", "board.json"), JSON.stringify({
        columns: [
          { title: "Backlog", stages: ["drafted", "proposed", "planned"] },
          { title: "Doing", stages: ["in-progress", "in-review"] },
          { title: "Done", stages: ["landed", "archived"] },
        ],
      }), "utf8");
      const good = await fetch(`${baseUrl}/api/board-columns`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd }) });

      expect(good.status).toBe(200);
      const body = await good.json() as { kind: string; columns: Array<{ title: string }> };
      expect(body.kind).toBe("columns");
      expect(body.columns.map((column) => column.title)).toEqual(["Backlog", "Doing", "Done"]);
    });

    it("refuses a body with no cwd", async () => {
      const response = await fetch(`${baseUrl}/api/board-columns`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({}) });

      expect(response.status).toBe(400);
    });
  });

  // a-run-is-signed-by-its-person 5.2: which key a confirmation enrols is
  // core's; the route reads the body, checks the cwd, and answers.
  describe("POST /api/enrolment/confirm", () => {
    const KEY_ID = "0123456789abcdef0123456789abcdef";

    it("enrols the key a request names and answers with the roster entry", async () => {
      const cwd = await createTempWorkspace();
      const entry = { keyId: KEY_ID, publicKey: "MCowBQYDK2VwAyEA", label: "Ada", machine: "ada-laptop", confirmedAt: "2026-09-14T00:00:00.000Z" };
      confirmEnrolmentForMock.mockResolvedValueOnce(entry);

      const response = await fetch(`${baseUrl}/api/enrolment/confirm`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ cwd, keyId: KEY_ID, label: "Ada" }),
      });

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(entry);
      expect(confirmEnrolmentForMock).toHaveBeenLastCalledWith(cwd, KEY_ID, { label: "Ada" });
    });

    it("answers a refusal as a conflict, with core's reason", async () => {
      const cwd = await createTempWorkspace();
      confirmEnrolmentForMock.mockRejectedValueOnce(new EnrolmentRefusedError(`${KEY_ID} is already enrolled with a different key`));

      const response = await fetch(`${baseUrl}/api/enrolment/confirm`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ cwd, keyId: KEY_ID }),
      });

      expect(response.status).toBe(409);
      expect(((await response.json()) as { error: string }).error).toContain("already enrolled with a different key");
    });

    it("rejects a key id that is not one, before asking core anything", async () => {
      const cwd = await createTempWorkspace();
      confirmEnrolmentForMock.mockClear();

      const response = await fetch(`${baseUrl}/api/enrolment/confirm`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ cwd, keyId: "../../etc/passwd" }),
      });

      expect(response.status).toBe(400);
      expect(confirmEnrolmentForMock).not.toHaveBeenCalled();
    });
  });

  it("reports change readiness for an authorized cwd", async () => {
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/change-readiness`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = (await response.json()) as { changes: unknown[] };

    expect(response.status).toBe(200);
    // The report travels whole and is not summarised on the way: the tab
    // draws it and the terminal prints it, and the one thing that must
    // not happen is the two disagreeing (ADR 0025).
    expect(Array.isArray(body.changes)).toBe(true);
  });

  it("carries no suggestions at all where the workspace turned them off", async () => {
    const cwd = await createTempWorkspace();
    await mkdir(path.join(cwd, "openspec"), { recursive: true });
    await writeFile(
      path.join(cwd, "openspec", "agent-harness.json"),
      `${JSON.stringify({ hints: { enabled: false } }, null, 2)}\n`,
      "utf8",
    );

    const response = await fetch(`${baseUrl}/api/change-readiness`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const body = (await response.json()) as { changes: unknown[]; hints?: unknown };

    expect(response.status).toBe(200);
    // Absent, not empty. Off means they were never computed, and an
    // empty array would say they were computed and found nothing — a
    // different statement about the same workspace.
    expect("hints" in body).toBe(false);
  });

  it("rejects a change-readiness request for a cwd outside the workspace", async () => {
    await server.close();
    server = createServer({
      workspaceRoot: "/workspace/repo",
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
    });
    const address = await server.listen();
    baseUrl = `http://127.0.0.1:${address.port}`;

    const response = await fetch(`${baseUrl}/api/change-readiness`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd: "/outside/repo" }),
    });

    expect(response.status).toBe(403);
  });

  it("rejects a change-readiness request that names no workspace", async () => {
    const response = await fetch(`${baseUrl}/api/change-readiness`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({}),
    });

    expect(response.status).toBe(400);
  });

  describe("run logs (a-change-shows-its-run-logs)", () => {
    it("lists one change's runs and returns one run's log", async () => {
      const cwd = await createTempWorkspace();
      const logs = createFileRunLogs(cwd);
      const log = logs.open({ runId: "run-a", agent: "claude-cli", kind: "implement", cwd, changeName: "demo" });
      log.event({ kind: "stdout", runId: "run-a", timestamp: "2026-09-21T10:00:00.000Z", chunk: "hello" });
      await log.end({ outcome: "completed" });
      await logs.open({ runId: "run-b", agent: "claude-cli", kind: "plan", cwd, changeName: "other" }).end({ outcome: "completed" });

      const listed = await fetch(`${baseUrl}/api/run-logs/list`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd, changeName: "demo" }) });
      const read = await fetch(`${baseUrl}/api/run-logs/read`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd, runId: "run-a" }) });

      expect(listed.status).toBe(200);
      expect(((await listed.json()) as Array<{ runId: string }>).map((run) => run.runId)).toEqual(["run-a"]);
      expect(read.status).toBe(200);
      expect(await read.json()).toEqual(expect.arrayContaining([expect.objectContaining({ type: "line", stream: "stdout", text: "hello" })]));
    });

    it("refuses a run id that names anything but a log, and says when there is none", async () => {
      const cwd = await createTempWorkspace();

      const escaping = await fetch(`${baseUrl}/api/run-logs/read`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd, runId: "../audit" }) });
      const missing = await fetch(`${baseUrl}/api/run-logs/read`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd, runId: "never-ran" }) });

      expect(escaping.status).toBe(400);
      expect(missing.status).toBe(404);
    });

    // a-change-shows-the-logs-of-its-own-worktree: the change is named, never
    // a path; a change with no worktree of its own reads the workspace root.
    it("reads a named change's log from the workspace root where it has no worktree, and refuses a change that is not a name", async () => {
      const cwd = await createTempWorkspace();
      await createFileRunLogs(cwd).open({ runId: "run-c", agent: "claude-cli", kind: "implement", cwd, changeName: "demo" }).end({ outcome: "completed" });

      const named = await fetch(`${baseUrl}/api/run-logs/read`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd, runId: "run-c", changeName: "demo" }) });
      const bad = await fetch(`${baseUrl}/api/run-logs/read`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd, runId: "run-c", changeName: 5 }) });

      expect(named.status).toBe(200);
      expect(bad.status).toBe(400);
    });
  });

  describe("change last runs (a-card-says-what-its-change-is-doing)", () => {
    it("reports each change's last run for an authorized cwd", async () => {
      const cwd = await createTempWorkspace();
      await mkdir(path.join(cwd, ".openspec-ui"), { recursive: true });
      const changeDir = path.join(cwd, "openspec", "changes", "demo");
      const lines = [
        { runId: "c1", agent: "claude-cli", cwd, changeDir, outcome: "started", timestamp: "2026-09-14T10:00:00.000Z", stage: "verify" },
        { runId: "c1", agent: "claude-cli", cwd, changeDir, outcome: "failed", timestamp: "2026-09-14T10:01:00.000Z", stage: "verify" },
        { runId: "c1", agent: "chain", cwd, changeDir, outcome: "failed", timestamp: "2026-09-14T10:01:00.010Z", stage: "verify", reason: "verify failed" },
      ];
      await writeFile(path.join(cwd, ".openspec-ui", "audit.jsonl"), lines.map((line) => JSON.stringify(line)).join("\n") + "\n", "utf8");

      const response = await fetch(`${baseUrl}/api/change-last-runs`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ cwd }),
      });
      const body = (await response.json()) as { byChange: Record<string, unknown> };

      expect(response.status).toBe(200);
      expect(body.byChange.demo).toMatchObject({ runId: "c1", outcome: "failed", stage: "verify", reason: "verify failed" });
    });

    it("rejects a request for a cwd outside the workspace", async () => {
      await server.close();
      server = createServer({
        workspaceRoot: "/workspace/repo",
        host: "127.0.0.1",
        port: 0,
        accessToken: ACCESS_TOKEN,
      });
      const address = await server.listen();
      baseUrl = `http://127.0.0.1:${address.port}`;

      const response = await fetch(`${baseUrl}/api/change-last-runs`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ cwd: "/outside/repo" }),
      });

      expect(response.status).toBe(403);
    });

    it("rejects a request that names no workspace", async () => {
      const response = await fetch(`${baseUrl}/api/change-last-runs`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({}),
      });

      expect(response.status).toBe(400);
    });
  });

  it("deletes an existing project-level template", async () => {
    const cwd = await createTempWorkspace();
    const projectDir = path.join(cwd, "openspec", "templates", "my-template");
    await mkdir(projectDir, { recursive: true });
    await writeFile(
      path.join(projectDir, "template.json"),
      JSON.stringify({ id: "my-template", title: "Mine", category: "c", version: "1.0.0", summary: "s", variables: [] }),
    );
    await writeFile(path.join(projectDir, "proposal.md"), "## Why\n");
    await writeFile(path.join(projectDir, "design.md"), "## Context\n");
    await writeFile(path.join(projectDir, "tasks.md"), "## 1. X\n");

    const response = await fetch(`${baseUrl}/api/templates/delete`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, id: "my-template" }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });

    const listResponse = await fetch(`${baseUrl}/api/templates/list`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    const listBody = (await listResponse.json()) as { project: unknown[] };
    expect(listBody.project).toHaveLength(0);
  });

  it("rejects deleting an unknown project-level template id", async () => {
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/templates/delete`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, id: "does-not-exist" }),
    });

    expect(response.status).toBe(404);
  });

  it("customizes a built-in template then rejects a second customize of the same id", async () => {
    const cwd = await createTempWorkspace();

    const first = await fetch(`${baseUrl}/api/templates/customize`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, id: "python-sqlalchemy-alembic" }),
    });
    const firstBody = (await first.json()) as { manifest: { forkedFrom?: { id: string; version: string } } };
    expect(first.status).toBe(200);
    expect(firstBody.manifest.forkedFrom).toEqual({ id: "python-sqlalchemy-alembic", version: "1.0.0" });

    const second = await fetch(`${baseUrl}/api/templates/customize`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, id: "python-sqlalchemy-alembic" }),
    });
    expect(second.status).toBe(409);
  });

  it("renders a built-in template with a supplied variable substituted", async () => {
    const cwd = await createTempWorkspace();

    const response = await fetch(`${baseUrl}/api/templates/render`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({
        cwd,
        origin: "built-in",
        id: "python-sqlalchemy-alembic",
        variables: { packageName: "myapp" },
      }),
    });
    const body = (await response.json()) as { proposal: string };

    expect(response.status).toBe(200);
    expect(body.proposal).toContain("myapp/db.py");
    expect(body.proposal).not.toContain("{{packageName}}");
  });

  it("loads persisted process history and cleanup through the recovery adapter", async () => {
    const cwd = await createTempWorkspace();
    await new WorkbenchRunJournal(cwd).save({
      processes: [{
        id: "persisted-run",
        operation: "review",
        mutating: false,
        state: "completed",
        createdAt: "2026-01-01T00:00:00.000Z",
      }],
      checkpointSessions: [],
    });

    const listed = await fetch(`${baseUrl}/api/processes/list`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });
    expect(listed.status).toBe(200);
    expect(await listed.json()).toEqual([expect.objectContaining({ id: "persisted-run", state: "completed" })]);

    const cleaned = await fetch(`${baseUrl}/api/processes/cleanup`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, cutoff: "2026-07-01T00:00:00.000Z" }),
    });
    expect(cleaned.status).toBe(200);
    expect(await cleaned.json()).toEqual({ removed: 1, retained: 0 });
    expect((await new WorkbenchRunJournal(cwd).load()).processes).toEqual([]);
  });

  // every-varying-check-has-a-budget:
  // measured 2026-09-05 at 653ms test time idle and 8.07s test time under
  // deliberate 8-worker co-load; this is slow-under-load, not stalled.
  it("rolls back every process for a change across two checkpoints, to the earliest state", async () => {
    const cwd = await createTempWorkspace();
    const filePath = path.join(cwd, "shared.txt");
    await writeFile(filePath, "v0", "utf8");
    const checkpoint1 = await captureCheckpoint(cwd);
    await writeFile(filePath, "v1", "utf8");
    await finalizeCheckpoint(checkpoint1);
    const checkpoint2 = await captureCheckpoint(cwd);
    await writeFile(filePath, "v2", "utf8");
    await finalizeCheckpoint(checkpoint2);
    await new WorkbenchRunJournal(cwd).save({
      processes: [
        { id: "run-1", operation: "implement", changeName: "demo-change", mutating: true, state: "completed", createdAt: "2026-08-01T00:00:00.000Z" },
        { id: "run-2", operation: "implement", changeName: "demo-change", mutating: true, state: "completed", createdAt: "2026-08-02T00:00:00.000Z" },
      ],
      checkpointSessions: [
        { processId: "run-1", changeName: "demo-change", checkpoint: serializeCheckpoint(checkpoint1) },
        { processId: "run-2", changeName: "demo-change", checkpoint: serializeCheckpoint(checkpoint2) },
      ],
    });

    const response = await fetch(`${baseUrl}/api/processes/rollback-change`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, changeName: "demo-change" }),
    });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ restored: ["shared.txt"], conflicts: [] });
    expect(await readFile(filePath, "utf8")).toBe("v0");
  }, 20_000);

  it("returns actionable diagnostics without replacing a future run journal", async () => {
    const cwd = await createTempWorkspace();
    const journal = new WorkbenchRunJournal(cwd);
    await journal.save({ processes: [], checkpointSessions: [] });
    const futureJournal = JSON.stringify({ version: 99, processes: [], checkpointSessions: [] });
    await writeFile(journal.filePath, futureJournal, "utf8");

    const response = await fetch(`${baseUrl}/api/processes/list`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd }),
    });

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({
      error: expect.stringContaining("Upgrade OpenSpec Workbench to recover runs"),
    });
    expect(await readFile(journal.filePath, "utf8")).toBe(futureJournal);
  });

  // main-catches-up-with-what-landed 3.1: the two routes, over a workspace
  // that is not a git repository at all - which is the honest shape of "the
  // repository cannot answer".
  describe("the drift between a checkout and its remote", () => {
    it("answers null where the repository cannot say", async () => {
      const cwd = await createTempWorkspace();

      const response = await fetch(`${baseUrl}/api/main-drift`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ cwd }),
      });
      const body = (await response.json()) as { drift: unknown };

      expect(response.status).toBe(200);
      expect(body.drift).toBeNull();
    });

    it("refuses a body with no cwd", async () => {
      const response = await fetch(`${baseUrl}/api/main-drift`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({}),
      });

      expect(response.status).toBe(400);
    });

    it("answers a catch-up with a refusal rather than a failure", async () => {
      const cwd = await createTempWorkspace();

      const response = await fetch(`${baseUrl}/api/main-drift/catch-up`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ cwd }),
      });
      const body = (await response.json()) as { ok: boolean; why?: string };

      expect(response.status).toBe(200);
      expect(body.ok).toBe(false);
      expect(typeof body.why).toBe("string");
    });
  });
});

describe("server — WebSocket /api/ws", () => {
  // `implement` is the one mutating command kind, and is now routed through
  // WorkbenchRecoveryService's real (fs-backed) scheduler/lease (ADR 0010,
  // packages/server/src/websocket.ts) — unlike `statusCommand`'s fake
  // "/workspace/repo", these tests need a real, cleaned-up temp workspace,
  // or they write stray `.openspec-ui/` files outside any sandbox.
  let wsImplementCommand: Command;

  beforeEach(async () => {
    const workspaceRoot = await createTempWorkspace();
    wsImplementCommand = {
      ...implementCommand,
      cwd: workspaceRoot,
      context: { changeDir: path.join(workspaceRoot, "openspec", "changes", "x") },
    };
    await startServer(new Map([["fake-agent", fakeRunner(ALL_EVENT_VARIANTS)]]));
  });

  it("streams every event variant back over the same connection, in order", async () => {
    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));

    const received: Event[] = [];
    const done = new Promise<void>((resolve) => {
      client.on("message", (raw) => {
        received.push(JSON.parse(raw.toString()) as Event);
        if (received.length === ALL_EVENT_VARIANTS.length) resolve();
      });
    });

    client.send(JSON.stringify(wsImplementCommand));
    await done;

    expect(received).toEqual(ALL_EVENT_VARIANTS);
    client.close();
  });

  it("ignores malformed messages without closing the connection", async () => {
    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));

    client.send("not json");
    client.send(JSON.stringify({ not: "a command" }));

    // The connection stays open and continues handling valid commands.
    const received: Event[] = [];
    const done = new Promise<void>((resolve) => {
      client.on("message", (raw) => {
        received.push(JSON.parse(raw.toString()) as Event);
        if (received.length === ALL_EVENT_VARIANTS.length) resolve();
      });
    });
    client.send(JSON.stringify(wsImplementCommand));
    await done;

    expect(received).toEqual(ALL_EVENT_VARIANTS);
    client.close();
  });

  it("sends a failed event for an unknown agentId instead of crashing", async () => {
    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));

    const received: Event[] = [];
    const done = new Promise<void>((resolve) => {
      client.on("message", (raw) => {
        received.push(JSON.parse(raw.toString()) as Event);
        resolve();
      });
    });
    client.send(JSON.stringify({ ...wsImplementCommand, agentId: "does-not-exist" }));
    await done;

    expect(received).toEqual([expect.objectContaining({ kind: "failed", runId: "run-1" })]);
    client.close();
  });

  it("passes a resolvePermission command through to the resolved AgentRunner unchanged, with no server-side handling of its own", async () => {
    const receivedCommands: Command[] = [];
    const recordingRunner: AgentRunner = {
      run(command: Command): AsyncIterable<Event> {
        receivedCommands.push(command);
        // Deliberately yields nothing — mirrors createAgentRunner's own
        // "resolvePermission" branch (agent-runner.ts), which resolves a
        // pending promise on some other still-open call and produces no
        // event of its own for this call.
        return { [Symbol.asyncIterator]: () => ({ next: async () => ({ value: undefined, done: true }) }) };
      },
    };
    await server.close();
    await startServer(new Map([["fake-agent", recordingRunner]]));

    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));

    const resolvePermissionCommand: Command = {
      kind: "resolvePermission",
      cwd: wsImplementCommand.cwd,
      runId: "run-1",
      agentId: "fake-agent",
      context: { changeDir: wsImplementCommand.context.changeDir },
      permissionRequestId: "perm-1",
      permissionOutcome: "allow",
    };
    client.send(JSON.stringify(resolvePermissionCommand));
    // No terminal/other event is expected back for this command — instead
    // wait for a subsequent, ordinary command's own response to confirm
    // the connection stayed open and usable.
    const received: Event[] = [];
    const done = new Promise<void>((resolve) => {
      client.on("message", (raw) => {
        received.push(JSON.parse(raw.toString()) as Event);
        resolve();
      });
    });
    client.send(JSON.stringify({ ...wsImplementCommand, agentId: "does-not-exist" }));
    await done;

    expect(receivedCommands).toEqual([expect.objectContaining(resolvePermissionCommand)]);
    expect(received).toEqual([expect.objectContaining({ kind: "failed" })]);
    client.close();
  });

  // a-change-is-run-from-its-card 2.3
  it("holds a run it started over the socket while it runs, for that workspace only", async () => {
    let release: (() => void) | undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const gatedRunner: AgentRunner = {
      async *run(command: Command): AsyncIterable<Event> {
        yield { kind: "started", runId: command.runId, timestamp: "t1", command: command.kind, cwd: command.cwd };
        await gate;
        yield { kind: "completed", runId: command.runId, timestamp: "t2" };
      },
    };
    await server.close();
    await startServer(new Map([["fake-agent", gatedRunner]]));
    const liveRunsFor = async (cwd: string) => {
      const response = await fetch(`${baseUrl}/api/live-runs`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd }) });
      expect(response.status).toBe(200);
      return ((await response.json()) as { runs: Array<{ runId: string; kind: string; changeName: string | null }> }).runs;
    };

    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));
    const received: Event[] = [];
    let onMessage: (() => void) | undefined;
    client.on("message", (raw) => {
      received.push(JSON.parse(raw.toString()) as Event);
      onMessage?.();
    });
    const until = (kind: Event["kind"]) => new Promise<void>((resolve) => {
      onMessage = () => {
        if (received.some((event) => event.kind === kind)) resolve();
      };
      onMessage();
    });

    client.send(JSON.stringify({ ...wsImplementCommand, kind: "review" }));
    await until("started");

    expect(await liveRunsFor(wsImplementCommand.cwd)).toEqual([expect.objectContaining({ runId: "run-1", kind: "review", changeName: "x" })]);
    expect(await liveRunsFor(await createTempWorkspace())).toEqual([]);

    release?.();
    await until("completed");
    expect(await liveRunsFor(wsImplementCommand.cwd)).toEqual([]);
    client.close();
  });

  // a-run-elsewhere-can-be-asked-to-stop 3.6: the route asks only a run it
  // reads as live, and says why it did not.
  it("refuses to ask an unknown instance to stop, and a request with no reason", async () => {
    const cwd = await createTempWorkspace();

    const unknown = await fetch(`${baseUrl}/api/runs/ask-to-stop`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, instanceId: "no-such-run", reason: "live check" }),
    });
    const noReason = await fetch(`${baseUrl}/api/runs/ask-to-stop`, {
      method: "POST",
      headers: JSON_HEADERS,
      body: JSON.stringify({ cwd, instanceId: "no-such-run", reason: "  " }),
    });

    expect(unknown.status).toBe(400);
    expect(((await unknown.json()) as { error: string }).error).toContain("no live run reports itself as no-such-run");
    expect(noReason.status).toBe(400);
  });

  it("refuses a live-runs request that names no workspace, or one outside it", async () => {
    const noCwd = await fetch(`${baseUrl}/api/live-runs`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({}) });
    expect(noCwd.status).toBe(400);

    await server.close();
    server = createServer({ workspaceRoot: "/workspace/repo", host: "127.0.0.1", port: 0, accessToken: ACCESS_TOKEN });
    const address = await server.listen();
    baseUrl = `http://127.0.0.1:${address.port}`;
    const outside = await fetch(`${baseUrl}/api/live-runs`, { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ cwd: "/outside/repo" }) });
    expect(outside.status).toBe(403);
  });

  // a-change-is-run-from-its-card 1.3
  it("carries a stop command, reason included, through to the resolved AgentRunner", async () => {
    const receivedCommands: Command[] = [];
    const recordingRunner: AgentRunner = {
      async *run(command: Command): AsyncIterable<Event> {
        receivedCommands.push(command);
        yield { kind: "stopRequested", runId: command.runId, timestamp: "t", reason: command.reason ?? "", outcome: "nothing-to-stop" };
      },
    };
    await server.close();
    await startServer(new Map([["fake-agent", recordingRunner]]));

    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));
    const received: Event[] = [];
    const done = new Promise<void>((resolve) => {
      client.on("message", (raw) => {
        received.push(JSON.parse(raw.toString()) as Event);
        resolve();
      });
    });

    const stopCommand: Command = { ...wsImplementCommand, kind: "stop", reason: "wrong branch" };
    client.send(JSON.stringify(stopCommand));
    await done;

    expect(receivedCommands).toEqual([expect.objectContaining({ kind: "stop", reason: "wrong branch" })]);
    expect(received).toEqual([expect.objectContaining({ kind: "stopRequested", reason: "wrong branch", outcome: "nothing-to-stop" })]);
    client.close();
  });

  // the-standalone-panel-follows-its-run: the AI panel's answer names no
  // agent, and the default runner has never heard of a run started on
  // another, so it answered nothing and the run waited for ever.
  it("carries a permission's answer to the runner that holds the run, not the default one", async () => {
    const defaultCommands: Command[] = [];
    const defaultRunner: AgentRunner = {
      async *run(command: Command): AsyncIterable<Event> {
        defaultCommands.push(command);
        yield* []; // answers nothing
      },
    };
    let answer: ((outcome: string) => void) | undefined;
    const answered = new Promise<string>((resolve) => { answer = resolve; });
    const askingRunner: AgentRunner = {
      async *run(command: Command): AsyncIterable<Event> {
        if (command.kind === "resolvePermission") {
          answer?.(`${command.permissionRequestId}:${command.permissionOutcome}`);
          return;
        }
        yield { kind: "started", runId: command.runId, timestamp: "t", command: command.kind, cwd: command.cwd };
        yield { kind: "permissionRequest", runId: command.runId, timestamp: "t", requestId: "req-1", description: "run openspec status" };
        yield { kind: "completed", runId: command.runId, timestamp: "t", summary: await answered };
      },
    };
    await server.close();
    await startServer(new Map([[DEFAULT_AGENT_ID, defaultRunner], ["asking-agent", askingRunner]]));

    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));
    const received: Event[] = [];
    const completed = new Promise<void>((resolve) => {
      client.on("message", (raw) => {
        const event = JSON.parse(raw.toString()) as Event;
        received.push(event);
        if (event.kind === "permissionRequest") {
          client.send(JSON.stringify({
            kind: "resolvePermission",
            cwd: wsImplementCommand.cwd,
            runId: event.runId,
            context: wsImplementCommand.context,
            permissionRequestId: event.requestId,
            permissionOutcome: "allow",
          }));
        }
        if (event.kind === "completed") resolve();
      });
    });

    client.send(JSON.stringify({ ...wsImplementCommand, kind: "plan", agentId: "asking-agent" }));
    await completed;

    expect(received.at(-1)).toMatchObject({ kind: "completed", summary: "req-1:allow" });
    expect(defaultCommands).toEqual([]);
    client.close();
  });

  // the-agent-asks-the-operator (ADR 0042): an answer from the standalone
  // panel names no agent either, and goes where the waiting run is held.
  it("carries an answer to an agent's question to the runner that holds the run", async () => {
    const defaultCommands: Command[] = [];
    const defaultRunner: AgentRunner = {
      async *run(command: Command): AsyncIterable<Event> {
        defaultCommands.push(command);
        yield* [];
      },
    };
    let answer: ((text: string) => void) | undefined;
    const answered = new Promise<string>((resolve) => { answer = resolve; });
    const askingRunner: AgentRunner = {
      async *run(command: Command): AsyncIterable<Event> {
        if (command.kind === "answerQuestion") {
          answer?.(`${command.questionId}:${command.answer}`);
          yield { kind: "questionAnswered", runId: command.runId, timestamp: "t", questionId: command.questionId ?? "", answer: command.answer ?? "" };
          return;
        }
        yield { kind: "started", runId: command.runId, timestamp: "t", command: command.kind, cwd: command.cwd };
        yield { kind: "awaitingAnswers", runId: command.runId, timestamp: "t", questions: [{ questionId: "Q-1", text: "Which database?" }] };
        yield { kind: "completed", runId: command.runId, timestamp: "t", summary: await answered };
      },
    };
    await server.close();
    await startServer(new Map([[DEFAULT_AGENT_ID, defaultRunner], ["asking-agent", askingRunner]]));

    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));
    const received: Event[] = [];
    const completed = new Promise<void>((resolve) => {
      client.on("message", (raw) => {
        const event = JSON.parse(raw.toString()) as Event;
        received.push(event);
        if (event.kind === "awaitingAnswers") {
          client.send(JSON.stringify({
            kind: "answerQuestion",
            cwd: wsImplementCommand.cwd,
            runId: event.runId,
            context: wsImplementCommand.context,
            questionId: "Q-1",
            answer: "Postgres",
          }));
        }
        if (event.kind === "completed") resolve();
      });
    });

    client.send(JSON.stringify({ ...wsImplementCommand, kind: "review", agentId: "asking-agent" }));
    await completed;

    expect(received.at(-1)).toMatchObject({ kind: "completed", summary: "Q-1:Postgres" });
    expect(defaultCommands).toEqual([]);
    client.close();
  });

  it("rejects a stage configured with dispatch \"vscode-chat\" instead of running a CLI", async () => {
    const { writeGlobalHarnessConfig } = await vi.importActual<typeof import("@openspec-ui/core")>("@openspec-ui/core");
    await writeGlobalHarnessConfig(wsImplementCommand.cwd, {
      stepAgents: { apply: "vscode-chat" },
    });

    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));

    const received: Event[] = [];
    const done = new Promise<void>((resolve) => {
      client.on("message", (raw) => {
        received.push(JSON.parse(raw.toString()) as Event);
        resolve();
      });
    });
    client.send(JSON.stringify(wsImplementCommand));
    await done;

    expect(received).toEqual([expect.objectContaining({ kind: "failed", runId: wsImplementCommand.runId })]);
    expect((received[0] as { reason: string }).reason).toContain("vscode-chat");
    client.close();
  });

  it("blocks a second server's implement run while another server holds the workspace lease, and unblocks once it finishes", async () => {
    const workspaceRoot = await createTempWorkspace();
    const command = {
      ...implementCommand,
      cwd: workspaceRoot,
      context: { changeDir: path.join(workspaceRoot, "openspec", "changes", "x") },
    };
    let releaseFirstRun!: () => void;
    const firstRunGate = new Promise<void>((resolve) => { releaseFirstRun = resolve; });
    const firstServer = createServer({
      workspaceRoot,
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
      allowExternalCwd: true,
      runners: new Map<string, AgentRunner>([["fake-agent", {
        async *run(): AsyncIterable<Event> {
          yield { kind: "started", runId: "run-1", timestamp: "t1", command: "implement", cwd: workspaceRoot };
          await firstRunGate;
          yield { kind: "completed", runId: "run-1", timestamp: "t2" };
        },
      }]]),
    });
    const secondServer = createServer({
      workspaceRoot,
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
      allowExternalCwd: true,
      runners: new Map([["fake-agent", fakeRunner(ALL_EVENT_VARIANTS)]]),
    });

    try {
      const firstAddress = await firstServer.listen();
      const secondAddress = await secondServer.listen();
      const firstClient = new WebSocket(
        `ws://127.0.0.1:${firstAddress.port}/api/ws`,
        ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`],
      );
      await new Promise((resolve) => firstClient.once("open", resolve));
      const firstStarted = new Promise<void>((resolve) => {
        firstClient.on("message", (raw) => {
          if ((JSON.parse(raw.toString()) as Event).kind === "started") resolve();
        });
      });
      firstClient.send(JSON.stringify(command));
      await firstStarted; // the first server has acquired the lease and is mid-run

      const secondClient = new WebSocket(
        `ws://127.0.0.1:${secondAddress.port}/api/ws`,
        ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`],
      );
      await new Promise((resolve) => secondClient.once("open", resolve));
      const secondReceived = await new Promise<Event[]>((resolve) => {
        const events: Event[] = [];
        secondClient.on("message", (raw) => {
          events.push(JSON.parse(raw.toString()) as Event);
          resolve(events);
        });
        secondClient.send(JSON.stringify(command));
      });

      expect(secondReceived).toHaveLength(1);
      expect(secondReceived[0]).toMatchObject({ kind: "failed", runId: command.runId });
      expect((secondReceived[0] as { reason: string }).reason).toContain("standalone server");
      secondClient.close();

      releaseFirstRun();
      await new Promise((resolve) => setTimeout(resolve, 50));
      firstClient.close();
    } finally {
      await firstServer.close();
      await secondServer.close();
    }
  });

  it("rejects unauthenticated and hostile-origin handshakes", async () => {
    const unauthenticated = new WebSocket(wsUrl);
    const unauthenticatedError = await new Promise<Error>((resolve) => {
      unauthenticated.once("error", resolve);
    });
    expect(unauthenticatedError.message).toContain("401");

    const hostileOrigin = new WebSocket(
      wsUrl,
      ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`],
      { origin: "https://attacker.example" },
    );
    const hostileOriginError = await new Promise<Error>((resolve) => {
      hostileOrigin.once("error", resolve);
    });
    expect(hostileOriginError.message).toContain("401");
  });

  it("closes a connection that exceeds the WebSocket payload limit", async () => {
    await server.close();
    server = createServer({
      workspaceRoot: "/workspace/repo",
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
      maxPayloadBytes: 64,
    });
    const address = await server.listen();
    wsUrl = `ws://127.0.0.1:${address.port}/api/ws`;

    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));
    const closed = new Promise<number>((resolve) => client.once("close", resolve));
    client.send("x".repeat(128));
    await expect(closed).resolves.toBe(1009);
  });

  // Contract test for the two protocol members
  // `agentic-harness-autonomy` adds (ADR 0012): a "chain" command must
  // reach `HarnessChainRunner` (not a plain `AgentRunner`) and produce a
  // `checkpoint` event over the wire; a "cancel" targeting that same
  // `runId` must resolve the paused checkpoint (not fall through to the
  // generic single-stage cancel path) and end the chain with `cancelled`.
  it("routes a chain command to HarnessChainRunner and resolves cancel against its checkpoint", async () => {
    const workspaceRoot = await createTempWorkspace();
    const { writeGlobalHarnessConfig } = await vi.importActual<typeof import("@openspec-ui/core")>("@openspec-ui/core");
    await writeGlobalHarnessConfig(workspaceRoot, {
      autonomyLevel: "semi-autonomous",
      stepAgents: { propose: "claude-cli" },
    });

    mockCliJson({
      changeName: "demo",
      schemaName: "spec-driven",
      progress: { total: 3, complete: 0, remaining: 3 },
      artifacts: [
        { id: "proposal", outputPath: "proposal.md", status: "pending", requires: [] },
        { id: "design", outputPath: "design.md", status: "pending", requires: [] },
        { id: "tasks", outputPath: "tasks.md", status: "pending", requires: [] },
      ],
      root: { path: workspaceRoot, source: "cwd" },
    });

    await server.close();
    server = createServer({
      workspaceRoot,
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
      allowExternalCwd: true,
      runners: new Map<string, AgentRunner>([
        [
          "claude-cli",
          fakeRunner([
            { kind: "started", runId: "chain-1", timestamp: "t1", command: "plan", cwd: workspaceRoot },
            { kind: "completed", runId: "chain-1", timestamp: "t2" },
          ]),
        ],
      ]),
    });
    const address = await server.listen();
    wsUrl = `ws://127.0.0.1:${address.port}/api/ws`;

    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));

    const received: Event[] = [];
    const sawCheckpoint = new Promise<void>((resolve) => {
      client.on("message", (raw) => {
        const event = JSON.parse(raw.toString()) as Event;
        received.push(event);
        if (event.kind === "checkpoint") resolve();
      });
    });

    const chainCommand: Command = {
      kind: "chain",
      cwd: workspaceRoot,
      runId: "chain-1",
      context: { changeDir: path.join(workspaceRoot, "openspec", "changes", "demo") },
    };
    client.send(JSON.stringify(chainCommand));
    await sawCheckpoint;

    expect(received).toEqual([
      expect.objectContaining({ kind: "started", command: "chain" }),
      // The chain announces a stage before it begins, so a surface can
      // attribute the first stage's output — including what it spent — to
      // it (usage-visible-while-running).
      expect.objectContaining({ kind: "stageStarted", stage: "propose", agentId: "claude-cli" }),
      expect.objectContaining({ kind: "started", command: "plan" }),
      expect.objectContaining({ kind: "checkpoint", stage: "propose", nextStage: "review" }),
    ]);

    const afterCancel: Event[] = [];
    const cancelled = new Promise<void>((resolve) => {
      client.on("message", (raw) => {
        const event = JSON.parse(raw.toString()) as Event;
        afterCancel.push(event);
        if (event.kind === "cancelled") resolve();
      });
    });
    client.send(JSON.stringify({ kind: "cancel", cwd: workspaceRoot, runId: "chain-1", context: chainCommand.context }));
    await cancelled;

    // a-change-is-run-from-its-card 4.1: the cancel is answered on the
    // socket that sent it.
    expect(afterCancel).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "cancelling", runId: "chain-1", attempted: "termination-requested" }),
    ]));
    client.close();
  });

  // a-change-is-run-from-its-card 4.1
  it("stops a chain at its checkpoint over the socket, answering with stopRequested before cancelled", async () => {
    const workspaceRoot = await createTempWorkspace();
    const { writeGlobalHarnessConfig } = await vi.importActual<typeof import("@openspec-ui/core")>("@openspec-ui/core");
    await writeGlobalHarnessConfig(workspaceRoot, {
      autonomyLevel: "semi-autonomous",
      stepAgents: { propose: "claude-cli" },
    });
    mockCliJson({
      changeName: "demo",
      schemaName: "spec-driven",
      progress: { total: 3, complete: 0, remaining: 3 },
      artifacts: [
        { id: "proposal", outputPath: "proposal.md", status: "pending", requires: [] },
        { id: "design", outputPath: "design.md", status: "pending", requires: [] },
        { id: "tasks", outputPath: "tasks.md", status: "pending", requires: [] },
      ],
      root: { path: workspaceRoot, source: "cwd" },
    });

    await server.close();
    server = createServer({
      workspaceRoot,
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
      allowExternalCwd: true,
      runners: new Map<string, AgentRunner>([
        [
          "claude-cli",
          fakeRunner([
            { kind: "started", runId: "chain-2", timestamp: "t1", command: "plan", cwd: workspaceRoot },
            { kind: "completed", runId: "chain-2", timestamp: "t2" },
          ]),
        ],
      ]),
    });
    const address = await server.listen();
    wsUrl = `ws://127.0.0.1:${address.port}/api/ws`;

    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));
    const received: Event[] = [];
    let settle: ((kind: Event["kind"]) => void) | undefined;
    client.on("message", (raw) => {
      const event = JSON.parse(raw.toString()) as Event;
      received.push(event);
      settle?.(event.kind);
    });
    const until = (kind: Event["kind"]) => new Promise<void>((resolve) => {
      if (received.some((event) => event.kind === kind)) resolve();
      settle = (seen) => {
        if (seen === kind) resolve();
      };
    });

    const chainCommand: Command = {
      kind: "chain",
      cwd: workspaceRoot,
      runId: "chain-2",
      context: { changeDir: path.join(workspaceRoot, "openspec", "changes", "demo") },
    };
    client.send(JSON.stringify(chainCommand));
    await until("checkpoint");

    client.send(JSON.stringify({ kind: "stop", cwd: workspaceRoot, runId: "chain-2", reason: "wrong branch", context: chainCommand.context }));
    await until("cancelled");

    const stopAt = received.findIndex((event) => event.kind === "stopRequested");
    expect(received[stopAt]).toMatchObject({ runId: "chain-2", reason: "wrong branch", outcome: "asked" });
    expect(received.findIndex((event) => event.kind === "cancelled")).toBeGreaterThan(stopAt);
    expect(received.filter((event) => event.kind === "stopRequested")).toHaveLength(1);
    client.close();
  });

  // chain-answers-a-permission-request: a "resolvePermission" naming an
  // active chain's runId must reach the stage's own runner — the same
  // routing gap "cancel" had before harness-cancel-stops-the-run, one
  // command kind over (see harness-chain-runner.ts's `resolvePermission()`).
  it("routes a resolvePermission command to the chain's stage in flight, not the generic single-stage path", async () => {
    const workspaceRoot = await createTempWorkspace();
    const { writeGlobalHarnessConfig } = await vi.importActual<typeof import("@openspec-ui/core")>("@openspec-ui/core");
    await writeGlobalHarnessConfig(workspaceRoot, {
      autonomyLevel: "semi-autonomous",
      stepAgents: { propose: "claude-cli" },
    });

    mockCliJson({
      changeName: "demo",
      schemaName: "spec-driven",
      progress: { total: 3, complete: 0, remaining: 3 },
      artifacts: [
        { id: "proposal", outputPath: "proposal.md", status: "pending", requires: [] },
        { id: "design", outputPath: "design.md", status: "pending", requires: [] },
        { id: "tasks", outputPath: "tasks.md", status: "pending", requires: [] },
      ],
      root: { path: workspaceRoot, source: "cwd" },
    });

    const calls: Command[] = [];
    let releaseStage: (() => void) | undefined;
    const stageRunner: AgentRunner = {
      async *run(command) {
        calls.push(command);
        if (command.kind === "resolvePermission") return;
        yield { kind: "started", runId: command.runId, timestamp: "t1", command: command.kind, cwd: command.cwd };
        await new Promise<void>((resolve) => {
          releaseStage = resolve;
        });
        yield { kind: "completed", runId: command.runId, timestamp: "t2" };
      },
    };

    await server.close();
    server = createServer({
      workspaceRoot,
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
      allowExternalCwd: true,
      runners: new Map<string, AgentRunner>([["claude-cli", stageRunner]]),
    });
    const address = await server.listen();
    wsUrl = `ws://127.0.0.1:${address.port}/api/ws`;

    const client = new WebSocket(wsUrl, ["openspec-ui", `openspec-ui-token.${ACCESS_TOKEN}`]);
    await new Promise((resolve) => client.once("open", resolve));

    const sawStageStarted = new Promise<void>((resolve) => {
      client.on("message", (raw) => {
        const event = JSON.parse(raw.toString()) as Event;
        if (event.kind === "started" && event.command === "plan") resolve();
      });
    });

    const chainCommand: Command = {
      kind: "chain",
      cwd: workspaceRoot,
      runId: "chain-1",
      context: { changeDir: path.join(workspaceRoot, "openspec", "changes", "demo") },
    };
    client.send(JSON.stringify(chainCommand));
    await sawStageStarted;

    client.send(
      JSON.stringify({
        kind: "resolvePermission",
        cwd: workspaceRoot,
        runId: "chain-1",
        context: chainCommand.context,
        permissionRequestId: "req-1",
        permissionOutcome: "allow",
      }),
    );

    await vi.waitFor(() => expect(calls.some((c) => c.kind === "resolvePermission")).toBe(true));
    // Reached the stage's own runner, not `claude-cli`'s single-stage
    // dispatch path (which would resolve by `command.agentId` — undefined
    // for this command — and answer nothing).
    expect(calls.at(-1)).toMatchObject({ kind: "resolvePermission", permissionRequestId: "req-1" });

    releaseStage?.();
    client.close();
  });
});

describe("server — audit persistence (task 4.1, audit-log-persistence)", () => {
  // This describe's tests create and close their own local server
  // instance(s) (`firstServer`/`secondServer` below) rather than the
  // shared `server` variable other blocks' `beforeEach` reassigns —
  // `startServer` here keeps that shared variable pointing at a live
  // server too, so the top-level `afterEach`'s `server?.close()` has a
  // real, not-already-closed server to close.
  beforeEach(async () => {
    await startServer(new Map());
  });

  it("a run recorded through the server's runners appears in the audit file, and a second server instance over the same workspace reads it back", async () => {
    const workspaceRoot = await createTempWorkspace();
    const command: Command = {
      ...implementCommand,
      cwd: workspaceRoot,
      context: { changeDir: path.join(workspaceRoot, "openspec", "changes", "x") },
    };

    // Mirrors cli.ts's real wiring: one `FileAuditLog` shared between the
    // runner it audits and the server's `auditLog` option.
    const firstAuditLog = new FileAuditLog(auditLogPath(workspaceRoot));
    const fakeAdapter: AgentAdapter = {
      name: "fake-agent",
      buildInvocation: () => ({ kind: "process", executable: "fake", args: [] }),
      async *execute(): AsyncIterable<Event> {
        yield { kind: "completed", runId: command.runId, timestamp: "t" };
      },
    };
    const auditedRunner = createAgentRunner(fakeAdapter, {
      workspaceRoot,
      allowlist: { "fake-agent": [{ executable: "fake", argsAllowed: () => true }] },
      auditLog: firstAuditLog,
    });

    const firstServer = createServer({
      workspaceRoot,
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
      allowExternalCwd: true,
      auditLog: firstAuditLog,
      runners: new Map([["fake-agent", auditedRunner]]),
    });

    try {
      const address = await firstServer.listen();
      const res = await fetch(`http://127.0.0.1:${address.port}/api/status`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify(command),
      });
      expect(res.status).toBe(200);

      const auditPath = auditLogPath(workspaceRoot);
      // Two entries are recorded for this run ("started", then "completed"
      // in the finally block) — wait for both, not just the first, before
      // closing the server and reading back from a second instance.
      await vi.waitFor(async () => {
        const raw = await readFile(auditPath, "utf8");
        expect(raw.trim().split("\n").length).toBeGreaterThanOrEqual(2);
      });
    } finally {
      await firstServer.close();
    }

    // A second, fresh server instance over the same workspace root — its
    // own `FileAuditLog`, pointed at the same file — reads back what the
    // first instance persisted, proving the entries survive past the
    // process that wrote them rather than living only in the first
    // instance's memory.
    const secondAuditLog = new FileAuditLog(auditLogPath(workspaceRoot));
    const secondServer = createServer({
      workspaceRoot,
      host: "127.0.0.1",
      port: 0,
      accessToken: ACCESS_TOKEN,
      allowExternalCwd: true,
      auditLog: secondAuditLog,
      runners: new Map<string, AgentRunner>(),
    });
    try {
      await secondServer.listen();
      const entries = await secondAuditLog.readEntries();
      expect(entries.some((e) => e.runId === command.runId && e.outcome === "started")).toBe(true);
      expect(entries.some((e) => e.runId === command.runId && e.outcome === "completed")).toBe(true);
    } finally {
      await secondServer.close();
    }
  });
});
