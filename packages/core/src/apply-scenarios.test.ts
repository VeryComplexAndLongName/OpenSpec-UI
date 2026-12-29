import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { simpleGit } from "simple-git";
import { gitIsolationOptions } from "./test-support/git-isolation.js";
import { applyScenarioReport, summarizeApplyScenarios } from "./apply-scenarios.js";
import { importJUnit } from "./junit-evidence.js";

const head = "a".repeat(40);
const scenarios = ["OK", "Skipped", "Missing", "Duplicate", "Unlinked"].map((scenario) => ({
  capability: "auth", requirement: "Login", scenario,
}));
const test = (name: string) => ({ classname: "Session", name });
const mapping = JSON.stringify({ scenarios: scenarios.slice(0, 4).map((row) => ({
  ...row, tests: [test("OK"), test(row.scenario)].slice(row.scenario === "OK" ? 1 : 0),
})) });
const report = { testedCommit: head, importedAt: "2026-12-29T00:00:00Z", tests: [
  { ...test("OK"), state: "passed" as const },
  { ...test("Skipped"), state: "skipped" as const },
  { ...test("Duplicate"), state: "passed" as const },
  { ...test("Duplicate"), state: "passed" as const },
] };

describe("Apply scenario evidence", () => {
  it("uses the active delta and downgrades a saved pass after a local edit", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "osw-apply-"));
    try {
      const git = simpleGit(root, await gitIsolationOptions());
      await git.init();
      const change = path.join(root, "openspec/changes/demo");
      const spec = path.join(change, "specs/auth/spec.md");
      await mkdir(path.dirname(spec), { recursive: true });
      await writeFile(spec, "## ADDED Requirements\n### Requirement: Login\n#### Scenario: OK\n");
      await writeFile(path.join(change, "scenario-tests.json"), mapping);
      await git.add("openspec");
      await git.raw(["-c", "user.name=Test", "-c", "user.email=test@example.test", "commit", "-m", "Fixture"]);
      const revision = await git.revparse(["HEAD"]);
      await importJUnit(root, "demo", { head: revision, testedCommit: revision,
        xml: '<testsuite><testcase classname="Session" name="OK"/></testsuite>' }, revision);
      expect((await applyScenarioReport(root, "demo"))?.message).toContain("1 with all linked tests passing");
      await writeFile(path.join(root, "edited.ts"), "changed");
      expect((await applyScenarioReport(root, "demo"))?.message).toContain("1 historical");
      const area = path.join(change, "specs/web/dashboard");
      await mkdir(area, { recursive: true });
      await writeFile(path.join(area, "spec.md"), "## MODIFIED Requirements\n### Requirement: View\n#### Scenario: Dashboard\n");
      expect((await applyScenarioReport(root, "demo"))?.applyScenarios).toContain("web/dashboard / View / Dashboard");
      await writeFile(path.join(change, "scenario-tests.json"), "invalid");
      expect((await applyScenarioReport(root, "demo"))?.message).toContain("unavailable");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);
  it("requires a unique pass for every linked identity", () => {
    const result = summarizeApplyScenarios(scenarios, mapping, report, head);
    expect(result.message).toContain("1 with all linked tests passing, 1 unlinked, 2 unknown, 0 historical, 1 non-passing");
    expect(result.applyScenarios).toContain("Session / Duplicate (ambiguous)");
    expect(result.applyScenarios).toContain("Session / Missing (missing)");
    expect(result.applyScenarios).toContain("Session / Skipped (skipped)");
  });
  it.each([undefined, "b".repeat(40)])("never counts historical passes for %s", (revision) => {
    const result = summarizeApplyScenarios(scenarios, mapping, report, revision);
    expect(result.message).toContain("0 with all linked tests passing, 1 unlinked, 0 unknown, 4 historical");
    expect(result.message).toContain(head);
  });
  it("distinguishes a missing report from missing links and rejects invalid input", () => {
    expect(summarizeApplyScenarios(scenarios, mapping, undefined, head).message).toContain("1 unlinked, 4 unknown");
    expect(() => summarizeApplyScenarios(scenarios, "{}", report, head)).toThrow();
  });
});
