// GitLab and Gitea as forges, over their REST APIs
// (the-forge-is-gitlab-or-gitea-too). The same `Forge` GitHub is through
// `gh` (ADR 0035): the pull requests by branch, a new one, its checks, and
// a merge now (ADR 0036). Nothing is installed for them: `fetch`, and
// a token the person keeps in their environment - `GITLAB_TOKEN`,
// `GITEA_TOKEN` - which is read when asked and never written anywhere.

import { parseCheckStatus, pullRequestTimes, recordOpenPullRequestTarget, type BranchPullRequest, type MergeMethod, type BranchPullRequestState, type Forge, type OpenPullRequestTarget, type PullRequestCheckStatus, type PullRequestRef, type PullRequestsByBranch } from "./gh-pr-gateway.js";
import { say, type MessageCode, type SaidMessage } from "./message-register.js";
import { readGitHubChecks, type GitHubCheckTarget, type ReviewCheckOptions } from "./github-checks.js";
import { readMergeSignal } from "./merge-readiness.js";
import { readGiteaReviewChecks, readGitLabReviewChecks } from "./http-review-checks.js";
import { assertIssueNumber, readForgeIssue } from "./forge-issue.js";
import { readGiteaJUnit, readGitLabJUnit } from "./ci-junit.js";
import { createReviewComments } from "./review-comments.js";

export type FetchLike = (url: string, init?: { method?: string; headers?: Record<string, string>; body?: string; signal?: AbortSignal; redirect?: "error" }) => Promise<{
  ok: boolean;
  status: number;
  text(): Promise<string>;
}>;

export interface HttpForgeOptions {
  /** The forge's web root: `https://gitlab.com`, `http://gitea.local:3000`. */
  base: string;
  /** The repository's path there: `owner/repo`, `group/sub/project`. */
  path: string;
  token: string | undefined;
  /** Where the token was to be found, for a sentence that says it is not. */
  tokenName: string;
  fetch?: FetchLike;
  /** Test seam: how long to wait between two readings. */
  sleep?: (ms: number) => Promise<void>;
}

function repositoryWeb(options: HttpForgeOptions): string {
  return options.base.replace(/[/]+$/u, "") + "/" + options.path.split("/").map(encodeURIComponent).join("/");
}

/** The forge refused, in the register's words under their identifier. The
 * status is absent where nothing was asked of the forge at all - no token
 * to ask it with. */
class ForgeRefusal extends Error {
  readonly code: MessageCode;
  constructor(said: SaidMessage, readonly status?: number) {
    super(said.text);
    this.code = said.code;
  }
}

async function call(options: HttpForgeOptions, headers: Record<string, string>, method: string, url: string, body?: unknown, signal?: AbortSignal, redirect?: "error"): Promise<unknown> {
  const fetchImpl = options.fetch ?? (globalThis.fetch as unknown as FetchLike);
  const response = await fetchImpl(url, {
    method,
    headers: { ...headers, Accept: "application/json", ...(body !== undefined ? { "Content-Type": "application/json" } : {}) },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    ...(signal !== undefined ? { signal } : {}),
    ...(redirect !== undefined ? { redirect } : {}),
  });
  const text = await response.text();
  if (!response.ok) {
    let said = text.trim();
    try {
      const parsed = JSON.parse(text) as { message?: unknown; error?: unknown };
      const message = parsed.message ?? parsed.error;
      if (message !== undefined) said = typeof message === "string" ? message : JSON.stringify(message);
    } catch {
      // Not JSON: said as it came, cut short.
    }
    if (response.status === 401) throw new ForgeRefusal(say("OSW-NET-002", { token: options.tokenName }), 401);
    throw new ForgeRefusal(say("OSW-NET-003", {
      method,
      path: new URL(url).pathname,
      status: response.status,
      reason: said.slice(0, 200) || "no reason given",
    }), response.status);
  }
  return text.length === 0 ? undefined : JSON.parse(text);
}

/** A refusal's words and identifier where it has them; a bare error's
 * message otherwise. */
