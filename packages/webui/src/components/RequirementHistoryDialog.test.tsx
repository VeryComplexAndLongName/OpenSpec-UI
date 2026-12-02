import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { RequirementHistoryDialog } from "./RequirementHistoryDialog.js";

it("loads an exact requirement from the selected canonical capability", async () => {
  const request = vi.fn<(url: string, init: RequestInit) => Promise<Response>>()
    .mockResolvedValueOnce(Response.json({ capability: "auth", requirements: ["Session expires"], partial: false }))
    .mockResolvedValueOnce(Response.json({ capability: "auth", requirements: ["Session expires"], partial: true,
      source: { file: "openspec/specs/auth/spec.md", line: 9, scenarios: ["Expired session"] },
      changes: [{ archived: true, change: "2026-12-02-session", file: "delta.md", line: 2, scenarios: ["Expired session"],
        tests: [{ scenario: "Expired session", classname: "SessionTests", name: "expired session" }],
        introduction: { commit: "a".repeat(40), request: "#12", link: "https://example.invalid/pr/12" },
      }],
    }));
  render(<RequirementHistoryDialog cwd="/workspace" capability="auth" request={request} onClose={() => undefined} />);
  fireEvent.change(await screen.findByLabelText("Requirement"), { target: { value: "Session expires" } });
  await waitFor(() => expect(request).toHaveBeenLastCalledWith("/api/requirement-history",
    expect.objectContaining({ body: JSON.stringify({ cwd: "/workspace", capability: "auth", requirement: "Session expires" }) })));
  expect(await screen.findByText("openspec/specs/auth/spec.md:9")).toBeInTheDocument();
  expect(screen.getByText("2026-12-02-session (archived)")).toBeInTheDocument();
  expect(screen.getByText("Some history could not be inspected within the available checkout and reading limits.")).toBeInTheDocument();
});
