import { z } from "zod";
import type { SimpleGit } from "simple-git";
import type { WorkbenchCheckpoint } from "./checkpoint.js";
import { openGit } from "./git-client.js";

const MAX_BYTES = 64 * 1024;
const declaration = z.strictObject({ paths: z.array(z.string().min(1).max(500).refine((value) => {
  if (/[\\:*?[\]{}\p{Cc}\p{Zl}\p{Zp}]/u.test(value)) return false;
  const parts = value.replace(/\/$/u, "").split("/");
  return parts.every((part) => part !== "" && part !== "." && part !== "..");
})).max(256).refine((paths) => new Set(paths).size === paths.length) });

export function parseScope(current: string): string[] | undefined {
  if (Buffer.byteLength(current, "utf8") > MAX_BYTES) return undefined;
  try {
    return declaration.parse(JSON.parse(current)).paths;
  } catch {
    return undefined;
  }
}

export function scopeMatches(allowed: string, file: string): boolean {
  return allowed.endsWith("/") ? file.startsWith(allowed) : file === allowed;
}

function outsideScope(change: string, paths: readonly string[], changed: readonly string[]): string[] {
  const own = `openspec/changes/${change}/`;
  return [...new Set(changed)].filter((file) => !file.startsWith(own)
    && !paths.some((allowed) => scopeMatches(allowed, file)));
}

export function scopeLiteral(value: string): string {
  const safe = value.replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, " ");
  const fence = "`".repeat(Math.max(0, ...(safe.match(/`+/gu) ?? []).map((one) => one.length)) + 1);
  return `${fence} ${safe} ${fence}`;
}

/** Scope is reviewed data, not permission to write or proof of coverage. */
export function scopeSummary(change: string, current: string | undefined, previous: string | undefined, changed: readonly string[] | undefined): string[] {
  const lines = ["", "### Declared change scope", "",
    "- Advisory comparison of committed paths only; this does not enforce permissions or establish requirement completion."];
  if (current === undefined) return [...lines, "- No readable committed change-scope.json beside the proposal. Declared scope is unknown."];
  const paths = parseScope(current);
  if (!paths) return [...lines, "- change-scope.json is invalid or exceeds its limits. Declared scope is unknown."];
  lines.push("- Using the declaration at the reviewed head, plus this change's own planning directory.");
  if (current !== previous) lines.push("- The declaration is new, changed or unreadable at the comparison base. Review its diff before treating these paths as agreed scope.");
  if (changed === undefined) return [...lines, "- The committed comparison is unavailable. Outside-scope paths could not be determined."];
  const outside = outsideScope(change, paths, changed);
  lines.push(`- Outside declared scope: ${outside.length} path${outside.length === 1 ? "" : "s"} in this comparison (both sides of renames are considered).`);
  lines.push(...outside.slice(0, 30).map((file) => `  - ${scopeLiteral(file)}`));
  if (outside.length > 30) lines.push(`  - ${outside.length - 30} more outside paths.`);
  return lines;
}

async function committedDeclaration(git: SimpleGit, commit: string, change: string): Promise<string | undefined> {
  const object = `${commit}:openspec/changes/${change}/change-scope.json`;
  try {
    const size = Number((await git.raw(["cat-file", "-s", object])).trim());
    // Preserve an invalid outcome without reading an oversized blob into memory.
    if (!Number.isSafeInteger(size) || size < 0 || size > MAX_BYTES) return "!oversized declaration";
    return await git.raw(["show", object]);
  } catch { return undefined; }
}

export async function readApplyScope(cwd: string, change: string): Promise<string | undefined> {
  try {
    const git = openGit(cwd);
    const head = (await git.raw(["rev-parse", "--verify", "HEAD"])).trim();
    return await committedDeclaration(git, head, change);
  } catch {
    return undefined;
  }
}

export function applyScopeMessage(change: string, declared: string | undefined, checkpoint: WorkbenchCheckpoint | undefined): string | undefined {
  if (declared === undefined) return undefined;
  const paths = parseScope(declared);
  if (!paths) return "Apply scope check unavailable: committed change-scope.json is invalid or exceeds its limits.";
  if (!checkpoint?.delta) return "Apply scope check unavailable: the before and after worktree checkpoint could not be read.";
  const skipped = new Set(checkpoint.coverage.skippedFiles);
  const changed = checkpoint.delta.map((entry) => entry.path).filter((file) => !skipped.has(file));
  const outside = outsideScope(change, paths, changed);
  const visible = outside.slice(0, 30).map((file) => {
    const displayed = file.length > 300 ? file.slice(0, 300) + "..." : file;
    return JSON.stringify(displayed.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " "));
  });
  if (outside.length > visible.length) visible.push(`${outside.length - visible.length} more`);
  const details = visible.length === 0 ? "" : ` (${visible.join(", ")})`;
  const skippedNote = skipped.size === 0 ? "" : ` The checkpoint skipped ${skipped.size} path(s).`;
  return `Apply scope check: ${outside.length} observed path(s) outside declared scope${details}. `
    + "Advisory comparison of captured file contents only. Ignored and excluded paths, symlinks, and mode-only changes are outside coverage."
    + skippedNote;
}

export async function readScopeSummary(git: SimpleGit, change: string, head: string | undefined, base: string | undefined): Promise<string[]> {
  if (head === undefined) return scopeSummary(change, undefined, undefined, undefined);
  const [current, previous, names] = await Promise.all([
    committedDeclaration(git, head, change),
    base === undefined ? undefined : committedDeclaration(git, base, change),
    base === undefined ? undefined : git.raw(["diff", "--no-ext-diff", "--no-textconv", "--no-renames", "--name-only", "-z", base, head, "--"]).catch(() => undefined),
  ]);
  return scopeSummary(change, current, previous, names?.split("\0").filter(Boolean));
}