function why(error: unknown): { reason: string; code?: MessageCode } {
  return error instanceof ForgeRefusal
    ? { reason: error.message, code: error.code }
    : { reason: error instanceof Error ? error.message : String(error) };
}

/** A token the environment never carried, in the register's words. */
function tokenNotSet(tokenName: string): PullRequestsByBranch {
  const said = say("OSW-NET-001", { token: tokenName });
  return { available: false, reason: said.text, code: said.code };
}

/** Keeps, per branch, an open or merged one over a closed one, and the
 * newest of those - the rule `listPullRequestsByBranch` keeps for GitHub. */
function keep(byBranch: Map<string, BranchPullRequest>, branch: string, found: BranchPullRequest): void {
  const seen = byBranch.get(branch);
  if (seen === undefined || (seen.state === "CLOSED" && found.state !== "CLOSED")) byBranch.set(branch, found);
}

interface PullRef {
  ref?: unknown;
  sha?: unknown;
  repo?: { id?: unknown };
}

function samePullRepository(head: PullRef | undefined, base: PullRef | undefined): boolean {
  const id = head?.repo?.id;
  return typeof id === "number" && id === base?.repo?.id;
}

const PAGES = 4;

/** The branch a Gitea pull request came from. Once a merge deletes the
 * branch, Gitea answers `head.ref` as `refs/pull/<n>/head` and keeps the
 * name in `head.label` - `owner:branch` for a fork. Checked on Gitea 1.26.4,
 * 2026-09-22 (the-forge-is-gitlab-or-gitea-too). */
export function giteaHeadBranch(head: unknown): string | undefined {
  const { ref, label } = (head ?? {}) as { ref?: unknown; label?: unknown };
  if (typeof ref === "string" && ref.length > 0 && !ref.startsWith("refs/")) return ref;
  if (typeof label === "string" && label.length > 0) return label.includes(":") ? label.slice(label.indexOf(":") + 1) : label;
  return undefined;
}

