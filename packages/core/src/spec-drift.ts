import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { changeDocuments } from "./change-documents.js";
import { parseScope, scopeLiteral, scopeMatches } from "./change-scope.js";
import { openGit } from "./git-client.js";
import { say } from "./message-register.js";
import { extractDeltaSection, parseSpecRequirements } from "./spec-delta-check.js";

const exec = promisify(execFile);
const sha = /^[a-f0-9]{40}(?:[a-f0-9]{24})?$/u;
const plan = /^(openspec\/changes\/(?:archive\/)?[a-z0-9][a-z0-9-]*)\/(change-scope\.json|specs\/[a-z0-9/-]+\/spec\.md)$/u;

interface Declaration {
  directory: string;
  paths: string[];
  requirements: string[];
}

function requirements(capability: string, text: string) {
  return (["ADDED", "MODIFIED"] as const).flatMap((op) =>
    parseSpecRequirements(extractDeltaSection(text, op) ?? "").map(({ header }) => `${capability} / ${header}`));
}

function locations(patch: string) {
  const found = new Map<string, string>();
  let file = "";
  let deleted = false;
  for (const line of patch.split("\n")) {
    if (line.startsWith("diff --git ")) {
      file = "";
      deleted = false;
    } else if (line.startsWith("--- a/")) {
      file = line.slice(6).replace(/\t$/u, "");
    } else if (line.startsWith("+++ b/")) {
      file = line.slice(6).replace(/\t$/u, "");
    } else if (line === "+++ /dev/null") {
      deleted = true;
    } else if (file && !file.startsWith("openspec/") && !found.has(file)) {
      const match = /^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/u.exec(line);
      if (match) {
        const before = deleted || match[2] === "0" || /\+\d+,0 @@/u.test(line);
        found.set(file, `${file}:${before ? match[1] : match[2]}${before ? " (old line)" : ""}`);
      }
    }
  }
  return found;
}

async function declarations(root: string, head: string, change: string, local: boolean, files: string[]) {
  const git = openGit(root);
  const own = `openspec/changes/${change}`;
  const tree = await git.raw(["ls-tree", "-r", "--long", "-z", head, "--", "openspec/changes"]);
  const entries = tree.split("\0").flatMap((line) => {
    const row = /^100(?:644|755) blob [a-f0-9]+ +([0-9]+)\t(.+)$/u.exec(line);
    const match = row && plan.exec(row[2]!);
    return match && !(local && match[1] === own)
      ? [{ directory: match[1]!, file: match[2]!, size: Number(row[1]) }] : [];
  });
  const result: Declaration[] = [];
  let incomplete = false;
  if (local) {
    const docs = await changeDocuments(root, change);
    const declaration = await docs.read("change-scope.json");
    const paths = parseScope(declaration ?? "");
    if (declaration !== undefined && !paths) incomplete = true;
    if (paths?.some((path) => files.some((file) => scopeMatches(path, file)))) {
      result.push({ directory: own, paths, requirements: (await docs.deltas()).flatMap(({ capability, text }) => requirements(capability, text)) });
    }
  }
  let remaining = 2 * 1024 * 1024;
  for (const entry of entries.filter((row) => row.file === "change-scope.json")) {
    if (entry.size > 64 * 1024 || remaining < entry.size) { incomplete = true; continue; }
    remaining -= entry.size;
    const paths = parseScope(await git.raw(["show", `${head}:${entry.directory}/${entry.file}`]));
    if (!paths) { incomplete = true; continue; }
    if (!paths.some((path) => files.some((file) => scopeMatches(path, file)))) continue;
    const names: string[] = [];
    for (const delta of entries.filter((row) => row.directory === entry.directory && row.file.startsWith("specs/"))) {
      if (remaining < delta.size) { incomplete = true; continue; }
      remaining -= delta.size;
      const text = await git.raw(["show", `${head}:${delta.directory}/${delta.file}`]);
      names.push(...requirements(delta.file.slice(6, -8), text));
    }
    result.push({ directory: entry.directory, paths, requirements: names });
  }
  return { result, incomplete };
}

export async function readSpecDrift(root: string, change: string, commit?: string): Promise<string> {
  try {
    const git = openGit(root);
    const local = commit === undefined;
    const head = local ? await git.revparse(["HEAD"]) : commit;
    if (typeof head !== "string" || !sha.test(head)) throw new Error("Invalid revision");
    const parents = (await git.raw(["rev-list", "--parents", "-n", "1", head])).trim().split(" ");
    if (parents[0] !== head || (!local && parents.length !== 2)) throw new Error("Invalid parent");
    const revisions = local ? [head] : [parents[1]!, head];
    const args = ["diff", "--no-ext-diff", "--no-textconv", "--no-color", "--no-renames", "--unified=0",
      "--src-prefix=a/", "--dst-prefix=b/", ...revisions, "--"];
    const { stdout } = await exec("git", args, { cwd: root, maxBuffer: 2 * 1024 * 1024 });
    const files = locations(stdout);
    const { result, incomplete } = await declarations(root, head, change, local, [...files.keys()]);
    const lines = [
      `### Possible specification drift: ${local ? "working tree against" : "commit"} ${head}`,
      "",
      "Candidates come from declared paths and delta headings. Verify the behavior before editing the spec.",
      "Only the first text hunk per tracked file is shown. Untracked files, binary data and planning files are excluded.",
    ];
    if (incomplete || /^(?:---|\+\+\+) "/mu.test(stdout)) lines.push("Some inputs could not be inspected.");
    if (!files.size) lines.push("No eligible changed lines found.");
    let count = 0;
    const unmatched: string[] = [];
    for (const [file, location] of files) {
      const previous = count;
      for (const item of result) {
        const scope = item.paths.find((path) => scopeMatches(path, file));
        if (!scope) continue;
        for (const name of item.requirements) {
          if (++count > 50) return [...lines, "Showing the first 50 candidates."].join("\n");
          lines.push(`- ${scopeLiteral(location)} - ${scopeLiteral(name)}`,
            `  - ${scopeLiteral(item.directory)} declared ${scopeLiteral(scope)}`);
        }
      }
      if (count === previous) unmatched.push(location);
    }
    if (!count) lines.push("No matching requirements found. Check the change scopes before drawing a conclusion.");
    if (unmatched.length > 0) {
      lines.push("", `Unmatched files: ${unmatched.length}`, ...unmatched.slice(0, 30).map((location) => `- ${scopeLiteral(location)}`));
      if (unmatched.length > 30) lines.push("Showing the first 30 unmatched files.");
    }
    return lines.join("\n");
  } catch {
    throw new Error(say("OSW-CHG-043").text);
  }
}
