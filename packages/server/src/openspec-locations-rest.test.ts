import path from "node:path";
import { expect, it, vi } from "vitest";
import { createServer } from "./server.js";

const readLocations = vi.hoisted(() => vi.fn());
vi.mock("@openspec-ui/core", async (actual) => ({
  ...await actual<typeof import("@openspec-ui/core")>(),
  readOpenSpecLocations: readLocations,
}));

it("returns the active planning checkout only for an authorized workspace request", async () => {
  const cwd = process.cwd();
  const server = createServer({
    workspaceRoot: cwd, host: "127.0.0.1", port: 0, runners: new Map(), accessToken: "locations-fixture",
  });
  const locations = {
    planning: { kind: "dedicated", path: "/planning/bound", store: "contracts" },
    stores: [{ id: "contracts", root: "/planning/registered" }],
    worksets: [],
    issues: [],
  };
  readLocations.mockResolvedValueOnce(locations);
  try {
    const address = await server.listen();
    const post = (directory: string, token = "locations-fixture") =>
      fetch(`http://127.0.0.1:${address.port}/api/openspec-locations`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-openspec-ui-token": token },
        body: JSON.stringify({ cwd: directory }),
      });
    expect((await post(cwd, "wrong")).status).toBe(401);
    expect((await post(path.resolve(cwd, "..", "locations-outside-workspace"))).status).toBe(403);
    expect(readLocations).not.toHaveBeenCalled();

    const response = await post(cwd);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(locations);
    expect(readLocations).toHaveBeenCalledWith({ cwd });
  } finally {
    await server.close();
  }
}, 15000);
