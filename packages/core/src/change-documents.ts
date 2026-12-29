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
    const specs: { capability: string; text: string }[] = [];
    let remainingEntries = 100;
    async function visit(capability: string): Promise<void> {
      const folder = path.join(directory, "specs", capability);
      const info = await lstat(folder).catch((error: NodeJS.ErrnoException) => {
        if (error.code !== "ENOENT" || capability) throw error;
        return undefined;
      });
      if (!info) return;
      if (!info.isDirectory()) throw new Error("Unsafe delta directory");
      const entries = await readdir(folder, { withFileTypes: true });
      remainingEntries -= entries.length;
      if (remainingEntries < 0) throw new Error("Too many entries");
      for (const entry of entries) {
        if (entry.isDirectory() && /^[a-z0-9][a-z0-9-]*$/u.test(entry.name)) {
          await visit(capability ? `${capability}/${entry.name}` : entry.name);
        } else if (entry.isFile() && entry.name === "spec.md" && capability) {
          const text = await read(`specs/${capability}/spec.md`);
          if (text === undefined) throw new Error("Missing delta");
          specs.push({ capability, text });
        } else if (!entry.isFile()) throw new Error("Invalid capability");
      }
    }
    await visit("");
    return specs;
  }
  return { read, deltas };
}
