import type { OpenPullRequestTarget } from "./gh-pr-gateway.js";
import { isFailedCheck, type GitHubChecksReport } from "./github-checks.js";
import type { ReviewFindings } from "./review-findings.js";

export interface ForgeMergeSignal {
  state: "clear" | "blocked" | "unknown";
  note: string;
}

const unknown: ForgeMergeSignal = { state: "unknown", note: "The forge merge decision is unavailable." };

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
}

/** Only an open request at the observed head and target can explain this review. */
export function readMergeSignal(
  provider: "gitea" | "github" | "gitlab" | "gh",
  target: OpenPullRequestTarget,
  response: unknown,
  giteaReviews?: { required: number; response: unknown },
): ForgeMergeSignal {
  const item = record(response);
  const gitlab = provider === "gitlab";
  const cli = provider === "gh";
  const head = gitlab ? item.sha : cli ? item.headRefOid : record(item.head).sha;
  const branch = gitlab ? item.target_branch : cli ? item.baseRefName : record(item.base).ref;
  const base = cli ? item.baseRefOid : record(item.base).sha;
  const open = cli ? "OPEN" : gitlab ? "opened" : "open";
  if (item.state !== open || head !== target.headCommit || branch !== target.baseBranch
    || (target.baseCommit !== undefined && target.baseCommit !== base && !gitlab)) return unknown;
  if (item.draft === true || item.isDraft === true || item.work_in_progress === true) {
    return { state: "blocked", note: "The request is a draft." };
  }
  if (cli && (item.reviewDecision === "REVIEW_REQUIRED" || item.reviewDecision === "CHANGES_REQUESTED")) {
    return { state: "blocked", note: item.reviewDecision === "REVIEW_REQUIRED" ? "A required approval is missing." : "A reviewer requested changes." };
  }
  const status = gitlab ? item.detailed_merge_status : cli ? item.mergeStateStatus : item.mergeable_state;
  const decision = typeof status === "string" ? status.toLowerCase() : "";
  const reasons = new Map([
    ["not_approved", "A required approval is missing."],
    ["requested_changes", "A reviewer requested changes."],
    ["discussions_not_resolved", "Required discussions are unresolved."],
    ["conflict", "The forge reports merge conflicts."],
    ["dirty", "The forge reports merge conflicts."],
    ["draft_status", "The request is a draft."],
    ["need_rebase", "The forge requires a rebase onto the target branch."],
    ["behind", "The forge requires the request branch to catch up with its target."],
    ["ci_must_pass", "The forge requires a successful pipeline."],
    ["ci_still_running", "The required pipeline is still running."],
    ["status_checks_must_pass", "The forge requires passing status checks."],
    ["blocked", "The forge reports an unsatisfied merge rule."],
    ["merge_request_blocked", "Another request is blocking this merge."],
  ]);
  const why = reasons.get(decision);
  if (why) return { state: "blocked", note: why };
  if (item.mergeable === false || item.has_conflicts === true || item.mergeable === "CONFLICTING") {
    return { state: "blocked", note: "The forge reports that the request cannot merge." };
  }
  const missingApproval = provider === "gitea" && giteaReviews
    ? giteaApprovalBlocker(giteaReviews.required, giteaReviews.response) : undefined;
  if (missingApproval) return missingApproval;
  return decision === "clean" || decision === "mergeable"
    ? { state: "clear", note: "The forge reports no current merge blocker." }
    : unknown;
}

/** Count an upper bound on approvals. A stale or ineligible review cannot turn this into approval. */
export function giteaApprovalBlocker(required: number, response: unknown): ForgeMergeSignal | undefined {
  if (!Array.isArray(response) || response.length >= 50) return undefined;
  const approvals = response.map(record).filter((entry) => entry.state === "APPROVED" || entry.state === "approved");
  const reviewers = approvals.map((entry) => record(entry.user).id);
  if (reviewers.some((id) => !Number.isSafeInteger(id))) return undefined;
  if (new Set(reviewers).size >= required) return undefined;
  return { state: "blocked", note: `Gitea requires ${required} approval(s), and the request has fewer recorded reviewers who approved.` };
}

