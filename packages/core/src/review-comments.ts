import { z } from "zod";

const id = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const account = z.object({ id, username: z.string().optional(), login: z.string().optional() });
const markerPrefix = "<!-- openspec-workbench review findings ";
const pageSize = 50;
const maxPages = 4;

export interface ReviewCommentVersion {
  author: { id: number; name: string };
  comment?: { id: number; body: string };
}

export interface ReviewComments {
  destination(number: number): string;
  current(number: number, change: string): Promise<ReviewCommentVersion>;
  write(number: number, version: ReviewCommentVersion, body: string): Promise<void>;
}

type Call = (method: "GET" | "POST" | "PATCH" | "PUT", route: string, body?: string) => Promise<unknown>;

export function reviewCommentMarker(change: string): string {
  return markerPrefix + change + " -->";
}

export function createReviewComments(
  kind: "Gitea" | "GitHub" | "GitLab",
  endpoints: { repo: string; user: string; web: string },
  request: Call,
): ReviewComments {
  const gitlab = kind === "GitLab";
  const collection = (number: number) => gitlab ? `${endpoints.repo}/merge_requests/${number}/notes`
    : `${endpoints.repo}/issues/${number}/comments`;
  const editRoute = (number: number, comment: number) => gitlab ? `${collection(number)}/${comment}`
    : `${endpoints.repo}/issues/comments/${comment}`;
  const authorIdentity = z.object({ id }).nullish();
  const comment = z.object({ id, body: z.string(), author: authorIdentity, user: authorIdentity });
  const listing = z.array(z.object({ body: z.string().nullish() })).max(pageSize);

  return {
    destination(raw) {
      const number = id.parse(raw);
      const suffix = gitlab ? "-/merge_requests" : kind === "GitHub" ? "pull" : "pulls";
      return `${endpoints.web}/${suffix}/${number}`;
    },
    async current(raw, change) {
      const number = id.parse(raw);
      const identity = account.parse(await request("GET", endpoints.user));
      const name = identity.login ?? identity.username;
      if (!name?.trim()) throw new Error("The forge did not identify the author of the review comment.");
      const marker = reviewCommentMarker(change);
      const matching: NonNullable<ReviewCommentVersion["comment"]>[] = [];
      for (let page = 1; page <= maxPages; page += 1) {
        const limit = kind === "Gitea" ? "limit" : "per_page";
        const response = await request("GET", `${collection(number)}?${limit}=${pageSize}&page=${page}`);
        const entries = listing.parse(response);
        for (let i = 0; i < entries.length; i += 1) {
          if (entries[i]?.body?.split("\n", 1)[0]?.trimEnd() !== marker) continue;
          const item = comment.parse((response as unknown[])[i]);
          const author = gitlab ? item.author : item.user;
          if (!author) throw new Error("The forge did not identify the author of an existing Workbench comment.");
          if (author.id === identity.id) matching.push({ id: item.id, body: item.body });
        }
        if (entries.length < pageSize) {
          if (matching.length > 1) throw new Error("More than one of your Workbench findings comments exists on this request.");
          return { author: { id: identity.id, name }, ...(matching[0] ? { comment: matching[0] } : {}) };
        }
      }
      throw new Error("The forge comment list exceeds the review limit. Workbench cannot safely identify your previous comment.");
    },
    async write(raw, version, body) {
      const number = id.parse(raw);
      if (version.comment?.body === body) return;
      const response = version.comment === undefined
        ? await request("POST", collection(number), body)
        : await request(gitlab ? "PUT" : "PATCH", editRoute(number, id.parse(version.comment.id)), body);
      const item = comment.parse(response);
      const author = gitlab ? item.author : item.user;
      if (author?.id !== version.author.id || item.body !== body
          || (version.comment !== undefined && item.id !== version.comment.id)) {
        throw new Error("The forge did not confirm the expected findings comment. Preview again before retrying.");
      }
    },
  };
}
