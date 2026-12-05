import type { SimpleGit } from "simple-git";
import { mapBounded } from "./bounded-map.js";
import { parseForgeRemote, type ForgeRemote } from "./forge-remote.js";
import { openGit } from "./git-client.js";
import { parseJUnitAssociations } from "./junit-evidence.js";
import { say } from "./message-register.js";
import { reportText, type PrReviewReport } from "./pr-review.js";
import { extractDeltaSection, parseSpecRequirements } from "./spec-delta-check.js";

const COMMIT = /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/u;
const SPEC = /^openspec\/specs\/([a-z0-9][a-z0-9._/-]*)\/spec\.md$/iu;
const ARCHIVE = /^openspec\/changes\/archive\/(\d{4}-\d{2}-\d{2}-[a-z0-9][a-z0-9-]*)\/specs\/([a-z0-9][a-z0-9._/-]*)\/spec\.md$/iu;
const MAX_DOCUMENT_BYTES = 512 * 1024;
const MAX_SPECS = 50;
const MAX_ARCHIVES = 80;
const MAX_REQUIREMENTS = 80;

export async function listReleaseTags(root: string): Promise<string[]> {
  const values = await openGit(root).raw([
    "for-each-ref", "--sort=-creatordate", "--count=100", "--format=%(refname:strip=2)", "refs/tags/",
  ]);
  return values.split(/\r?\n/u).filter(Boolean);
}

async function resolveTag(git: SimpleGit, name: string): Promise<string> {
  if (name.length === 0 || name.length > 200 ||
      !await git.raw(["check-ref-format", `refs/tags/${name}`]).then(() => true, () => false)) {
    throw new Error(say("OSW-GIT-081").text);
  }
  const commit = (await git.raw(["rev-parse", "--verify", "--end-of-options", `refs/tags/${name}^{commit}`])
    .catch(() => "")).trim();
  if (!COMMIT.test(commit)) throw new Error(say("OSW-GIT-081").text);
  return commit;
}

async function readBlob(git: SimpleGit, commit: string, file: string): Promise<string | undefined> {
  const source = `${commit}:${file}`;
  const sizeText = (await git.raw(["cat-file", "-s", source]).catch(() => "")).trim();
  if (!/^\d+$/u.test(sizeText)) return undefined;
  if (Number(sizeText) > MAX_DOCUMENT_BYTES) throw new Error(say("OSW-GIT-082").text);
  return git.raw(["show", source]);
}

interface RequirementChange {
  capability: string;
  requirement: string;
  file: string;
  operation: "added" | "modified" | "removed";
}

