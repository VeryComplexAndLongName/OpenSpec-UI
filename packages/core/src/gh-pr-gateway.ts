import { setTimeout as delay } from "node:timers/promises";
import crossSpawn from "cross-spawn";
import { readGitHubChecks, type GitHubCheckTarget, type GitHubChecksReport, type ReviewCheckOptions } from "./github-checks.js";
import { say, type MessageCode, type SaidMessage } from "./message-register.js";
import { assertIssueNumber, readForgeIssue, type ForgeIssue } from "./forge-issue.js";
import type { CiJUnitReport } from "./ci-junit.js";
import { createReviewComments, type ReviewComments } from "./review-comments.js";
import { readMergeSignal, type ForgeMergeSignal } from "./merge-readiness.js";

/** A pull request's state as `gh` reports it. */
export type BranchPullRequestState = "OPEN" | "CLOSED" | "MERGED";

export interface BranchPullRequest {
  number: number;
  state: BranchPullRequestState;
  /** When it was opened and when it merged, as the forge says, where it
   * says: the times a change entered review and landed
   * (a-change-knows-its-stage). */
  createdAt?: string;
  mergedAt?: string;
}

export interface OpenPullRequestTarget {
  number: number;
  baseBranch: string;
  baseCommit?: string;
  headCommit?: string;
}

export function recordOpenPullRequestTarget(
  targets: Map<string, OpenPullRequestTarget[]>,
  branch: string,
  number: number,
  baseBranch: unknown,
  baseCommit: unknown,
  headCommit: unknown,
): void {
  if (typeof baseBranch !== "string" || baseBranch.length === 0) return;
  const entries = targets.get(branch) ?? [];
  if (entries.some((entry) => entry.number === number)) return;
  targets.set(branch, [...entries, {
    number, baseBranch,
    ...(typeof baseCommit === "string" ? { baseCommit } : {}),
    ...(typeof headCommit === "string" ? { headCommit } : {}),
  }]);
}

/** The two times of a pull request, from whatever a forge answered, kept
 * only where they are text. */
export function pullRequestTimes(createdAt: unknown, mergedAt: unknown): Pick<BranchPullRequest, "createdAt" | "mergedAt"> {
  return {
    ...(typeof createdAt === "string" && createdAt.length > 0 ? { createdAt } : {}),
    ...(typeof mergedAt === "string" && mergedAt.length > 0 ? { mergedAt } : {}),
  };
}

/** A pull-request reading that could not be made, in the register's words
 * where they have an identifier. */
export interface PullRequestsUnreadable {
  available: false;
  reason: string;
  /** The register's identifier for `reason`, where it has one. */
  code?: MessageCode;
}

/** Every pull request by its head branch, or why none could be read. */
export type PullRequestsByBranch =
  | { available: true; byBranch: Map<string, BranchPullRequest>; openTargets?: Map<string, OpenPullRequestTarget[]> }
  | PullRequestsUnreadable;

export interface ListPullRequestsOptions {
  cwd: string;
  ghBinary?: string;
  githubRepository?: string;
  /** Test seam: runs `gh`. */
  exec?: (binary: string, args: string[], options: { cwd: string }) => Promise<{ stdout: string; stderr: string }>;
}

/** One call for every pull request, rather than one per branch
 * (a-change-says-where-it-stands). */
export function buildGhPrListInvocation(): { executable: string; args: string[] } {
  return {
    executable: "gh",
    args: ["pr", "list", "--state", "all", "--json", "number,state,headRefName,createdAt,mergedAt,baseRefName,baseRefOid,headRefOid,isCrossRepository", "--limit", "200"],
  };
}

const PR_STATES: ReadonlySet<string> = new Set(["OPEN", "CLOSED", "MERGED"]);

/** `gh` saying it is not there says what else would do, in the register's
 * words under their identifier. */
function whyGhFailed(error: unknown): SaidMessage {
  const errno = error instanceof Error && "code" in error ? (error as NodeJS.ErrnoException).code : undefined;
  if (errno === "ENOENT") return say("OSW-NET-004");
  const text = error instanceof Error ? error.message : String(error);
  // Before the signed-out wording: gh's refusal for a remote on no host it
  // knows also ends by suggesting `gh auth login` (a-gh-refusal-names-its-cause).
  if (/known GitHub host|none of the git remotes/iu.test(text)) return say("OSW-NET-005");
  if (/auth login|not logged in/iu.test(text)) return say("OSW-NET-006");
  const first = text.split(/\r?\n/).find((line) => line.trim().length > 0) ?? "no reason given";
  return say("OSW-NET-008", { reason: first.trim() });
}

