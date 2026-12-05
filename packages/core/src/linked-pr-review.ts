import { CHANGE_DIFF_MAX_BYTES } from "./change-diff.js";
import { readGitHubChecks } from "./github-checks.js";
import { reportText, type PrReviewReport } from "./pr-review.js";
import { scenarioCheckState, scenarioEvidence } from "./scenario-evidence.js";
import { extractDeltaSection, parseSpecRequirements } from "./spec-delta-check.js";
import { say } from "./message-register.js";

const COMMIT = /^[a-f0-9]{40}$/u;
const WEB = "https://github.com";
const API = "https://api.github.com";
const MAX_RESPONSE = 2 * 1024 * 1024;
const MAX_DELTA_BYTES = 192 * 1024;
const MAX_FILES = 40;
const MAX_DELTAS = 8;
const DELTA = /^openspec\/changes\/([a-z0-9][a-z0-9-]*)\/specs\/([a-z0-9][a-z0-9-]*)\/spec\.md$/u;
const OPERATIONS = ["ADDED", "MODIFIED", "REMOVED"] as const;

export interface LinkedPullRequest {
  repository: string;
  number: number;
  url: string;
}

export function parseLinkedPullRequest(input: string): LinkedPullRequest | undefined {
  if (input.length > 2000) return undefined;
  try {
    const url = new URL(input.trim());
    if (url.origin !== WEB || url.username || url.password) return undefined;
    const match = /^\/([a-z0-9][a-z0-9-]*)\/([a-z0-9_.-]+)\/pull\/([1-9]\d*)\/?$/iu.exec(url.pathname);
    if (!match) return undefined;
    const number = Number(match[3]);
    if (!Number.isSafeInteger(number)) return undefined;
    const repository = `${match[1]}/${match[2]}`;
    return { repository, number, url: `${WEB}/${repository}/pull/${number}` };
  } catch {
    return undefined;
  }
}

function obj(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? value as Record<string, unknown> : {};
}

async function responseText(response: Response, maxBytes: number): Promise<string> {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const next = await reader.read();
      if (next.done) return Buffer.concat(chunks).toString("utf8");
      size += next.value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw new Error(say("OSW-NET-110").text);
      }
      chunks.push(next.value);
    }
  } finally {
    reader.releaseLock();
  }
}

function requestReader(target: LinkedPullRequest, fetcher: typeof fetch) {
  const repository = `${API}/repos/${target.repository}`;
  return async (suffix: string, raw = false, missing = false): Promise<unknown> => {
    const response = await fetcher(repository + suffix, {
      method: "GET", redirect: "error", signal: AbortSignal.timeout(12_000),
      headers: { Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json" },
    });
    if (!response.ok) {
      await response.body?.cancel();
      if (missing && response.status === 404) return undefined;
      throw new Error(say("OSW-NET-111", { status: response.status }).text);
    }
    const text = await responseText(response, raw ? MAX_DELTA_BYTES : MAX_RESPONSE);
    return raw ? text : JSON.parse(text);
  };
}

function snapshot(value: unknown, target: LinkedPullRequest) {
  const pull = obj(value);
  const base = obj(pull.base);
  const head = obj(pull.head);
  if (pull.number !== target.number ||
      String(obj(base.repo).full_name).toLowerCase() !== target.repository.toLowerCase() ||
      typeof base.sha !== "string" || !COMMIT.test(base.sha) ||
      typeof head.sha !== "string" || !COMMIT.test(head.sha) ||
      typeof base.ref !== "string" || !base.ref || base.ref.length > 255) {
    throw new Error(say("OSW-NET-112").text);
  }
  return { base: base.sha, head: head.sha, baseBranch: base.ref,
    fileCount: Number.isSafeInteger(pull.changed_files) ? Number(pull.changed_files) : undefined };
}

function comparedFiles(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry: unknown) => {
    const file = obj(entry);
    if (typeof file.filename !== "string" || file.filename.length > 1024 || typeof file.status !== "string") return [];
    return [{ filename: file.filename, status: file.status, patch: typeof file.patch === "string" ? file.patch : undefined }];
  });
}