const PASS = new Set(["success"]);
const WAITING = new Set(["pending", "queued", "requested", "waiting", "in_progress", "running", "created", "scheduled"]);

export function mergeReadiness(input: {
  head?: string;
  target?: OpenPullRequestTarget;
  mergeBase?: string;
  checks?: GitHubChecksReport;
  findings?: ReviewFindings;
  decision?: ForgeMergeSignal;
  refreshed: boolean;
}, literal: (value: string) => string): string[] {
  const lines = ["", "### Merge readiness", ""];
  if (!input.target) return [...lines, "- Unknown: a unique open request could not be verified."];
  if (!input.target.headCommit || !input.head) return [...lines, "- Unknown: the request's published commit could not be verified."];
  if (input.target.headCommit !== input.head) {
    return [...lines, "- Review the published head: the current checkout does not match the published request."];
  }
  const blockers: string[] = [];
  const gaps: string[] = [];
  const openFindings = input.findings?.entries.filter((finding) => finding.status === "open" || finding.status === "fixed") ?? [];
  if (openFindings.length) blockers.push(`- Local review: ${openFindings.length} finding(s) need a decision or verification. See Review findings below.`);
  if (!input.findings) gaps.push("- Unknown: local findings could not be read.");
  if (input.findings?.entries.some((finding) => finding.status === "verified" && finding.decisions.at(-1)?.commit !== input.head)) {
    gaps.push("- Review verification: a finding was verified on an earlier commit.");
  }
  if (!input.mergeBase) gaps.push("- Unknown: the comparison base could not be verified locally.");
  else if (input.target.baseCommit && input.mergeBase !== input.target.baseCommit) {
    lines.push("- The current target has commits outside the reviewed branch. Review the combined result.");
  }
  if (input.decision?.state === "blocked") blockers.push(`- Forge: ${input.decision.note}`);
  if (input.refreshed && input.decision?.state !== "clear" && input.decision?.state !== "blocked") {
    gaps.push("- Unknown: the forge merge decision or approval policy could not be verified.");
  }
  const checks = input.checks;
  if (checks?.kind === "checks" && checks.head === input.head) {
    if (checks.targetCommit && input.target.baseCommit !== checks.targetCommit) {
      gaps.push("- The forge target commit differs from the comparison. Refresh the review before deciding.");
    }
    if (!checks.rulesComplete) gaps.push("- Unknown: required checks are incomplete.");
    if (!checks.resultsComplete) gaps.push("- Unknown: check results are incomplete.");
    for (const required of checks.expected) {
      const label = literal(required.name);
      const candidates = checks.checks.filter((check) => check.name === required.name
        && (required.app === undefined || check.app === required.app));
      const [check] = candidates;
      if (required.state === "No result on this commit") blockers.push(`- Required check ${label} has no result for this commit.`);
      else if (required.state !== "Reported" || candidates.length !== 1 || !check) gaps.push(`- Unknown: required check ${label} has no unique verified result.`);
      else {
        const state = check.state.toLowerCase();
        const link = check.link ? ` [Open run](<${check.link}>)` : "";
        if (isFailedCheck(state) || ["cancelled", "canceled"].includes(state)) blockers.push(`- Required check ${label}: ${state}.${link}`);
        else if (WAITING.has(state)) blockers.push(`- Required check ${label} is waiting.${link}`);
        else if (!PASS.has(state)) gaps.push(`- Unknown: required check ${label} has state ${literal(check.state)}.${link}`);
      }
    }
  } else gaps.push(input.refreshed ? "- Unknown: checks for the reviewed commit could not be read." : "- Refresh PR checks for current forge evidence.");
  return [...lines, ...(blockers.length || gaps.length ? [...blockers, ...gaps]
    : ["- No blockers in the observed forge and local review evidence. The forge controls the merge."])];
}