/** A reading that could not be made, in the register's words. */
function unavailable(said: SaidMessage): PullRequestsByBranch {
  return { available: false, reason: said.text, code: said.code };
}

/** Every pull request of the repository by its head branch.
 *
 * Where a branch has had more than one, an open or merged one is kept over a
 * closed one, and the newest of those; `gh` lists newest first. Where `gh`
 * is missing, not signed in or fails, says why and guesses nothing. */
export async function listPullRequestsByBranch(options: ListPullRequestsOptions): Promise<PullRequestsByBranch> {
  const invocation = buildGhPrListInvocation();
  if (options.githubRepository !== undefined) {
    invocation.args.push("--repo", `github.com/${options.githubRepository}`);
  }
  let stdout: string;
  try {
    ({ stdout } = await (options.exec ?? execFileAsync)(options.ghBinary ?? invocation.executable, invocation.args, { cwd: options.cwd }));
  } catch (error) {
    return unavailable(whyGhFailed(error));
  }

  let items: unknown;
  try {
    items = JSON.parse(stdout);
  } catch {
    return unavailable(say("OSW-NET-009"));
  }
  if (!Array.isArray(items)) return unavailable(say("OSW-NET-010"));

  const byBranch = new Map<string, BranchPullRequest>();
  const openTargets = new Map<string, OpenPullRequestTarget[]>();
  for (const item of items as Array<Record<string, unknown>>) {
    if (typeof item !== "object" || item === null) continue;
    const { number, state, headRefName, createdAt, mergedAt } = item;
    if (typeof number !== "number" || typeof headRefName !== "string" || typeof state !== "string" || !PR_STATES.has(state)) continue;
    if (state === "OPEN" && item.isCrossRepository === false) {
      recordOpenPullRequestTarget(openTargets, headRefName, number, item.baseRefName, item.baseRefOid, item.headRefOid);
    }
    const seen = byBranch.get(headRefName);
    if (seen === undefined || (seen.state === "CLOSED" && state !== "CLOSED")) {
      byBranch.set(headRefName, { number, state: state as BranchPullRequestState, ...pullRequestTimes(createdAt, mergedAt) });
    }
  }
  return { available: true, byBranch, ...(openTargets.size > 0 ? { openTargets } : {}) };
}

export interface PullRequestRef {
  number: number;
  url: string;
}

export interface PullRequestCheckStatus {
  state: "pass" | "fail" | "none";
  reason?: string;
  /** The register's identifier for `reason`, where it has one. */
  code?: MessageCode;
}

export interface PullRequestGateway {
  createPullRequest(headBranch: string, baseBranch: string): Promise<PullRequestRef>;
  waitForChecks(prNumber: number): Promise<PullRequestCheckStatus>;
  mergePullRequest(prNumber: number): Promise<void>;
}

export interface PullRequestGatewayOptions {
  cwd: string;
  ghBinary?: string;
  pollIntervalMs?: number;
  maxWaitMs?: number;
}

interface ExecResult {
  stdout: string;
  stderr: string;
}

export interface CheckItem {
  name?: string;
  state?: string;
  conclusion?: string;
}

// `gh pr checks --json name,state` reports the states below in upper
// case; `normalizeCheckState` lower-cases before comparing. Every state
// is placed deliberately, because the previous version classified by
// falling through — anything unlisted counted as a failure, and `SKIPPED`
// is unlisted and ordinary. Two of the seven checks on this repository's
// own PR #178 are `SKIPPED` (conditional jobs that skip on every pull
// request by design), so that reading refused every pull request this
// repository can produce.
const PASS_STATES = new Set(["pass", "passed", "success", "successful"]);
/** Ran and decided nothing. Not a pass — a check that was skipped is no
 * evidence — but not a failure either. */
const NEUTRAL_STATES = new Set(["skipped", "neutral", "stale"]);
const PENDING_STATES = new Set(["pending", "in_progress", "queued", "requested", "waiting", "expected"]);

function normalizeCheckState(item: CheckItem): string {
  const raw = (item.state ?? item.conclusion ?? "").toString().toLowerCase();
  return raw;
}

/** The one non-final answer: it is what `waitForChecks` polls on, so it
 * is a named constant rather than a string compared in two places. */
