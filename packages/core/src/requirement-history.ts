import { constants } from "node:fs";
import { lstat, open, readdir, realpath } from "node:fs/promises";
import path from "node:path";
import { mapBounded } from "./bounded-map.js";
import { isValidChangeName } from "./change-name.js";
import { parseForgeRemote } from "./forge-remote.js";
import { openGit } from "./git-client.js";
import { parseJUnitAssociations } from "./junit-evidence.js";
import { parseSpecRequirements } from "./spec-delta-check.js";

const MAX_DOC_BYTES = 512 * 1024;
const MAX_CHANGES = 400;
const MAX_MATCHES = 30;

interface RequirementSource {
  file: string;
  line: number;
  scenarios: string[];
}

interface RequirementChange extends RequirementSource {
  change: string;
  archived: boolean;
  tests: { scenario: string; classname: string; name: string }[];
  introduction?: { commit: string; request?: string; link?: string };
}

export interface RequirementHistory {
  capability: string;
  requirements: string[];
  source?: RequirementSource;
  changes?: RequirementChange[];
  partial: boolean;
}

function specPath(capability: string): string {
  if (capability.length > 200 || !capability.split("/").every((part) => /^[a-z0-9][a-z0-9._-]*$/iu.test(part))) {
    throw new Error("Choose a canonical capability.");
  }
  return `${capability}/spec.md`;
}

function missing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException).code === "ENOENT";
}

async function safeText(root: string, file: string): Promise<string | undefined> {
  const local = path.join(root, file);
  try {
    if (path.relative(local, await realpath(local)) !== "") throw new Error("The specification points outside its own path.");
    const entry = await lstat(local);
    if (!entry.isFile() || entry.isSymbolicLink()) throw new Error("The specification is not a regular file.");
    const handle = await open(local, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
    try {
      const info = await handle.stat();
      if (!info.isFile() || info.dev !== entry.dev || info.ino !== entry.ino || info.size > MAX_DOC_BYTES) throw new Error("The specification exceeds the reading limit.");
      const buffer = Buffer.alloc(info.size + 1);
      const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
      if (bytesRead > info.size) throw new Error("The specification changed during reading.");
      return buffer.subarray(0, bytesRead).toString("utf8");
    } finally { await handle.close(); }
  } catch (error) {
    if (missing(error)) return undefined;
    throw error;
  }
}

function sourceOf(text: string, file: string, heading: string): RequirementSource | undefined {
  const requirement = parseSpecRequirements(text).find((row) => row.header === heading);
  if (!requirement) return undefined;
  const line = text.split(/\r?\n/u).findIndex((value) => /^###\s+Requirement:\s*(.+?)\s*$/u.exec(value)?.[1] === heading) + 1;
  return { file, line, scenarios: requirement.scenarios.slice(0, 40) };
}

async function names(root: string, folder: string, partial: () => void): Promise<string[]> {
  const local = path.join(root, folder);
  try {
    if (path.relative(local, await realpath(local)) !== "") throw new Error("The change directory is a link.");
    return (await readdir(local, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory() && entry.name !== "archive" && isValidChangeName(entry.name))
      .map((entry) => entry.name).sort().reverse();
  } catch (error) {
    if (!missing(error)) partial();
    return [];
  }
}

export async function readRequirementHistory(root: string, capability: string, requirement?: string): Promise<RequirementHistory> {
  const relative = specPath(capability);
  const localRoot = await realpath(root);
  const file = `openspec/specs/${relative}`;
  const canonical = await safeText(localRoot, file);
  if (canonical === undefined) throw new Error("This canonical specification could not be read.");
  const requirements = [...new Set(parseSpecRequirements(canonical).map((row) => row.header))];
  if (requirement === undefined) return { capability, requirements, partial: false };
  const source = sourceOf(canonical, file, requirement);
  if (source === undefined) throw new Error("Choose a requirement in this canonical specification.");

  let partial = false;
  const noteLimit = () => { partial = true; };
  const active = "openspec/changes";
  const archive = active + "/archive";
  const [unlanded, archived] = await Promise.all([names(localRoot, active, noteLimit), names(localRoot, archive, noteLimit)]);
  const folders = [...unlanded.map((change) => ({ folder: active, change, archived: false })),
    ...archived.map((change) => ({ folder: archive, change, archived: true }))];
  if (folders.length > MAX_CHANGES) noteLimit();
  const matches = await mapBounded(folders.slice(0, MAX_CHANGES), 8, async (entry): Promise<RequirementChange | undefined> => {
    const dir = `${entry.folder}/${entry.change}`;
    const delta = `${dir}/specs/${relative}`;
    try {
      const text = await safeText(localRoot, delta);
      const found = text === undefined ? undefined : sourceOf(text, delta, requirement);
      if (!found) return undefined;
      const tests = await safeText(localRoot, `${dir}/scenario-tests.json`).then((mapping) =>
        parseJUnitAssociations(mapping).scenarios.filter((row) => row.capability === capability && row.requirement === requirement
          && found.scenarios.includes(row.scenario)).flatMap((row) => row.tests.map((test) => ({ scenario: row.scenario, ...test }))),
      ).catch(() => { noteLimit(); return []; });
      if (tests.length > 30) noteLimit();
      return { change: entry.change, archived: entry.archived, ...found, tests: tests.slice(0, 30) };
    } catch {
      noteLimit();
      return undefined;
    }
  });
  const selected = matches.filter((row) => row !== undefined);
  if (selected.length > MAX_MATCHES) noteLimit();
  const git = openGit(localRoot);
  const [origin, shallow] = await Promise.all([
    git.raw(["remote", "get-url", "origin"]).then(parseForgeRemote).catch(() => undefined),
    git.raw(["rev-parse", "--is-shallow-repository"]).then((value) => value.trim()).catch(() => "unknown"),
  ]);
  if (shallow !== "false") noteLimit();
  const changes = await mapBounded(selected.slice(0, MAX_MATCHES), 4, async (row) => {
    if (!row.archived) return row;
    const change = row.change.replace(/^\d{4}-\d{2}-\d{2}-/u, "");
    if (!isValidChangeName(change)) return row;
    const introducedFile = `${active}/${change}/specs/${relative}`;
    const entry = await git.raw(["log", "--first-parent", "--diff-filter=A", "-1", "--format=%H%x09%s", "HEAD", "--", introducedFile])
      .catch(() => { noteLimit(); return ""; });
    const [commit, subject] = entry.trim().split("\t", 2);
    if (!commit || !/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/u.test(commit)) return row;
    const number = /(?:Merge pull request #|\(#)([1-9]\d*)/u.exec(subject ?? "")?.[1];
    const gitea = /^Merge pull request '.+' \(#[1-9]\d*\) from /u.test(subject ?? "");
    const web = origin?.webBase ?? (origin?.host === "github.com" || origin?.host === "gitlab.com" ? `https://${origin.host}` : undefined);
    const repo = origin?.path.split("/").map(encodeURIComponent).join("/");
    const route = gitea && origin?.host !== "github.com" ? "pulls" : !gitea && origin?.host === "github.com" ? "pull" : undefined;
    const link = web && repo && route && number ? `${web}/${repo}/${route}/${number}` : undefined;
    return { ...row, introduction: { commit, ...(number === undefined ? {} : { request: `#${number}` }),
      ...(link === undefined ? {} : { link }) } };
  });
  return { capability, requirements, source, changes, partial };
}