export function createGiteaForge(options: HttpForgeOptions): Forge {
  const api = `${options.base.replace(/[/]+$/u, "")}/api/v1/repos/${options.path.split("/").map(encodeURIComponent).join("/")}`;
  const headers = (): Record<string, string> => ({ Authorization: `token ${options.token ?? ""}` });
  return {
    name: "Gitea",
    issueWebBase: options.base,
    ...(options.token ? { reviewComments: createReviewComments("Gitea", {
      repo: api, user: `${options.base.replace(/[/]+$/u, "")}/api/v1/user`, web: repositoryWeb(options),
    }, (method, url, body) => call(options, headers(), method, url, body === undefined ? undefined : { body }, AbortSignal.timeout(15_000), "error")) } : {}),
    async readCiJUnit(execution) {
      if (!options.token) throw new ForgeRefusal(say("OSW-NET-001", { token: options.tokenName }));
      return readGiteaJUnit({ api, repository: new URL(api).origin + "/" + options.path, headers: headers() }, execution);
    },
    async readIssue(number) {
      assertIssueNumber(number);
      return readForgeIssue(await call(options, headers(), "GET", `${api}/issues/${number}`, undefined, AbortSignal.timeout(15_000), "error"), number, "gitea");
    },
    async reviewMergeSignal(target, requiredApprovals) {
      const read = (suffix: string) => call(options, headers(), "GET", `${api}/pulls/${target.number}${suffix}`,
        undefined, AbortSignal.timeout(15_000), "error");
      const [request, reviews] = await Promise.all([read(""), requiredApprovals
        ? read("/reviews?limit=50&page=1").catch(() => undefined) : undefined]);
      return readMergeSignal("gitea", target, request,
        requiredApprovals ? { required: requiredApprovals, response: reviews } : undefined);
    },
    reviewChecks: (target, checkOptions) => readGiteaReviewChecks(
      (suffix) => call(options, headers(), "GET", api + suffix, undefined, AbortSignal.timeout(15_000), "error"), options.base, target, checkOptions),
    async pullRequestsByBranch(): Promise<PullRequestsByBranch> {
      if (!options.token) return tokenNotSet(options.tokenName);
      const byBranch = new Map<string, BranchPullRequest>();
      const openTargets = new Map<string, OpenPullRequestTarget[]>();
      try {
        for (let page = 1; page <= PAGES; page += 1) {
          let items: Array<Record<string, unknown>>;
          try {
            items = await call(options, headers(), "GET", `${api}/pulls?state=all&sort=newest&limit=50&page=${page}`) as Array<Record<string, unknown>>;
          } catch (error) {
            // Gitea 1.26.4 answers this list 404 while the repository has
            // one branch only - nothing a pull request could come from.
            // A repository that is there has, then, none; one that is not
            // is still said (checked 2026-09-22).
            if (!(error instanceof ForgeRefusal) || error.status !== 404) throw error;
            await call(options, headers(), "GET", api);
            break;
          }
          if (!Array.isArray(items) || items.length === 0) break;
          for (const item of items) {
            const number = item.number;
            const ref = giteaHeadBranch(item.head);
            if (typeof number !== "number" || ref === undefined) continue;
            const state: BranchPullRequestState = item.merged === true ? "MERGED" : item.state === "open" ? "OPEN" : "CLOSED";
            const head = item.head as PullRef | undefined;
            const base = item.base as PullRef | undefined;
            if (state === "OPEN" && samePullRepository(head, base)) {
              recordOpenPullRequestTarget(openTargets, ref, number, base?.ref, base?.sha, head?.sha);
            }
            keep(byBranch, ref, { number, state, ...pullRequestTimes(item.created_at, item.merged_at) });
          }
          if (items.length < 50) break;
        }
      } catch (error) {
        return { available: false, ...why(error) };
      }
      return { available: true, byBranch, ...(openTargets.size > 0 ? { openTargets } : {}) };
    },
    async openPullRequest(request): Promise<PullRequestRef> {
      if (!options.token) throw new ForgeRefusal(say("OSW-NET-001", { token: options.tokenName }));
      const made = await call(options, headers(), "POST", `${api}/pulls`, { head: request.head, base: request.base, title: request.title, body: request.body }) as { number?: unknown; html_url?: unknown };
      if (typeof made?.number !== "number") throw new Error("Gitea opened a pull request and did not say its number");
      return { number: made.number, url: typeof made.html_url === "string" ? made.html_url : `${options.base}/${options.path}/pulls/${made.number}` };
    },
    async checksOf(prNumber): Promise<PullRequestCheckStatus> {
      const pull = await call(options, headers(), "GET", `${api}/pulls/${prNumber}`) as { head?: { sha?: unknown } };
      const sha = pull?.head?.sha;
      if (typeof sha !== "string") {
        const said = say("OSW-NET-105");
        return { state: "none", reason: said.text, code: said.code };
      }
      const combined = await call(options, headers(), "GET", `${api}/commits/${sha}/status`) as { statuses?: Array<{ context?: unknown; status?: unknown; state?: unknown }> };
      return parseCheckStatus((combined?.statuses ?? []).map((one) => ({
        name: typeof one.context === "string" ? one.context : "status",
        state: giteaCheckWord(String(one.status ?? one.state ?? "")),
      })));
    },
    async mergeNow(prNumber, method: MergeMethod = "merge") {
      if (!options.token) throw new ForgeRefusal(say("OSW-NET-001", { token: options.tokenName }));
      await call(options, headers(), "POST", `${api}/pulls/${prNumber}/merge`, { Do: method, delete_branch_after_merge: true });
    },
  };
}

/** The merge statuses GitLab reports while it has not yet decided. */
const GITLAB_UNDECIDED: ReadonlySet<string> = new Set(["checking", "unchecked", "preparing", "approvals_syncing", "cannot_be_merged_recheck"]);
const GITLAB_READINGS = 15;
const GITLAB_ATTEMPTS = 3;
const GITLAB_WAIT_MS = 2000;

