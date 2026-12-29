import { lstat, readFile, readdir, realpath } from "node:fs/promises";
import path from "node:path";
import { assertValidChangeName } from "./change-name.js";

export async function changeDocuments(root: string, change: string) {
  assertValidChangeName(change);
  const directory = path.join(await realpath(root), "openspec", "changes", change);
  if (path.relative(directory, await realpath(directory)) !== "") throw new Error("Outside change");
  let remaining = 1024 * 1024;
  async function read(relative: string): Promise<string | undefined> {
    const file = path.join(directory, relative);
    const info = await lstat(file).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
      return undefined;
    });
    if (!info) return undefined;
    if (!info.isFile() || info.size > remaining || path.relative(file, await realpath(file)) !== "") {
      throw new Error("Unsafe or oversized document");
    }
    remaining -= info.size;
    return readFile(file, "utf8");
  }
  async function deltas() {
    const folder = path.join(directory, "specs");
    const entries = await readdir(folder, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
      if (error.code !== "ENOENT") throw error;
      return [];
    });
    if (entries.length > 100) throw new Error("Too many entries");
    const specs: { capability: string; text: string }[] = [];
    for (const entry of entries) {
      if (entry.isFile()) continue;
      if (!entry.isDirectory() || !/^[a-z0-9][a-z0-9-]*$/u.test(entry.name)) throw new Error("Invalid capability");
      const text = await read(`specs/${entry.name}/spec.md`);
      if (text === undefined) throw new Error("Missing delta");
      specs.push({ capability: entry.name, text });
    }
    return specs;
  }
  return { read, deltas };
}
