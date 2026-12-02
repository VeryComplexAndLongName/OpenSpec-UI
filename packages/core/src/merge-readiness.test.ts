import { describe, expect, it } from "vitest";
import { readMergeSignal } from "./merge-readiness.js";

const head = "a".repeat(40);
const base = "b".repeat(40);
const target = { number: 7, baseBranch: "main", baseCommit: base, headCommit: head };
const request = { state: "open", base: { ref: "main", sha: base }, head: { sha: head }, mergeable: true };

describe("forge merge decisions", () => {
  it("uses Gitea's required approval count only as a conservative blocker", () => {
    const approval = { state: "APPROVED", user: { id: 1 } };
    expect(readMergeSignal("gitea", target, request, { required: 2, response: [approval, approval] }))
      .toMatchObject({ state: "blocked", note: expect.stringContaining("2 approval") });
    expect(readMergeSignal("gitea", target, request, { required: 1, response: [approval] }).state).toBe("unknown");
    expect(readMergeSignal("gitea", target, request, { required: 1, response: [{ state: "APPROVED" }] }).state).toBe("unknown");
    expect(readMergeSignal("gitea", target, request, { required: 2, response: Array(50).fill(approval) }).state).toBe("unknown");
  });

  it("treats a wrong request revision as unknown and reports explicit GitHub and GitLab blockers", () => {
    expect(readMergeSignal("gitea", target, { ...request, draft: true, base: { ref: "main", sha: head } }).state).toBe("unknown");
    expect(readMergeSignal("gh", target, { state: "OPEN", headRefOid: head,
      baseRefName: "main", baseRefOid: base, reviewDecision: "REVIEW_REQUIRED", mergeStateStatus: "BLOCKED" }))
      .toMatchObject({ state: "blocked", note: "A required approval is missing." });
    expect(readMergeSignal("gitlab", target, { state: "opened", sha: head, target_branch: "main", detailed_merge_status: "need_rebase" }))
      .toMatchObject({ state: "blocked", note: expect.stringContaining("rebase") });
  });
});
