import { EventEmitter } from "node:events";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { EOL, tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";

// every-varying-check-has-a-budget:
// measured 2026-09-05 for this file alone at 0.0s idle and 0.2s
// under deliberate 8-worker CPU co-load, for its slowest single test.
vi.setConfig({ testTimeout: 15_000 });

// `openspec` resolves to a `.cmd` shim on Windows — openspec.ts spawns it
// via `cross-spawn` (see the comment there), not plain `execFile`. The mock
// emulates the child process using the same pattern as agents/shared.test.ts.
class FakeChildProcess extends EventEmitter {
  stdout = new EventEmitter();
  stderr = new EventEmitter();
}

const spawnMock = vi.fn();
vi.mock("cross-spawn", () => ({
  default: (...args: unknown[]) => spawnMock(...args),
}));

const {
  OpenSpecCliCompatibilityError,
  archiveChange,
  createChange,
  initOpenSpec,
  instructionsForArtifact,
  listChanges,
  listSpecs,
  readOpenSpecLocations,
  readOpenSpecStore,
  showChange,
  statusChange,
  validateChange,
} = await import("./openspec.js");

/** Emits the command's stdout and reported result on the next tick. */
function mockSuccessfulSpawn(stdout: string, exitCode = 0): void {
  const child = new FakeChildProcess();
  // The output arrives once the process has been started, as a real
  // one's does: emitting before the call raced anything the caller
  // awaits first (a-change-is-archived-with-nothing-open).
  spawnMock.mockImplementationOnce(() => {
    queueMicrotask(() => {
      child.stdout.emit("data", Buffer.from(stdout, "utf8"));
      child.emit("close", exitCode);
    });
    return child;
  });
}

const FIXTURES_DIR = path.join(import.meta.dirname, "openspec-fixtures");

async function loadFixture(name: string): Promise<string> {
  return readFile(path.join(FIXTURES_DIR, name), "utf8");
}

describe("openspec CLI wrapper (real CLI fixtures — task 5.3)", () => {
  it("reads the store and workset catalogs and scopes a spec request to a registered store", async () => {
    const registration = JSON.stringify({ stores: [{ id: "contracts", root: "/team/contracts" }] });
    mockSuccessfulSpawn(JSON.stringify({
      root: { path: "/team/checkout", source: "declared", store_id: "contracts", binding: "/team/web/openspec/.local/store-checkout.yaml" },
      members: [], status: [],
    }));
    mockSuccessfulSpawn(registration);
    mockSuccessfulSpawn(JSON.stringify({ worksets: [{ name: "checkout", members: [{ name: "web", path: "/team/web" }] }] }));
    const options = { cwd: "/team/web" };
    expect(await readOpenSpecLocations(options)).toEqual({
      planning: { kind: "dedicated", path: "/team/checkout", store: "contracts" },
      stores: [{ id: "contracts", root: "/team/contracts" }],
      worksets: [{ name: "checkout", members: [{ name: "web", path: "/team/web" }] }],
      issues: [],
    });
    await expect(readOpenSpecStore("--json", options)).rejects.toThrow("locally registered");
    mockSuccessfulSpawn(registration);
    await expect(readOpenSpecStore("missing", options)).rejects.toThrow("locally registered");
    mockSuccessfulSpawn(registration);
    mockSuccessfulSpawn(JSON.stringify({ specs: [{ id: "checkout-api", requirementCount: 2 }], root: {
      path: "/team/contracts", source: "explicit_store",
    } }));
    expect((await readOpenSpecStore("contracts", options)).specs).toEqual([{ id: "checkout-api", requirementCount: 2 }]);
    expect(spawnMock).toHaveBeenLastCalledWith("openspec", ["list", "--specs", "--json", "--store", "contracts"],
      { cwd: "/team/web", windowsHide: true });
  });

  it("keeps the available worksets when the installed store command gives an incompatible result", async () => {
    mockSuccessfulSpawn("", 1);
    mockSuccessfulSpawn("{}");
    mockSuccessfulSpawn('{"worksets":[]}');
    const result = await readOpenSpecLocations({ cwd: "/team/web" });
    expect(result).toMatchObject({ planning: { kind: "unavailable" }, stores: [], worksets: [],
      issues: [expect.stringContaining("stores could not be read")] });
  });

  it("reports an unbound dedicated checkout without substituting the registered Store", async () => {
    mockSuccessfulSpawn(JSON.stringify({ root: null, members: [], status: [{
      severity: "error", code: "store_checkout_unbound", message: "This project needs its own checkout of 'contracts'.",
    }] }), 1);
    mockSuccessfulSpawn(JSON.stringify({ stores: [{ id: "contracts", root: "/team/contracts" }] }));
    mockSuccessfulSpawn('{"worksets":[]}');
    expect(await readOpenSpecLocations({ cwd: "/team/web" })).toEqual({
      planning: { kind: "unavailable", message: "This project needs its own checkout of 'contracts'." },
      stores: [{ id: "contracts", root: "/team/contracts" }], worksets: [], issues: [],
    });
  });

  it.each([
    [{ path: "/team/web", source: "nearest" }, { kind: "local", path: "/team/web" }],
    [{ path: "/team/contracts", source: "declared", store_id: "contracts" },
      { kind: "shared", path: "/team/contracts", store: "contracts" }],
  ])("labels the resolved planning root %j", async (root, planning) => {
    mockSuccessfulSpawn(JSON.stringify({ root, members: [], status: [] }));
    mockSuccessfulSpawn('{"stores":[]}');
    mockSuccessfulSpawn('{"worksets":[]}');
    expect((await readOpenSpecLocations({ cwd: "/team/web" })).planning).toEqual(planning);
  });

  it("listChanges parses real `openspec list --json` output", async () => {
    mockSuccessfulSpawn(await loadFixture("list.json"));

    const result = await listChanges({ cwd: "C:\\Prog\\OpenSpec-UI" });

    expect(spawnMock).toHaveBeenCalledWith("openspec", ["list", "--json"], {
      cwd: "C:\\Prog\\OpenSpec-UI",
      windowsHide: true,
    });
    expect(Array.isArray(result.changes)).toBe(true);
    expect(result.changes.length).toBeGreaterThan(0);
    const change = result.changes.find((c) => c.name === "execution-core");
    expect(change).toBeDefined();
    expect(typeof change?.totalTasks).toBe("number");
    expect(typeof change?.completedTasks).toBe("number");
    expect(result.root.path).toBe("C:\\Prog\\OpenSpec-UI");
  });

  it("showChange parses real `openspec show --json --type change` output", async () => {
    mockSuccessfulSpawn(await loadFixture("show.json"));

    const result = await showChange("execution-core", { cwd: "C:\\Prog\\OpenSpec-UI" });

    expect(spawnMock).toHaveBeenCalledWith(
      "openspec",
      ["show", "execution-core", "--json", "--type", "change"],
      { cwd: "C:\\Prog\\OpenSpec-UI", windowsHide: true },
    );
    expect(result.id).toBe("execution-core");
    expect(result.deltaCount).toBeGreaterThan(0);
    expect(result.deltas.length).toBe(result.deltaCount);
    expect(result.deltas[0]?.operation).toBe("ADDED");
    expect(result.deltas[0]?.requirement?.scenarios.length).toBeGreaterThan(0);
  });

  it("listSpecs parses real `openspec list --specs --json` output", async () => {
    mockSuccessfulSpawn(await loadFixture("list-specs.json"));

    const result = await listSpecs({ cwd: "C:\\Prog\\DocsAI" });

    expect(spawnMock).toHaveBeenCalledWith("openspec", ["list", "--specs", "--json"], {
      cwd: "C:\\Prog\\DocsAI",
      windowsHide: true,
    });
    expect(result.specs.length).toBeGreaterThan(0);
    const spec = result.specs.find((s) => s.id === "response-verification");
    expect(spec).toBeDefined();
    expect(typeof spec?.requirementCount).toBe("number");
  });

  it("validateChange parses real `openspec validate --json --strict` output", async () => {
    mockSuccessfulSpawn(await loadFixture("validate.json"));

    const result = await validateChange("execution-core", { cwd: "C:\\Prog\\OpenSpec-UI" });

    expect(spawnMock).toHaveBeenCalledWith(
      "openspec",
      ["validate", "execution-core", "--json", "--strict", "--type", "change"],
      { cwd: "C:\\Prog\\OpenSpec-UI", windowsHide: true },
    );
    expect(result.items).toHaveLength(1);
    expect(result.items[0]?.valid).toBe(true);
    expect(result.summary.totals.passed).toBe(1);
  });

  it("validateChange treats a non-zero exit carrying a report as the report", async () => {
    // `openspec validate` exits 1 to say a change is invalid and prints
    // the finding on stdout. Reading the exit code alone reported every
    // invalid change as one that could not be validated, and discarded
    // the diagnosis that named the fix.
    const report = JSON.stringify({
      items: [{
        id: "no-delta",
        type: "change",
        valid: false,
        issues: [{ level: "ERROR", path: "file", message: "Change must have at least one delta." }],
        durationMs: 1,
      }],
      summary: {
        totals: { items: 1, passed: 0, failed: 1 },
        byType: { change: { items: 1, passed: 0, failed: 1 } },
      },
      version: "1.0.0",
      root: { path: "/repo", source: "detected" },
    });
    const child = new FakeChildProcess();
    // The output arrives once the process has been started, as a real
    // one's does: emitting before the call raced anything the caller
    // awaits first (a-change-is-archived-with-nothing-open).
    spawnMock.mockImplementationOnce(() => {
      queueMicrotask(() => {
        child.stderr.emit("data", Buffer.from("(node:1) ExperimentalWarning: Importing JSON modules", "utf8"));
        child.stdout.emit("data", Buffer.from(report, "utf8"));
        child.emit("close", 1);
      });
      return child;
    });

    const result = await validateChange("no-delta", { cwd: "/repo" });

    expect(result.summary.totals.failed).toBe(1);
    expect(result.items[0]?.issues[0]?.message).toContain("at least one delta");
  });

  it("validateChange still fails where a non-zero exit carries no readable report", async () => {
    const child = new FakeChildProcess();
    // The output arrives once the process has been started, as a real
    // one's does: emitting before the call raced anything the caller
    // awaits first (a-change-is-archived-with-nothing-open).
    spawnMock.mockImplementationOnce(() => {
      queueMicrotask(() => {
        child.stderr.emit("data", Buffer.from("not an openspec root", "utf8"));
        child.emit("close", 1);
      });
      return child;
    });

    await expect(validateChange("x", { cwd: "/repo" })).rejects.toThrow(/not an openspec root/);
  });

  it("statusChange parses real `openspec status --change --json` output", async () => {
    mockSuccessfulSpawn(await loadFixture("status.json"));

    const result = await statusChange("command-output-hub", { cwd: "C:\\Prog\\OpenSpec-UI" });

    expect(spawnMock).toHaveBeenCalledWith(
      "openspec",
      ["status", "--change", "command-output-hub", "--json"],
      { cwd: "C:\\Prog\\OpenSpec-UI", windowsHide: true },
    );
    expect(result.changeName).toBe("command-output-hub");
    // Passed through exactly as the CLI reported it, not recomputed.
    expect(result.progress).toEqual({ total: 16, complete: 16, remaining: 0 });
    expect(result.artifacts.length).toBeGreaterThan(0);
  });

  it("reports no progress when the CLI reports none, rather than deriving one from artifacts", async () => {
    mockSuccessfulSpawn(JSON.stringify({
      changeName: "current-contract",
      schemaName: "spec-driven",
      artifacts: [
        { id: "proposal", outputPath: "proposal.md", status: "done", requires: [] },
        { id: "tasks", outputPath: "tasks.md", status: "blocked", requires: ["proposal"] },
      ],
      root: { path: "/repo", source: "nearest" },
      additiveField: true,
    }));

    const result = await statusChange("current-contract", { cwd: "/repo" });

    // An artifact's "done" means the file exists; deriving progress from
    // it once let chains archive changes with every task unchecked.
    expect(result.progress).toBeUndefined();
    expect(result.additiveField).toBe(true);
  });

  it("createChange calls `openspec new change --json` with optional metadata", async () => {
    mockSuccessfulSpawn('{"ok":true}');

    await createChange(
      "new-editor-change",
      { cwd: "C:\\Prog\\OpenSpec-UI" },
      { description: "Create editor MVP", goal: "Improve authoring" },
    );

    expect(spawnMock).toHaveBeenCalledWith(
      "openspec",
      [
        "new",
        "change",
        "new-editor-change",
        "--json",
        "--description",
        "Create editor MVP",
        "--goal",
        "Improve authoring",
      ],
      { cwd: "C:\\Prog\\OpenSpec-UI", windowsHide: true },
    );
  });

  it("archiveChange reports the reason a refusal gave, not that it merely failed", async () => {
    // Observed shape: exit 1 with the report on stdout, the refusal in
    // status[] as a whole sentence naming its own subject.
    const report = JSON.stringify({
      archive: null,
      root: { path: "/repo", source: "nearest" },
      status: [{
        severity: "error",
        code: "archive_modified_mismatch",
        message: 'view-analytics MODIFIED failed for header "### Requirement: Views are recorded by the site itself"'
          + ' - current spec contains scenario(s) not present in the modified block: "The same reader returns the next day".',
      }],
    });
    const child = new FakeChildProcess();
    // The output arrives once the process has been started, as a real
    // one's does: emitting before the call raced anything the caller
    // awaits first (a-change-is-archived-with-nothing-open).
    spawnMock.mockImplementationOnce(() => {
      queueMicrotask(() => {
        child.stdout.emit("data", Buffer.from(report, "utf8"));
        child.emit("close", 1);
      });
      return child;
    });

    // Asserted on content: this class of defect shipped with a
    // well-formed error string throughout, so asserting one exists would
    // have passed the whole time.
    const error = await archiveChange("demo", { cwd: "/repo" }).catch((caught: unknown) => caught);
    expect(String(error)).toContain("The same reader returns the next day");
    expect(error).toMatchObject({ code: "OSW-ARC-007" });
  });

  it("archiveChange refuses a change whose task list still owes something, with the register's identifier", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "openspec-archive-gate-"));
    try {
      const changeDir = path.join(root, "openspec", "changes", "demo");
      await mkdir(changeDir, { recursive: true });
      await writeFile(path.join(changeDir, "tasks.md"), ["## 1. Work", "", "- [ ] 1.1 Not yet", ""].join("\n"), "utf8");

      const error = await archiveChange("demo", { cwd: root }).catch((caught: unknown) => caught);

      expect(error).toMatchObject({ code: "OSW-ARC-004" });
      expect(String(error)).toContain('could not archive "demo": it still owes still open: 1.1 Not yet');
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("archiveChange reports every reason, not the first", async () => {
    const report = JSON.stringify({
      archive: null,
      root: { path: "/repo", source: "nearest" },
      status: [
        { severity: "error", code: "a", message: "first problem" },
        { severity: "warning", code: "w", message: "not an error" },
        { severity: "error", code: "b", message: "second problem" },
      ],
    });
    const child = new FakeChildProcess();
    // The output arrives once the process has been started, as a real
    // one's does: emitting before the call raced anything the caller
    // awaits first (a-change-is-archived-with-nothing-open).
    spawnMock.mockImplementationOnce(() => {
      queueMicrotask(() => {
        child.stdout.emit("data", Buffer.from(report, "utf8"));
        child.emit("close", 1);
      });
      return child;
    });

    const error = await archiveChange("demo", { cwd: "/repo" }).catch((caught: unknown) => caught);
    expect(String(error)).toContain("first problem");
    expect(String(error)).toContain("second problem");
    // A warning is not a refusal and must not be reported as one.
    expect(String(error)).not.toContain("not an error");
    expect(error).toMatchObject({ code: "OSW-ARC-007" });
  });

  it("archiveChange says no reason was given when nothing usable came back", async () => {
    const child = new FakeChildProcess();
    // The output arrives once the process has been started, as a real
    // one's does: emitting before the call raced anything the caller
    // awaits first (a-change-is-archived-with-nothing-open).
    spawnMock.mockImplementationOnce(() => {
      queueMicrotask(() => {
        child.stderr.emit("data", Buffer.from("(node:1) ExperimentalWarning: whatever", "utf8"));
        child.emit("close", 1);
      });
      return child;
    });

    const error = await archiveChange("demo", { cwd: "/repo" }).catch((caught: unknown) => caught);

    expect(String(error)).toContain("no diagnosis reported");
    expect(error).toMatchObject({ code: "OSW-ARC-003" });
  });

  it("archiveChange calls deterministic non-interactive archive", async () => {
    mockSuccessfulSpawn('{"ok":true}');

    await archiveChange("completed-change", { cwd: "C:\\Prog\\OpenSpec-UI" }, { skipSpecs: true });

    expect(spawnMock).toHaveBeenCalledWith(
      "openspec",
      ["archive", "completed-change", "--yes", "--json", "--skip-specs"],
      { cwd: "C:\\Prog\\OpenSpec-UI", windowsHide: true },
    );
  });

  it("initOpenSpec calls `openspec init --tools` with selected tools", async () => {
    mockSuccessfulSpawn("initialized");

    await initOpenSpec(
      { cwd: "C:\\Prog\\OpenSpec-UI" },
      { tools: ["github-copilot", "codex", "cline"] },
    );

    expect(spawnMock).toHaveBeenCalledWith(
      "openspec",
      ["init", "--tools", "github-copilot,codex,cline"],
      { cwd: "C:\\Prog\\OpenSpec-UI", windowsHide: true },
    );
  });

  it("initOpenSpec rejects when no tools are provided", async () => {
    const error = await initOpenSpec({ cwd: "/repo" }, { tools: [] }).catch((caught: unknown) => caught);

    expect(String(error)).toContain("initOpenSpec requires at least one tool");
    expect(error).toMatchObject({ code: "OSW-ARC-001" });
  });

  it("uses a custom binary path when provided", async () => {
    mockSuccessfulSpawn('{"changes":[],"root":{"path":"x","source":"nearest"}}');
    await listChanges({ cwd: "/repo", binary: "/usr/local/bin/openspec" });
    expect(spawnMock).toHaveBeenCalledWith("/usr/local/bin/openspec", ["list", "--json"], {
      cwd: "/repo",
      windowsHide: true,
    });
  });

  it("rejects valid JSON with an incompatible command shape", async () => {
    mockSuccessfulSpawn('{"changes":"not-an-array","root":{"path":"x","source":"nearest"}}');

    const error = await listChanges({ cwd: "/repo" }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(OpenSpecCliCompatibilityError);
    expect(error).toMatchObject({
      code: "incompatible-output",
      command: "list --json",
      expectedContract: "changes[] and root",
    });
  });

  it("rejects malformed JSON with a bounded output preview", async () => {
    mockSuccessfulSpawn(`not-json-${"x".repeat(800)}`);

    const error = await listChanges({ cwd: "/repo" }).catch((caught: unknown) => caught);

    expect(error).toMatchObject({ code: "invalid-json", command: "list --json" });
    if (!(error instanceof OpenSpecCliCompatibilityError)) throw new Error("Expected compatibility error");
    expect(error.outputPreview.length).toBeLessThanOrEqual(512);
  });

  it("accepts compatible output with additive unknown fields", async () => {
    mockSuccessfulSpawn(JSON.stringify({
      changes: [],
      root: { path: "x", source: "nearest", futureRootField: true },
      futureTopLevelField: { enabled: true },
    }));

    const result = await listChanges({ cwd: "/repo" });

    expect(result).toMatchObject({ futureTopLevelField: { enabled: true } });
  });

  it("rejects incompatible output across every JSON wrapper family", async () => {
    const cases: Array<{ output: string; invoke: () => Promise<unknown>; command: string }> = [
      { output: '{"specs":{}}', invoke: () => listSpecs({ cwd: "/repo" }), command: "list --specs --json" },
      { output: '{"id":"x","title":"x","deltaCount":0,"deltas":{}}', invoke: () => showChange("x", { cwd: "/repo" }), command: "show x --json --type change" },
      { output: '{"items":[],"summary":{}}', invoke: () => validateChange("x", { cwd: "/repo" }), command: "validate x --json --strict --type change" },
      { output: '{"changeName":"x","schemaName":"x","progress":{},"artifacts":[]}', invoke: () => statusChange("x", { cwd: "/repo" }), command: "status --change x --json" },
      { output: '[]', invoke: () => createChange("x", { cwd: "/repo" }), command: "new change x --json" },
      { output: '[]', invoke: () => archiveChange("x", { cwd: "/repo" }), command: "archive x --yes --json" },
    ];

    for (const contractCase of cases) {
      mockSuccessfulSpawn(contractCase.output);
      const error = await contractCase.invoke().catch((caught: unknown) => caught);
      expect(error).toMatchObject({
        code: "incompatible-output",
        command: contractCase.command,
      });
    }
  });

  it("rejects when the process exits with a non-zero code", async () => {
    const child = new FakeChildProcess();
    // The output arrives once the process has been started, as a real
    // one's does: emitting before the call raced anything the caller
    // awaits first (a-change-is-archived-with-nothing-open).
    spawnMock.mockImplementationOnce(() => {
      queueMicrotask(() => {
        child.stderr.emit("data", Buffer.from("not an openspec root", "utf8"));
        child.emit("close", 1);
      });
      return child;
    });

    await expect(listChanges({ cwd: "/repo" })).rejects.toThrow(/exited with code 1/);
  });

  it("names what the tool said, not the warning its runtime printed", async () => {
    // The regression. This shipped reporting only the stderr banner, so a
    // test asserting an error message merely *exists* would have passed
    // throughout — the assertion has to be about content (tasks.md 3.3).
    const child = new FakeChildProcess();
    // The output arrives once the process has been started, as a real
    // one's does: emitting before the call raced anything the caller
    // awaits first (a-change-is-archived-with-nothing-open).
    spawnMock.mockImplementationOnce(() => {
      queueMicrotask(() => {
        // Emitted as two chunks rather than one string with an escape, so
        // the fixture is exactly the two lines the runtime prints.
        child.stderr.emit("data", Buffer.from(
          "(node:2496) ExperimentalWarning: Importing JSON modules is an experimental feature",
          "utf8",
        ));
        child.stderr.emit("data", Buffer.from(
          [EOL, "(Use `node --trace-warnings ...` to show where the warning was created)", EOL].join(""),
          "utf8",
        ));
        child.stdout.emit("data", Buffer.from("not an openspec root", "utf8"));
        child.emit("close", 1);
      });
      return child;
    });

    await expect(listChanges({ cwd: "/repo" })).rejects.toThrow(/not an openspec root/);
  });

  it("says so when nothing but runtime noise was produced", async () => {
    const child = new FakeChildProcess();
    // The output arrives once the process has been started, as a real
    // one's does: emitting before the call raced anything the caller
    // awaits first (a-change-is-archived-with-nothing-open).
    spawnMock.mockImplementationOnce(() => {
      queueMicrotask(() => {
        child.stderr.emit("data", Buffer.from("(node:1) ExperimentalWarning: whatever", "utf8"));
        child.emit("close", 1);
      });
      return child;
    });

    await expect(listChanges({ cwd: "/repo" })).rejects.toThrow(/no diagnosis reported/);
  });

  it("rejects when the process itself errors (e.g. binary not found)", async () => {
    const child = new FakeChildProcess();
    // The output arrives once the process has been started, as a real
    // one's does: emitting before the call raced anything the caller
    // awaits first (a-change-is-archived-with-nothing-open).
    spawnMock.mockImplementationOnce(() => {
      queueMicrotask(() => {
        child.emit("error", new Error("ENOENT"));
      });
      return child;
    });

    await expect(listChanges({ cwd: "/repo" })).rejects.toThrow("ENOENT");
  });
});

describe("instructionsForArtifact", () => {
  it("returns the raw text when the subcommand succeeds", async () => {
    mockSuccessfulSpawn("Mark each task as soon as its own check passes.\n");

    const result = await instructionsForArtifact("tasks", "harness-prompt-project-rules", { cwd: "/repo" });

    expect(spawnMock).toHaveBeenCalledWith(
      "openspec",
      ["instructions", "tasks", "--change", "harness-prompt-project-rules"],
      { cwd: "/repo", windowsHide: true },
    );
    expect(result).toContain("Mark each task as soon as its own check passes.");
  });

  it("returns undefined when the subcommand exits non-zero", async () => {
    const child = new FakeChildProcess();
    // The output arrives once the process has been started, as a real
    // one's does: emitting before the call raced anything the caller
    // awaits first (a-change-is-archived-with-nothing-open).
    spawnMock.mockImplementationOnce(() => {
      queueMicrotask(() => {
        child.stderr.emit("data", Buffer.from("unknown artifact", "utf8"));
        child.emit("close", 1);
      });
      return child;
    });

    const result = await instructionsForArtifact("tasks", "some-change", { cwd: "/repo" });

    expect(result).toBeUndefined();
  });

  it("returns undefined when the process itself errors", async () => {
    const child = new FakeChildProcess();
    // The output arrives once the process has been started, as a real
    // one's does: emitting before the call raced anything the caller
    // awaits first (a-change-is-archived-with-nothing-open).
    spawnMock.mockImplementationOnce(() => {
      queueMicrotask(() => {
        child.emit("error", new Error("ENOENT"));
      });
      return child;
    });

    const result = await instructionsForArtifact("tasks", "some-change", { cwd: "/repo" });

    expect(result).toBeUndefined();
  });

  it("returns undefined when the subcommand prints nothing", async () => {
    mockSuccessfulSpawn("   \n");

    const result = await instructionsForArtifact("tasks", "some-change", { cwd: "/repo" });

    expect(result).toBeUndefined();
  });
});