async function declarationLines(files: ReturnType<typeof comparedFiles>, head: string, read: ReturnType<typeof requestReader>,
  checks: Awaited<ReturnType<typeof readGitHubChecks>>): Promise<string[]> {
  const candidates = files.flatMap((file) => {
    const match = DELTA.exec(file.filename);
    return match && file.status !== "removed" ? [{ file: file.filename, change: match[1]!, capability: match[2]! }] : [];
  });
  const selected = candidates.slice(0, MAX_DELTAS);
  const lines: string[] = [];
  if (selected.length < candidates.length) lines.push("Only the first eight changed delta files were read.");
  const content = async (path: string, missing = false) => {
    const encoded = path.split("/").map(encodeURIComponent).join("/");
    const value = await read(`/contents/${encoded}?ref=${head}`, true, missing);
    return typeof value === "string" ? value : undefined;
  };
  const names = [...new Set(selected.map((one) => one.change))];
  for (const change of names) {
    const pending = selected.filter((item) => item.change === change);
    const deltas = await Promise.all(pending.map(async (item) => {
      try {
        const text = await content(item.file);
        return text === undefined ? undefined : { capability: item.capability, text };
      } catch {
        return undefined;
      }
    }));
    const present = deltas.filter((one) => one !== undefined);
    for (const delta of present) {
      for (const op of OPERATIONS) for (const item of parseSpecRequirements(extractDeltaSection(delta.text, op) ?? "")) {
        lines.push(`- ${reportText(change)} / ${reportText(delta.capability)}: ${op.toLowerCase()} ${reportText(item.header)}.`);
      }
    }
    let mapping: string | undefined;
    let mappingUnread = false;
    try {
      mapping = await content(`openspec/changes/${change}/scenario-checks.json`, true);
    } catch {
      mappingUnread = true;
    }
    const evidence = scenarioEvidence(present, mapping);
    for (const scenario of evidence.scenarios) {
      const result = mappingUnread || evidence.warnings.length > 0 ? "association unavailable"
        : scenario.checks.length ? scenario.checks.map((name) =>
          `${reportText(name)}: ${reportText(scenarioCheckState(name, head, checks))}`).join("; ")
          : "no linked check";
      lines.push(`- ${reportText(scenario.requirement)} / ${reportText(scenario.scenario)}: ${result}.`);
    }
    if (present.length < pending.length) lines.push(`- Some changed deltas for ${reportText(change)} could not be read.`);
  }
  return lines.length > 80 ? [...lines.slice(0, 80), "More OpenSpec evidence exists than is shown here."] : lines;
}

export async function readLinkedPrReview(input: string, fetcher: typeof fetch = globalThis.fetch): Promise<PrReviewReport> {
  const target = parseLinkedPullRequest(input);
  if (!target) throw new Error(say("OSW-NET-109").text);
  const read = requestReader(target, fetcher);
  const prPath = `/pulls/${target.number}`;
  const start = snapshot(await read(prPath), target);
  const [comparison, checks] = await Promise.all([
    read(`/compare/${start.base}...${start.head}?page=1&per_page=1`),
    readGitHubChecks(read, { baseBranch: start.baseBranch, headCommit: start.head }),
  ]);
  const mergeBase = obj(obj(comparison).merge_base_commit).sha;
  const validMergeBase = typeof mergeBase === "string" && COMMIT.test(mergeBase);
  const all = comparedFiles(obj(comparison).files);
  const files = all.slice(0, MAX_FILES);
  const evidence = await declarationLines(files, start.head, read, checks);
  const latest = snapshot(await read(prPath), target);
  if (latest.base !== start.base || latest.head !== start.head || latest.baseBranch !== start.baseBranch) {
    throw new Error(say("OSW-NET-113").text);
  }
  const patch = files.flatMap((file) => file.patch === undefined ? [] : [
    `diff --git a/${file.filename.replace(/[\p{Cc}\p{Cf}]/gu, " ")} b/${file.filename.replace(/[\p{Cc}\p{Cf}]/gu, " ")}`, file.patch,
  ]).join("\n");
  const bytes = Buffer.from(patch);
  const partial = !validMergeBase || bytes.length > CHANGE_DIFF_MAX_BYTES || all.length !== start.fileCount || files.length < all.length;
  const title = `PR Review #${target.number}`;
  const checkLines = checks.kind === "checks"
    ? [...checks.checks.slice(0, 50).map((check) => {
      const label = `${reportText(check.name)}: ${reportText(check.state)}`;
      return `- ${check.link ? `[${label}](<${check.link}>)` : label}`;
    }), ...(checks.resultsComplete ? [] : ["- GitHub check results are incomplete."])]
    : ["- GitHub check results were unavailable."];
  return { title, head: start.head, truncated: partial,
    diff: files.length === 0 || bytes.length === 0 ? null : bytes.subarray(0, CHANGE_DIFF_MAX_BYTES).toString("utf8"),
    summary: [
      `## ${title}`, "", `[Open the pull request](<${target.url}>)`, "",
      `- Published head: \`${start.head}\``,
      `- Base: ${reportText(start.baseBranch)} at \`${start.base}\``,
      ...(validMergeBase ? [`- Diff merge base: \`${mergeBase}\``] : []),
      ...(partial ? ["- GitHub's file comparison is incomplete or exceeds the display limits."] : []),
      "", "### Changed files", "",
      ...(files.length ? files.map((file) => `- ${reportText(file.filename)} (${reportText(file.status)})`)
        : ["- No changed files were read from GitHub."]),
      ...(files.some((file) => file.patch === undefined) ? ["- Some files have no text patch available."] : []),
      "", "### Observed GitHub checks on the published head", "",
      ...(checkLines.length ? checkLines : ["- No check results were reported."]),
      "", "### OpenSpec changes and scenario evidence", "",
      ...(evidence.length ? evidence : ["- No requirement or scenario was read from the changed OpenSpec deltas."]),
    ].join("\n"),
  };
}