export function createGitLabForge(options: HttpForgeOptions): Forge {
  const api = `${options.base.replace(/[/]+$/u, "")}/api/v4/projects/${encodeURIComponent(options.path)}`;
  const headers = (): Record<string, string> => ({ "PRIVATE-TOKEN": options.token ?? "" });
  return {
    name: "GitLab",
    issueWebBase: options.base,
    ...(options.token ? { reviewComments: createReviewComments("GitLab", {
      repo: api, user: `${options.base.replace(/[/]+$/u, "")}/api/v4/user`, web: repositoryWeb(options),
    }, (method, url, body) => call(options, headers(), method, url, body === undefined ? undefined : { body }, AbortSignal.timeout(15_000), "error")) } : {}),
    async readCiJUnit(execution) {
      if (!options.token) throw new ForgeRefusal(say("OSW-NET-001", { token: options.tokenName }));
      return readGitLabJUnit({ api, repository: new URL(api).origin + "/" + options.path, headers: headers() }, execution);
    },
    async readIssue(number) {
      assertIssueNumber(number);
      return readForgeIssue(await call(options, headers(), "GET", `${api}/issues/${number}`, undefined, AbortSignal.timeout(15_000), "error"), number, "gitlab");
    },
    async reviewMergeSignal(target) {
      return readMergeSignal("gitlab", target, await call(options, headers(), "GET", `${api}/merge_requests/${target.number}`,
        undefined, AbortSignal.timeout(15_000), "error"));
    },
    reviewChecks: (target, checkOptions) => readGitLabReviewChecks(
      (suffix) => call(options, headers(), "GET", api + suffix, undefined, AbortSignal.timeout(15_000), "error"), options.base, target, checkOptions),
    async pullRequestsByBranch(): Promise<PullRequestsByBranch> {
      if (!options.token) return tokenNotSet(options.tokenName);
      const byBranch = new Map<string, BranchPullRequest>();
      const openTargets = new Map<string, OpenPullRequestTarget[]>();
      try {
        for (let page = 1; page <= PAGES; page += 1) {
          const items = await call(options, headers(), "GET", `${api}/merge_requests?state=all&order_by=created_at&sort=desc&per_page=50&page=${page}`) as Array<Record<string, unknown>>;
          if (!Array.isArray(items) || items.length === 0) break;
          for (const item of items) {
            const number = item.iid;
            const ref = item.source_branch;
            if (typeof number !== "number" || typeof ref !== "string") continue;
            const state: BranchPullRequestState = item.state === "merged" ? "MERGED" : item.state === "opened" ? "OPEN" : "CLOSED";
            if (state === "OPEN" && typeof item.source_project_id === "number" && item.source_project_id === item.target_project_id) {
              recordOpenPullRequestTarget(openTargets, ref, number, item.target_branch, undefined, item.sha);
            }
            keep(byBranch, ref, { number, state, ...pullRequestTimes(item.created_at, item.merged_at) });
          }
          if (items.length < 50) break;
        }
      } catch (error) {
        return { available: false, ...why(error) };
      }
      return { available: true, byBranch, ...(openTargets.size > 0 ? { openTargets } : {}) };
    },
    async openPullRequest(request): Promise<PullRequestRef> {
      if (!options.token) throw new ForgeRefusal(say("OSW-NET-001", { token: options.tokenName }));
      const made = await call(options, headers(), "POST", `${api}/merge_requests`, {
        source_branch: request.head,
        target_branch: request.base,
        title: request.title,
        description: request.body,
        remove_source_branch: true,
        squash: true,
      }) as { iid?: unknown; web_url?: unknown };
      if (typeof made?.iid !== "number") throw new Error("GitLab opened a merge request and did not say its number");
      return { number: made.iid, url: typeof made.web_url === "string" ? made.web_url : `${options.base}/${options.path}/-/merge_requests/${made.iid}` };
    },
    async checksOf(prNumber): Promise<PullRequestCheckStatus> {
      const request = await call(options, headers(), "GET", `${api}/merge_requests/${prNumber}`) as { head_pipeline?: { status?: unknown; id?: unknown } | null };
      const pipeline = request?.head_pipeline;
      if (!pipeline) return parseCheckStatus([]);
      return parseCheckStatus([{ name: `pipeline ${String(pipeline.id ?? "")}`.trim(), state: gitlabPipelineWord(String(pipeline.status ?? "")) }]);
    },
    async mergeNow(prNumber, method: MergeMethod = "merge") {
      if (!options.token) throw new ForgeRefusal(say("OSW-NET-001", { token: options.tokenName }));
      const sleep = options.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));
      // GitLab works out whether a new merge request can merge after it
      // answers, and refuses a merge meanwhile with 422 "Branch cannot be
      // merged" - seen live on gitlab.com on 2026-09-22, a moment after
      // opening one. So it is read until it has decided, and a 422 is
      // tried again a few times before it is believed.
      for (let reading = 0; reading < GITLAB_READINGS; reading += 1) {
        try {
          const request = await call(options, headers(), "GET", `${api}/merge_requests/${prNumber}`) as { detailed_merge_status?: unknown; merge_status?: unknown };
          const status = String(request?.detailed_merge_status ?? request?.merge_status ?? "");
          if (!GITLAB_UNDECIDED.has(status)) break;
        } catch {
          break;
        }
        await sleep(GITLAB_WAIT_MS);
      }
      // GitLab merges by the project's own method; a rebase is its own
      // endpoint, so "rebase" merges as the project says.
      for (let attempt = 1; ; attempt += 1) {
        try {
          await call(options, headers(), "PUT", `${api}/merge_requests/${prNumber}/merge`, {
            should_remove_source_branch: true,
            squash: method === "squash",
          });
          return;
        } catch (error) {
          if (!(error instanceof ForgeRefusal) || error.status !== 422 || attempt >= GITLAB_ATTEMPTS) throw error;
          await sleep(GITLAB_WAIT_MS);
        }
      }
    },
  };
}

