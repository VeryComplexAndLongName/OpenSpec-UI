import { createHash } from "node:crypto";
import { z } from "zod";
import { reviewCommentMarker, type ReviewComments } from "./review-comments.js";

const head = z.string().regex(/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/u);
export const shareFindingsRequest = z.discriminatedUnion("mode", [
  z.strictObject({ mode: z.literal("preview"), head }),
  z.strictObject({ mode: z.literal("publish"), head, revision: z.string().regex(/^[a-f0-9]{64}$/u) }),
]);
export type ShareFindingsRequest = z.infer<typeof shareFindingsRequest>;

export interface FindingsCommentPreview {
  destination: string;
  author: string;
  body: string;
  revision: string;
  updatesExisting: boolean;
}

const sharing = new Set<string>();

export async function shareFindingsComment(
  request: ShareFindingsRequest,
  comments: ReviewComments,
  number: number,
  findings: { change: string; lines: string[]; revision: string },
  verify: () => Promise<void>,
): Promise<{ preview: FindingsCommentPreview } | { destination: string }> {
  const destination = comments.destination(number);
  const body = [reviewCommentMarker(findings.change), "", `Reviewed commit: \`${request.head}\``, ...findings.lines].join("\n");
  if (Buffer.byteLength(body, "utf8") > 12_000) {
    throw new Error("The findings exceed the comment size limit.");
  }
  const key = destination + ":" + findings.change;
  const publishing = request.mode === "publish";
  if (publishing) {
    if (sharing.has(key)) throw new Error("A findings comment is already being published for this request.");
    sharing.add(key);
  }
  try {
    const current = await comments.current(number, findings.change);
    const revision = createHash("sha256").update(JSON.stringify([destination, body, findings.revision, current])).digest("hex");
    if (request.mode === "preview") return { preview: {
      destination, body, author: current.author.name, revision, updatesExisting: current.comment !== undefined,
    } };
    if (request.revision !== revision) throw new Error("The findings, destination or previous comment changed. Open a fresh preview.");
    await verify();
    await comments.write(number, current, body);
    return { destination };
  } finally {
    if (publishing) sharing.delete(key);
  }
}
