import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { readChangeBrief } from "./change-brief.js";

describe("Offline brief", () => {
  it("includes only selected planning files and escapes markup in every section", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "osw-brief-"));
    const folder = path.join(root, "openspec/changes/demo");
    try {
      await mkdir(path.join(folder, "specs/web/login"), { recursive: true });
      await writeFile(path.join(folder, "proposal.md"), "<script>alert(1)</script>");
      await writeFile(path.join(folder, "decisions.md"), "## Q-1: Keep?\n- Answer: (open)\n## Q-2: Hidden?\n- Answer: Secret");
      await writeFile(path.join(folder, "tasks.md"), "Private task");
      await writeFile(path.join(folder, "specs/web/login/spec.md"), "A & B");
      const page = await readChangeBrief(root, "demo");
      expect(page).toContain("No design supplied.");
      expect(page).toContain("Delta: web/login");
      expect(page).toContain("A &amp; B");
      expect(page).toContain("Q-1: Keep?");
      expect(page).not.toMatch(/<script|Hidden|Secret|Private task/u);
      await writeFile(path.join(folder, "design.md"), "x".repeat(1024 * 1024));
      await expect(readChangeBrief(root, "demo")).rejects.toThrow("Cannot prepare");
      await expect(readChangeBrief(root, "../other")).rejects.toThrow("Cannot prepare");
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }, 15_000);
});