const PENDING = say("OSW-NET-101");
export const PENDING_REASON = PENDING.text;

/** A check reading that decided nothing, in the register's words. */
function noChecks(said: SaidMessage): PullRequestCheckStatus {
  return { state: "none", reason: said.text, code: said.code };
}

export function parseCheckStatus(items: CheckItem[]): PullRequestCheckStatus {
  if (items.length === 0) return noChecks(say("OSW-NET-102"));

  const failed = items.find((item) => {
    const state = normalizeCheckState(item);
    return state.length > 0
      && !PASS_STATES.has(state)
      && !PENDING_STATES.has(state)
      && !NEUTRAL_STATES.has(state);
  });
  if (failed) {
    const failingName = failed.name ?? "unknown check";
    const said = say("OSW-NET-103", { check: failingName, state: normalizeCheckState(failed) });
    return { state: "fail", reason: said.text, code: said.code };
  }

  const hasPending = items.some((item) => PENDING_STATES.has(normalizeCheckState(item)));
  if (hasPending) {
    return noChecks(PENDING);
  }

  // Everything that ran was skipped or neutral, so nothing actually
  // exercised the change. ADR 0014 treats an absent result as a refusal
  // rather than as permission, and this is that case wearing a different
  // shape: checks exist, none of them decided anything.
  const anyPassed = items.some((item) => PASS_STATES.has(normalizeCheckState(item)));
  if (!anyPassed) {
    return noChecks(say("OSW-NET-104"));
  }

  return { state: "pass" };
}

function extractNoChecks(stderr: string): boolean {
  const normalized = stderr.toLowerCase();
  return normalized.includes("no checks") || normalized.includes("no status checks");
}

function execFileAsync(
  binary: string,
  args: string[],
  options: { cwd: string; signal?: AbortSignal },
): Promise<ExecResult> {
  return new Promise((resolve, reject) => {
    const child = crossSpawn(binary, args, options);
    let stdout = "";
    let stderr = "";
    child.stdout?.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    child.on("error", (error) => {
      reject(error);
    });
    child.on("close", (code) => {
      if (code === 0) {
        resolve({ stdout, stderr });
        return;
      }
      reject(new Error(`${binary} ${args.join(" ")} exited with code ${code ?? "unknown"}: ${stderr}`));
    });
  });
}

export function buildGitPushInvocation(remote: string, branch: string): { executable: string; args: string[] } {
  return { executable: "git", args: ["push", remote, branch] };
}

/** No `--json`: `gh pr create` does not accept it — the real binary
 * answers `unknown flag: --json` and exits non-zero (verified 2026-09-02).
 * It prints the new pull request's URL on stdout, and the number is the
 * last path segment of that URL, so nothing further needs to be asked. */
export function buildGhPrCreateInvocation(headBranch: string, baseBranch: string): { executable: string; args: string[] } {
  return {
    executable: "gh",
    args: ["pr", "create", "--fill", "--head", headBranch, "--base", baseBranch],
  };
}

const PR_URL_RE = /^https?:\/\/\S+\/pull\/(\d+)\s*$/;

/** `gh pr create` may print advisory lines before the URL, so take the
 * last line that is one. A URL that carries no number, or no URL at all,
 * is an error rather than a guess: the number is what every later call
 * addresses. */
export function parsePullRequestRef(stdout: string): PullRequestRef {
  for (const line of stdout.split(/\r?\n/).reverse()) {
    const match = PR_URL_RE.exec(line.trim());
    if (match) return { number: Number(match[1]), url: line.trim() };
  }
  throw new Error(`gh pr create printed no pull-request URL: ${stdout.trim() || "(no output)"}`);
}

export function buildGhPrMergeInvocation(prNumber: number): { executable: string; args: string[] } {
  return {
    executable: "gh",
    args: ["pr", "merge", String(prNumber), "--merge", "--delete-branch"],
  };
}

