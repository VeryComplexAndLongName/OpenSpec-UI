import { describe, expect, it, vi } from "vitest";
import { createReviewComments, reviewCommentMarker, type ReviewCommentVersion } from "./review-comments.js";
import { shareFindingsComment } from "./review-findings-share.js";

const change = "login";
const body = reviewCommentMarker(change) + "\n\nFinding.";
const author = { id: 2, name: "reviewer" };
const commit = "a".repeat(40);
const destination = "https://example.test/team/project/pulls/7";

describe("Workbench findings comments", () => {
  it.each([
    { kind: "GitHub", collection: "/issues/7/comments", comment: "/issues/comments/11", method: "PATCH", field: "user", suffix: "/pull/7" },
    { kind: "Gitea", collection: "/issues/7/comments", comment: "/issues/comments/11", method: "PATCH", field: "user", suffix: "/pulls/7" },
    { kind: "GitLab", collection: "/merge_requests/7/notes", comment: "/merge_requests/7/notes/11", method: "PUT", field: "author", suffix: "/-/merge_requests/7" },
  ] as const)("writes only the authenticated author's $kind comment", async ({ kind, collection, comment, method, field, suffix }) => {
    const own = { id: 11, [field]: { id: author.id }, body };
    const other = { ...own, id: 10, [field]: { id: 3 } };
    const edited = body + "\nUpdated.";
    const request = vi.fn().mockResolvedValueOnce({ id: author.id, login: author.name })
      .mockResolvedValueOnce([other, own])
      .mockResolvedValueOnce({ ...own, body: edited });
    const comments = createReviewComments(kind, { user: "/user", repo: "/repo", web: "https://example.test/team/project" }, request);
    const version = await comments.current(7, change);
    expect(comments.destination(7)).toBe("https://example.test/team/project" + suffix);
    expect(request.mock.calls[1]?.[1]).toMatch(new RegExp("^/repo" + collection + "\\?(?:per_page|limit)=50&page=1$"));
    expect(version).toEqual({ author, comment: { id: 11, body } });
    await comments.write(7, version, body);
    expect(request).toHaveBeenCalledTimes(2);
    await comments.write(7, version, edited);
    expect(request).toHaveBeenLastCalledWith(method, "/repo" + comment, edited);
  });

  it("posts once when a complete listing has no owned comment", async () => {
    const other = { id: 9, user: { id: 3 }, body };
    const request = vi.fn().mockResolvedValueOnce({ id: author.id, username: author.name })
      .mockResolvedValueOnce([...Array.from({ length: 49 }, () => ({ body: "another comment" })), other])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce({ id: 12, user: { id: author.id }, body });
    const comments = createReviewComments("Gitea", { user: "/user", repo: "/repo", web: "https://example.test/team/project" }, request);
    const current = await comments.current(7, change);
    expect(current).toEqual({ author });
    expect(request).toHaveBeenNthCalledWith(3, "GET", "/repo/issues/7/comments?limit=50&page=2");
    await comments.write(7, current, body);
    expect(request).toHaveBeenLastCalledWith("POST", "/repo/issues/7/comments", body);
  });

  it("refuses multiple owned comments or a truncated listing", async () => {
    const request = vi.fn().mockResolvedValueOnce({ id: author.id, username: author.name })
      .mockResolvedValueOnce([11, 12].map((id) => ({ id, user: { id: author.id }, body })));
    const comments = createReviewComments("Gitea", { user: "/user", repo: "/repo", web: "https://example.test/team/project" }, request);
    await expect(comments.current(7, change)).rejects.toThrow("More than one");
    request.mockReset().mockResolvedValueOnce({ id: author.id, username: author.name })
      .mockResolvedValue(Array.from({ length: 50 }, () => ({ body: "another comment" })));
    await expect(comments.current(7, change)).rejects.toThrow("exceeds the review limit");
    expect(request).toHaveBeenCalledTimes(5);
  });

  it("pins confirmation to the author, destination, ledger and previous comment", async () => {
    const version: ReviewCommentVersion = { author };
    const write = vi.fn().mockResolvedValue(undefined);
    const comments = { destination: vi.fn().mockReturnValue(destination), current: vi.fn().mockResolvedValue(version), write };
    const findings = { change, lines: ["", "### Review findings", "- open: check expiry"], revision: "ledger" };
    const verify = vi.fn().mockResolvedValue(undefined);
    const result = await shareFindingsComment({ mode: "preview", head: commit }, comments, 7, findings, verify);
    if (!("preview" in result)) throw new Error("Expected a comment preview");
    const { preview } = result;
    expect(preview).toMatchObject({ author: author.name, destination, updatesExisting: false });
    expect(preview.body).toContain(commit);
    expect(preview.body).toContain("check expiry");
    expect(write).not.toHaveBeenCalled();
    const publish = (next = findings) => shareFindingsComment({ mode: "publish", head: commit, revision: preview.revision }, comments, 7, next, verify);
    await expect(publish({ ...findings, revision: "other ledger" })).rejects.toThrow("changed");
    comments.destination.mockReturnValueOnce(destination + "0");
    await expect(publish()).rejects.toThrow("changed");
    comments.current.mockResolvedValueOnce({ author: { id: 3, name: "other" } });
    await expect(publish()).rejects.toThrow("changed");
    comments.current.mockResolvedValueOnce({ author, comment: { id: 11, body } });
    await expect(publish()).rejects.toThrow("changed");
    verify.mockRejectedValueOnce(new Error("head moved"));
    await expect(publish()).rejects.toThrow("head moved");
    expect(write).not.toHaveBeenCalled();
    await expect(publish()).resolves.toEqual({ destination });
    expect(write).toHaveBeenCalledOnce();
    expect(write).toHaveBeenCalledWith(7, version, preview.body);
  });
});
