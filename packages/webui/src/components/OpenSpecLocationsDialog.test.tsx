import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { OpenSpecLocationsDialog } from "./OpenSpecLocationsDialog.js";

it("distinguishes the dedicated planning checkout from the registered Store", async () => {
  const request = vi.fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({
      planning: { kind: "dedicated", path: "/team/dedicated", store: "contracts" },
      stores: [{ id: "contracts", root: "/team/contracts" }],
      worksets: [{ name: "release", members: [{ name: "api", path: "/team/api" }] }],
      issues: [],
    }))
    .mockResolvedValueOnce(Response.json({
      root: { path: "/team/dedicated", source: "declared" },
      specs: [{ id: "checkout", requirementCount: 3 }],
    }));
  render(<OpenSpecLocationsDialog request={request} cwd="/team/web" onClose={() => undefined} />);

  expect(await screen.findByText("/team/api")).toBeVisible();
  expect(screen.getByText("Dedicated Store checkout (contracts)")).toBeVisible();
  expect(screen.getByText("/team/dedicated")).toBeVisible();
  expect(screen.getByText("/team/contracts")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "contracts" }));
  expect(await screen.findByText("checkout (3 requirements)")).toBeVisible();
  expect(screen.getAllByText("/team/dedicated")).toHaveLength(2);
  expect(request).toHaveBeenLastCalledWith("/api/openspec-locations", expect.objectContaining({
    body: JSON.stringify({ cwd: "/team/web", store: "contracts" }),
  }));
});

it("shows a binding diagnosis while keeping the registered catalog available", async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValueOnce(Response.json({
    planning: { kind: "unavailable", message: "This project needs its own checkout of 'contracts'." },
    stores: [{ id: "contracts", root: "/team/contracts" }],
    worksets: [],
    issues: [],
  }));
  render(<OpenSpecLocationsDialog request={request} cwd="/team/web" onClose={() => undefined} />);

  expect(await screen.findByText("This project needs its own checkout of 'contracts'.")).toHaveAttribute("role", "status");
  expect(screen.getByRole("button", { name: "contracts" })).toBeVisible();
});
