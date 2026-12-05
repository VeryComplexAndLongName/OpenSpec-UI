import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { expect, it } from "vitest";
import { compareReleaseRequirements, listReleaseTags } from "./release-requirements.js";
import { gitIsolationArgs } from "./test-support/git-isolation.js";

it("compares committed requirements and archive evidence between annotated and lightweight tags", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "openspec-release-comparison-"));
  const exec = promisify(execFile);
  const configuration = [...await gitIsolationArgs(), "-c", "user.name=Fixture", "-c", "user.email=fixture@example.com"];
  const git = async (...args: string[]) => (await exec("git", [...configuration, ...args], { cwd: root })).stdout.trim();
  const write = async (relative: string, value: string) => {
    const file = path.join(root, relative);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, value);
  };
  const canonical = "openspec/specs/checkout/spec.md";
  const archive = "openspec/changes/archive/2026-01-02-checkout-totals";
  try {
    await git("init", "-b", "main");
    await git("remote", "add", "origin", "https://gitlab.com/group/team/app.git");
    await write(canonical, "## Requirements\n\n### Requirement: Totals\nThe UI SHALL show the old total.\n\n### Requirement: Receipt\nThe UI SHALL show a receipt.\n");
    await git("add", ".");
    await git("commit", "-m", "Base fixture");
    await git("tag", "-a", "v1", "-m", "Base release");
    const base = await git("rev-parse", "HEAD");
    await write(canonical, "## Requirements\n\n### Requirement: Totals\nThe UI SHALL show taxes.\n\n### Requirement: Shipping\nThe UI SHALL show shipping.\n");
    await write(`${archive}/specs/checkout/spec.md`, "## MODIFIED Requirements\n\n### Requirement: Totals\nThe UI SHALL show taxes.\n\n#### Scenario: Show tax\n");
    await write(`${archive}/tasks.md`, "## Verification\n\n- Fixture notes.\n");
    await write(`${archive}/scenario-tests.json`, JSON.stringify({
      scenarios: [{ capability: "checkout", requirement: "Totals", scenario: "Show tax",
        tests: [{ classname: "Cart", name: "shows tax" }] }],
    }));
    await git("add", ".");
    await git("commit", "-m", "Target fixture");
    await git("tag", "v2");
    const head = await git("rev-parse", "HEAD");
    await write(canonical, "Uncommitted content should not be read.\n");
    expect(await listReleaseTags(root)).toEqual(expect.arrayContaining(["v1", "v2"]));
    const result = await compareReleaseRequirements(root, "v1", "v2");
    expect(result.head).toBe(head);
    expect(result.summary).toContain(base);
    expect(result.summary).toContain("**modified**: [checkout / Totals]");
    expect(result.summary).toContain("**added**: [checkout / Shipping]");
    expect(result.summary).toContain("**removed**: [checkout / Receipt]");
    expect(result.summary).toContain(`https://gitlab.com/group/team/app/-/blob/${head}/${archive}/tasks.md`);
    expect(result.summary).toContain("Show tax: Cart / shows tax");
    expect(result.summary).toContain("historical verification");
    expect(result.summary).not.toContain("Uncommitted content");
    expect(await git("status", "--short")).toContain(canonical);
    await expect(compareReleaseRequirements(root, "main", "v2")).rejects.toThrow(/existing local tag/iu);
    await expect(compareReleaseRequirements(root, "v1^", "v2")).rejects.toThrow(/existing local tag/iu);
  } finally {
    await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}, 30_000);
