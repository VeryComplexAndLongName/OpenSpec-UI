import { describe, expect, it, vi } from "vitest";
import { parseLinkedPullRequest, readLinkedPrReview } from "./linked-pr-review.js";

const link = "https://github.com/team/app/pull/42";
const head = "b".repeat(40);
const base = "a".repeat(40);
const mergeBase = "c".repeat(40);
const delta = "openspec/changes/checkout/specs/shipping/spec.md";

function fixture(moved = false) {
  let reads = 0;
  return vi.fn<typeof fetch>(async (input, init) => {
    const url = new URL(String(input));
    expect(url.origin).toBe("https://api.github.com");
    expect(init).toMatchObject({ method: "GET", redirect: "error" });
    expect(new Headers(init?.headers).get("authorization")).toBeNull();
    const prefix = "/repos/team/app";
    expect(url.pathname.startsWith(prefix)).toBe(true);
    const responses: Record<string, unknown> = {
      "/pulls/42": { number: 42, changed_files: 2, base: { sha: base, ref: "main", repo: { full_name: "team/app" } },
        head: { sha: moved && reads > 0 ? mergeBase : head } },
      [`/compare/${base}...${head}`]: {
        merge_base_commit: { sha: mergeBase },
        files: [{ filename: delta, status: "added", patch: "@@\n+OpenSpec delta" }],
      },
      [`/commits/${head}/check-runs`]: { total_count: 1, check_runs: [{
        name: "test", conclusion: "success", status: "completed", details_url: "https://github.com/team/app/actions/runs/7",
      }] },
      [`/commits/${head}/status`]: { total_count: 0, statuses: [] },
      "/rules/branches/main": [],
      "/branches/main": { protection: { enabled: false } },
    };
    const relative = url.pathname.slice(prefix.length);
    if (relative === "/pulls/42") reads++;
    if (relative.startsWith("/contents/")) {
      expect(url.searchParams.get("ref")).toBe(head);
      if (relative.endsWith("/scenario-checks.json")) return new Response(JSON.stringify({
        scenarios: [
          { capability: "shipping", requirement: "Postal code", scenario: "Validate", checks: ["test"] },
          { capability: "shipping", requirement: "Postal code", scenario: "Blank", checks: ["integration"] },
        ],
      }));
      expect(relative).toBe(`/contents/${delta}`);
      return new Response("## ADDED Requirements\n\n### Requirement: Postal code\nThe system SHALL validate it.\n\n#### Scenario: Validate\n\n#### Scenario: Blank\n");
    }
    expect(relative in responses).toBe(true);
    return new Response(JSON.stringify(responses[relative]));
  });
}

describe("Public PR Review by link", () => {
  it("normalizes the pasted link while discarding its query and fragment", () => {
    expect(parseLinkedPullRequest(` ${link}?tracking=x#diff-123 `)).toEqual({ repository: "team/app", number: 42, url: link });
    for (const invalid of ["http://github.com/team/app/pull/42", "https://github.com.example.com/team/app/pull/42",
      "https://user:pass@github.com/team/app/pull/42", "https://github.com/team/app/pull/42/files", "https://github.com/team/app/pull/99999999999999999999"]) {
      expect(parseLinkedPullRequest(invalid)).toBeUndefined();
    }
  });

  it("reads files and scenarios for the published head and marks a partial comparison", async () => {
    const result = await readLinkedPrReview(`${link}?tracking=private`, fixture());
    expect(result.head).toBe(head);
    expect(result.truncated).toBe(true);
    expect(result.summary).toContain(mergeBase);
    expect(result.summary).toContain("Postal code / Validate: test: success");
    expect(result.summary).toContain("Postal code / Blank: integration: No result on this commit");
    expect(result.summary).toContain("https://github.com/team/app/actions/runs/7");
    expect(result.summary).not.toContain("tracking");
    expect(result.diff).toContain("+OpenSpec delta");
  });

  it("discards the comparison if the pull request changes during the read", async () => {
    await expect(readLinkedPrReview(link, fixture(true))).rejects.toThrow(/changed/iu);
  });
});