function requirements(doc: string | undefined): Map<string, string> {
  const blocks = new Map<string, string>();
  for (const block of (doc ?? "").split(/(?=^###\s+Requirement:)/mu).slice(1)) {
    const requirement = parseSpecRequirements(block)[0];
    if (!requirement) continue;
    if (blocks.has(requirement.header)) throw new Error(say("OSW-GIT-085").text);
    blocks.set(requirement.header, block.replace(/\r\n/gu, "\n").trim());
  }
  return blocks;
}

function changesBetween(file: string, capability: string, before: string | undefined, after: string | undefined): RequirementChange[] {
  const old = requirements(before);
  const added = requirements(after);
  const result: RequirementChange[] = [];
  for (const [requirement, value] of added) {
    if (old.get(requirement) === value) continue;
    result.push({ file, capability, requirement, operation: old.has(requirement) ? "modified" : "added" });
  }
  for (const requirement of old.keys()) {
    if (!added.has(requirement)) result.push({ file, capability, requirement, operation: "removed" });
  }
  return result;
}

function sourceLink(remote: ForgeRemote | undefined, head: string, file: string, title: string): string {
  const origin = remote?.webBase ?? (remote?.host === "github.com" ? "https://github.com" : undefined);
  if (!origin || !remote) return title;
  const encode = (name: string) => name.split("/").map(encodeURIComponent).join("/");
  const route = remote.host === "github.com" ? "blob" : remote.host.includes("gitlab") ? "-/blob" : "src/commit";
  return `[${title}](<${origin}/${encode(remote.path)}/${route}/${head}/${encode(file)}>)`;
}

async function archiveEvidence(git: SimpleGit, head: string, file: string,
  findings: RequirementChange[], remote: ForgeRemote | undefined): Promise<string[]> {
  const match = ARCHIVE.exec(file);
  if (!match) return [];
  const archive = match[1]!;
  const capability = match[2]!;
  const relevant = findings.filter((one) => one.capability === capability);
  if (relevant.length === 0) return [];
  const delta = await readBlob(git, head, file);
  if (!delta) return [];
  const named = new Set((["ADDED", "MODIFIED", "REMOVED"] as const).flatMap((op) =>
    parseSpecRequirements(extractDeltaSection(delta, op) ?? "").map(({ header }) => header)));
  const matches = relevant.filter((one) => named.has(one.requirement));
  if (matches.length === 0) return [];
  const prefix = `openspec/changes/archive/${archive}`;
  const tasksFile = `${prefix}/tasks.md`;
  const [tasks, mapping] = await Promise.all([
    readBlob(git, head, tasksFile),
    readBlob(git, head, `${prefix}/scenario-tests.json`),
  ]);
  let associations: ReturnType<typeof parseJUnitAssociations>["scenarios"] = [];
  try {
    associations = parseJUnitAssociations(mapping).scenarios;
  } catch {
    // Invalid evidence remains unavailable, while the archive is still useful.
  }
  const names = matches.map(({ requirement }) => reportText(requirement)).join(", ");
  const lines = [`- ${sourceLink(remote, head, file, reportText(file))}: ${names}.`];
  if (tasks && /verification|tests passed|checks passed/iu.test(tasks)) {
    lines.push(`  - Archived verification notes: ${sourceLink(remote, head, tasksFile, reportText(tasksFile))}.`);
  }
  const requirementNames = new Set(matches.map(({ requirement }) => requirement));
  const tests = associations.filter((row) => row.capability === capability && requirementNames.has(row.requirement));
  for (const row of tests.slice(0, 5)) {
    lines.push(`  - ${reportText(row.scenario)}: ${row.tests.slice(0, 4)
      .map((test) => reportText(test.classname ? `${test.classname} / ${test.name}` : test.name)).join(", ")}.`);
  }
  if (mapping !== undefined && associations.length === 0) lines.push("  - Archived test associations could not be established.");
  return lines;
}

export async function compareReleaseRequirements(root: string, baseTag: string, targetTag: string): Promise<PrReviewReport> {
  const git = openGit(root);
  const [base, head] = await Promise.all([resolveTag(git, baseTag), resolveTag(git, targetTag)]);
  const paths = (await git.raw([
    "diff", "--name-only", "--no-ext-diff", "--no-renames", "-z", base, head, "--", "openspec/specs", "openspec/changes/archive",
  ])).split("\0");
  const specs = paths.flatMap((file) => {
    const capability = SPEC.exec(file)?.[1];
    return capability ? [{ file, capability }] : [];
  });
  const selected = specs.slice(0, MAX_SPECS);
  const findings = (await mapBounded(selected, 4, async ({ file, capability }) => {
    const [before, after] = await Promise.all([readBlob(git, base, file), readBlob(git, head, file)]);
    return changesBetween(file, capability, before, after);
  })).flat();
  const shown = findings.slice(0, MAX_REQUIREMENTS);
  const archive = paths.filter((file) => ARCHIVE.test(file));
  const remoteUrl = (await git.raw(["remote", "get-url", "origin"]).catch(() => "")).trim();
  let remote: ForgeRemote | undefined;
  try { remote = parseForgeRemote(remoteUrl); } catch { /* Local paths still identify the sources. */ }
  const matches = (await mapBounded(archive.slice(0, MAX_ARCHIVES), 4, (file) =>
    archiveEvidence(git, head, file, shown, remote))).flat();
  const title = "Release requirement comparison";
  const truncated = specs.length > MAX_SPECS || findings.length > MAX_REQUIREMENTS || archive.length > MAX_ARCHIVES;
  return { title, head, diff: null, truncated,
    summary: [
      `## ${title}`, "",
      `- Base tag: ${reportText(baseTag)} at \`${base}\``,
      `- Target tag: ${reportText(targetTag)} at \`${head}\``,
      ...(truncated ? ["- This report is limited to the first changed specifications, requirements and archives."] : []),
      "", "### Requirement changes", "",
      ...(shown.length ? shown.map((one) => {
        const label = `${reportText(one.capability)} / ${reportText(one.requirement)}`;
        const commit = one.operation === "removed" ? base : head;
        return `- **${one.operation}**: ${sourceLink(remote, commit, one.file, label)}.`;
      })
        : ["- No changed requirements were found in the selected commits."]),
      "", "### Matching archive records", "",
      "Archive notes and test associations describe historical verification. They do not establish checks on the target tag.",
      ...(matches.length ? matches : ["- No matching archive entry was read from the compared commits."]),
    ].join("\n"),
  };
}