/** A Gitea commit status as `parseCheckStatus` reads it. A warning passed
 * with a remark; nothing refused it. */
function giteaCheckWord(status: string): string {
  if (status === "error" || status === "failure") return "failure";
  if (status === "warning") return "success";
  return status;
}

/** A GitLab pipeline status as `parseCheckStatus` reads it. */
function gitlabPipelineWord(status: string): string {
  if (status === "success") return "success";
  if (status === "skipped" || status === "manual") return "skipped";
  if (["created", "waiting_for_resource", "preparing", "pending", "running", "scheduled"].includes(status)) return "pending";
  return status.length > 0 ? status : "failure";
}

/** GitHub over its REST API, for a machine with no `gh`, or a
 * workspace that would rather not depend on it (github-without-gh). The
 * token is `GITHUB_TOKEN`, or `GH_TOKEN`, which `gh` reads too. */
export function createGitHubApiForge(options: HttpForgeOptions & { apiBase?: string }): Forge {
  const apiBase = (options.apiBase ?? "https://api.github.com").replace(/[/]+$/u, "");
  const api = `${apiBase}/repos/${options.path.split("/").map(encodeURIComponent).join("/")}`;
  const headers = (): Record<string, string> => ({
    Authorization: `Bearer ${options.token ?? ""}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "openspec-workbench",
  });
  return {
    name: "GitHub",
    issueWebBase: options.base,
    ...(options.token ? { reviewComments: createReviewComments("GitHub", {
      repo: api, user: `${apiBase}/user`, web: repositoryWeb(options),
    }, (method, url, body) => call(options, headers(), method, url, body === undefined ? undefined : { body }, AbortSignal.timeout(15_000), "error")) } : {}),
    async readIssue(number) {
      assertIssueNumber(number);
      return readForgeIssue(await call(options, headers(), "GET", `${api}/issues/${number}`, undefined, AbortSignal.timeout(15_000), "error"), number, "github");
    },
    async reviewMergeSignal(target) {
      return readMergeSignal("github", target, await call(options, headers(), "GET", `${api}/pulls/${target.number}`,
        undefined, AbortSignal.timeout(15_000), "error"));
    },
    ...(apiBase === "https://api.github.com" ? {
      githubChecks: (target: GitHubCheckTarget, checkOptions?: ReviewCheckOptions) =>
        readGitHubChecks((suffix) => call(options, headers(), "GET", `${api}${suffix}`,
          undefined, AbortSignal.timeout(15_000), "error"), target, checkOptions),
    } : {}),
    async pullRequestsByBranch(): Promise<PullRequestsByBranch> {
      if (!options.token) return tokenNotSet(options.tokenName);
      const byBranch = new Map<string, BranchPullRequest>();
      const openTargets = new Map<string, OpenPullRequestTarget[]>();
      try {
        for (let page = 1; page <= PAGES; page += 1) {
          const items = await call(options, headers(), "GET", `${api}/pulls?state=all&sort=created&direction=desc&per_page=50&page=${page}`) as Array<Record<string, unknown>>;
          if (!Array.isArray(items) || items.length === 0) break;
          for (const item of items) {
            const number = item.number;
            const head = item.head as PullRef | undefined;
            const base = item.base as PullRef | undefined;
            const ref = head?.ref;
            if (typeof number !== "number" || typeof ref !== "string") continue;
            const state: BranchPullRequestState = item.merged_at ? "MERGED" : item.state === "open" ? "OPEN" : "CLOSED";
            if (state === "OPEN" && samePullRepository(head, base)) {
              recordOpenPullRequestTarget(openTargets, ref, number, base?.ref, base?.sha, head?.sha);
            }
            keep(byBranch, ref, { number, state, ...pullRequestTimes(item.created_at, item.merged_at) });
          }
          if (items.length < 50) break;
        }
      } catch (error) {
        return { available: false, ...why(error) };
      }
      return { available: true, byBranch, ...(openTargets.size > 0 ? { openTargets } : {}) };
    },
    async openPullRequest(request): Promise<PullRequestRef> {
      if (!options.token) throw new ForgeRefusal(say("OSW-NET-001", { token: options.tokenName }));
      const made = await call(options, headers(), "POST", `${api}/pulls`, { head: request.head, base: request.base, title: request.title, body: request.body }) as { number?: unknown; html_url?: unknown };
      if (typeof made?.number !== "number") throw new Error("GitHub opened a pull request and did not say its number");
      return { number: made.number, url: typeof made.html_url === "string" ? made.html_url : `https://github.com/${options.path}/pull/${made.number}` };
    },
    async checksOf(prNumber): Promise<PullRequestCheckStatus> {
      const pull = await call(options, headers(), "GET", `${api}/pulls/${prNumber}`) as { head?: { sha?: unknown } };
      const sha = pull?.head?.sha;
      if (typeof sha !== "string") {
        const said = say("OSW-NET-106");
        return { state: "none", reason: said.text, code: said.code };
      }
      const runs = await call(options, headers(), "GET", `${api}/commits/${sha}/check-runs?per_page=100`) as { check_runs?: Array<{ name?: unknown; status?: unknown; conclusion?: unknown }> };
      const statuses = await call(options, headers(), "GET", `${api}/commits/${sha}/status`) as { statuses?: Array<{ context?: unknown; state?: unknown }> };
      return parseCheckStatus([
        ...(runs?.check_runs ?? []).map((run) => ({
          name: typeof run.name === "string" ? run.name : "check",
          state: String(run.status === "completed" ? run.conclusion ?? "" : run.status ?? ""),
        })),
        ...(statuses?.statuses ?? []).map((one) => ({
          name: typeof one.context === "string" ? one.context : "status",
          state: String(one.state ?? ""),
        })),
      ]);
    },
    async mergeNow(prNumber, method: MergeMethod = "merge") {
      if (!options.token) throw new ForgeRefusal(say("OSW-NET-001", { token: options.tokenName }));
      const pull = await call(options, headers(), "GET", `${api}/pulls/${prNumber}`) as { head?: { ref?: unknown } };
      await call(options, headers(), "PUT", `${api}/pulls/${prNumber}/merge`, { merge_method: method });
      // As `gh pr merge --delete-branch` does.
      const ref = pull?.head?.ref;
      if (typeof ref === "string") {
        await call(options, headers(), "DELETE", `${api}/git/refs/heads/${ref.split("/").map(encodeURIComponent).join("/")}`).catch(() => undefined);
      }
    },
  };
}