export function createPullRequestGateway(options: PullRequestGatewayOptions): PullRequestGateway {
  const ghBinary = options.ghBinary ?? "gh";
  const pollIntervalMs = options.pollIntervalMs ?? 2000;
  const maxWaitMs = options.maxWaitMs ?? 300000;

  return {
    async createPullRequest(headBranch: string, baseBranch: string): Promise<PullRequestRef> {
      const invocation = buildGhPrCreateInvocation(headBranch, baseBranch);
      const { stdout } = await execFileAsync(ghBinary, invocation.args, { cwd: options.cwd });
      return parsePullRequestRef(stdout);
    },

    async waitForChecks(prNumber: number): Promise<PullRequestCheckStatus> {
      const startedAt = Date.now();
      while (Date.now() - startedAt <= maxWaitMs) {
        try {
          const { stdout } = await execFileAsync(
            ghBinary,
            ["pr", "checks", String(prNumber), "--json", "name,state"],
            { cwd: options.cwd },
          );
          const items = JSON.parse(stdout) as CheckItem[];
          const status = parseCheckStatus(items);
          // Polling again only makes sense while something is still
          // running. Every other answer — including "all skipped" — is
          // already final, and waiting it out would turn a decided
          // refusal into a timeout that says something else.
          if (status.reason !== PENDING_REASON) return status;
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          if (extractNoChecks(message)) {
            return noChecks(say("OSW-NET-102"));
          }
          throw error;
        }

        await delay(pollIntervalMs);
      }

      return noChecks(say("OSW-NET-201"));
    },

    async mergePullRequest(prNumber: number): Promise<void> {
      const invocation = buildGhPrMergeInvocation(prNumber);
      await execFileAsync(ghBinary, invocation.args, { cwd: options.cwd });
    },
  };
}

/** What the product asks of the server that hosts the repository, beyond
 * git itself (ADR 0035): the pull requests there are, a new one, and a
 * merge once its checks pass. Implemented for GitHub through `gh`; GitLab
 * and Gitea implement the same, and nothing that uses it changes. */
export interface Forge {
  readonly issueWebBase?: string;
  readonly reviewComments?: ReviewComments;
  readIssue?(number: number): Promise<ForgeIssue>;
  readCiJUnit?(execution: number): Promise<CiJUnitReport>;
  /** What the forge is called, for a sentence that names it. */
  readonly name: string;
  pullRequestsByBranch(): Promise<PullRequestsByBranch>;
  openPullRequest(request: { head: string; base: string; title: string; body: string }): Promise<PullRequestRef>;
  /** What the pull request's checks say now, as `parseCheckStatus` reads
   * them. The product decides on this itself - the git stage (ADR 0014)
   * and the archive pass (ADR 0036) alike - and never asks a forge to
   * merge later by its own rules. */
  checksOf(prNumber: number): Promise<PullRequestCheckStatus>;
  /** Optional, read-only detail for GitHub.com PR Review. */
  githubChecks?(target: GitHubCheckTarget, options?: ReviewCheckOptions): Promise<GitHubChecksReport>;
  /** Commit-specific PR Review evidence on forges with native HTTP APIs. */
  reviewChecks?(target: OpenPullRequestTarget & { headCommit: string }, options?: ReviewCheckOptions): Promise<GitHubChecksReport>;
  reviewMergeSignal?(target: OpenPullRequestTarget, requiredApprovals?: number): Promise<ForgeMergeSignal>;
  /** Merges the pull request now, by the given method, and deletes its
   * branch. Throws with the forge's reason where it will not. */
  mergeNow(prNumber: number, method?: MergeMethod): Promise<void>;
}

export type MergeMethod = "squash" | "merge" | "rebase";

/** Whether a forge's refusal was of the method only, so another method
 * may still be allowed. GitHub: "Squash merges are not allowed on this
 * repository", "Merge commits are not allowed". Gitea and GitLab say the
 * style or the squash is not allowed. */
export function isMergeMethodRefusal(reason: string): boolean {
  return /(squash|rebase) merges are not allowed|merge commits are not allowed|merge style|squash.*not allowed|not allowed.*squash/iu.test(reason);
}

/** The git stage's gateway over a forge that can read checks and merge:
 * the same three steps the `gh` gateway takes, with the same polling and
 * the same refusal of anything but a pass. */
export function pullRequestGatewayOver(forge: Forge, options: { pollIntervalMs?: number; maxWaitMs?: number; title?: (headBranch: string) => string } = {}): PullRequestGateway {
  const pollIntervalMs = options.pollIntervalMs ?? 2000;
  const maxWaitMs = options.maxWaitMs ?? 300000;
  return {
    createPullRequest: (headBranch, baseBranch) => forge.openPullRequest({
      head: headBranch,
      base: baseBranch,
      title: (options.title ?? ((branch) => branch))(headBranch),
      body: "Opened by the git stage of the Agentic Harness.",
    }),
    async waitForChecks(prNumber) {
      const startedAt = Date.now();
      while (Date.now() - startedAt <= maxWaitMs) {
        const status = await forge.checksOf(prNumber);
        if (status.reason !== PENDING_REASON) return status;
        await delay(pollIntervalMs);
      }
      return noChecks(say("OSW-NET-201"));
    },
    async mergePullRequest(prNumber) {
      await forge.mergeNow(prNumber, "merge");
    },
  };
}

