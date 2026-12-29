import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { simpleGit } from "simple-git";
import { describe, expect, it } from "vitest";
import { readSpecDrift } from "./spec-drift.js";
import { gitIsolationOptions } from "./test-support/git-isolation.js";

describe("Possible specification drift", () => {
  it("uses historical scopes at the selected revision and local declarations for the working diff", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "osw-drift-"));
    const git = simpleGit(root, await gitIsolationOptions());
    try {
      await git.init();
      const folder = path.join(root, "openspec/changes/archive/2026-01-01-session");
      const spec = "## MODIFIED Requirements\n### Requirement: Session expires\n#### Scenario: Timeout\n";
      await mkdir(path.join(folder, "specs/auth"), { recursive: true });
      await writeFile(path.join(folder, "specs/auth/spec.md"), spec);
      await writeFile(path.join(folder, "change-scope.json"), '{"paths":["src/"]}');
      const local = path.join(root, "openspec/changes/demo");
      await mkdir(path.join(local, "specs/web/login"), { recursive: true });
      await writeFile(path.join(local, "specs/web/login/spec.md"), spec);
      await mkdir(path.join(root, "src"));
      const file = path.join(root, "src/session.ts");
      await writeFile(file, "first\nold\n");
      await writeFile(path.join(root, "unrelated.ts"), "old\n");
      await git.add(".");
      const commit = async () => {
        await git.raw(["-c", "user.name=Test", "-c", "user.email=test@example.test", "commit", "-m", "Fixture"]);
        return git.revparse(["HEAD"]);
      };
      await commit();
      await writeFile(file, "first\nnew\n");
      await writeFile(path.join(root, "unrelated.ts"), "new\n");
      await git.add(".");
      const revision = await commit();
      await writeFile(path.join(local, "change-scope.json"), '{"paths":["src/session.ts"]}');
      await writeFile(file, "first\n");
      const historic = await readSpecDrift(root, "demo", revision);
      expect(historic).toContain("src/session.ts:2");
      expect(historic).toContain("Unmatched files: 1");
      expect(historic).toContain("unrelated.ts:1");
      expect(historic).toContain("auth / Session expires");
      expect(historic).not.toContain("web/login");
      const working = await readSpecDrift(root, "demo");
      expect(working).toContain("src/session.ts:2 (old line)");
      expect(working).toContain("web/login / Session expires");
      expect(working).toContain("auth / Session expires");
      await expect(readSpecDrift(root, "demo", "--help")).rejects.toThrow("Cannot read");
      expect(await git.revparse(["HEAD"])).toBe(revision);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 30_000);
});