export interface GitHubForgeOptions {
  cwd: string;
  ghBinary?: string;
  /** GitHub.com repository named by origin. */
  githubRepository?: string;
  /** Test seam: runs `gh`. */
  exec?: (binary: string, args: string[], options: { cwd: string }) => Promise<{ stdout: string; stderr: string }>;
}

export function buildGhPrCreateWithBodyInvocation(request: { head: string; base: string; title: string; body: string }): { executable: string; args: string[] } {
  return {
    executable: "gh",
    args: ["pr", "create", "--head", request.head, "--base", request.base, "--title", request.title, "--body", request.body],
  };
}

export function createGitHubForge(options: GitHubForgeOptions): Forge {
  const ghBinary = options.ghBinary ?? "gh";
  const exec = options.exec ?? execFileAsync;
  const githubRepository = options.githubRepository?.split("/").map(encodeURIComponent).join("/");
  return {
    name: "GitHub",
    issueWebBase: "https://github.com",
    pullRequestsByBranch: () => listPullRequestsByBranch(options),
    ...(githubRepository === undefined ? {} : {
      reviewComments: createReviewComments("GitHub", {
        repo: `repos/${githubRepository}`, user: "user", web: `https://github.com/${githubRepository}`,
      }, async (method, route, body) => {
        const args = ["api", "--hostname", "github.com", "--method", method, route];
        if (body !== undefined) args.push("--raw-field", `body=${body}`);
        try {
          const { stdout } = await exec(ghBinary, args, { cwd: options.cwd, signal: AbortSignal.timeout(15_000) });
          return JSON.parse(stdout) as unknown;
        } catch {
          throw new Error(method === "GET" ? "GitHub did not return the findings comment or account." : "GitHub did not confirm the write. Preview the findings again before retrying.");
        }
      }),
      async readIssue(number: number) {
        assertIssueNumber(number);
        const { stdout } = await exec(ghBinary, ["api", "--hostname", "github.com", `repos/${githubRepository}/issues/${number}`],
          { cwd: options.cwd, signal: AbortSignal.timeout(15_000) });
        return readForgeIssue(JSON.parse(stdout) as unknown, number, "github");
      },
      async reviewMergeSignal(target: OpenPullRequestTarget) {
        const { stdout } = await exec(ghBinary, ["pr", "view", String(target.number), "--repo", githubRepository, "--json",
          "state,headRefOid,baseRefName,baseRefOid,isDraft,reviewDecision,mergeStateStatus,mergeable"],
        { cwd: options.cwd, signal: AbortSignal.timeout(15_000) });
        return readMergeSignal("gh", target, JSON.parse(stdout) as unknown);
      },
      githubChecks: (target: GitHubCheckTarget, checkOptions?: ReviewCheckOptions) =>
        readGitHubChecks(async (suffix) => {
          const requestOptions = { cwd: options.cwd, signal: AbortSignal.timeout(15_000) };
          const { stdout } = await exec(ghBinary, ["api", "--hostname", "github.com",
            `repos/${githubRepository}${suffix}`], requestOptions);
          return JSON.parse(stdout) as unknown;
        }, target, checkOptions),
    }),
    async openPullRequest(request) {
      const invocation = buildGhPrCreateWithBodyInvocation(request);
      const { stdout } = await exec(ghBinary, invocation.args, { cwd: options.cwd });
      return parsePullRequestRef(stdout);
    },
    async checksOf(prNumber) {
      try {
        const { stdout } = await exec(ghBinary, ["pr", "checks", String(prNumber), "--json", "name,state"], { cwd: options.cwd });
        return parseCheckStatus(JSON.parse(stdout) as CheckItem[]);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (extractNoChecks(message)) return noChecks(say("OSW-NET-102"));
        throw error;
      }
    },
    async mergeNow(prNumber, method = "merge") {
      await exec(ghBinary, ["pr", "merge", String(prNumber), `--${method}`, "--delete-branch"], { cwd: options.cwd });
    },
  };
}
