import type { IncomingMessage, ServerResponse } from "node:http";
import { compareReleaseRequirements, listReleaseTags, readLinkedPrReview } from "@openspec-ui/core";
import { authorizeCwd, readJsonBody, sendBodyError, sendJson, type RestRequestPolicy } from "./rest.js";

const readers = { compareReleaseRequirements, listReleaseTags, readLinkedPrReview };

export async function handleReviewReadingRequest(req: IncomingMessage, res: ServerResponse, policy: RestRequestPolicy,
  source = readers): Promise<void> {
  let parsed: unknown;
  try {
    parsed = await readJsonBody(req, Math.min(8192, policy.maxPayloadBytes));
  } catch (error) {
    sendBodyError(res, error);
    return;
  }
  if (typeof parsed !== "object" || parsed === null) {
    sendJson(res, 400, { error: "Review reading needs a request object." });
    return;
  }
  const input = parsed as Record<string, unknown>;
  try {
    if (input.kind === "linked-pr" && typeof input.url === "string") {
      sendJson(res, 200, { report: await source.readLinkedPrReview(input.url) });
      return;
    }
    if ((input.kind === "tags" || input.kind === "release") && typeof input.cwd === "string" && input.cwd.length > 0) {
      if (!authorizeCwd(res, policy, input.cwd)) return;
      if (input.kind === "tags") {
        sendJson(res, 200, { tags: await source.listReleaseTags(input.cwd) });
        return;
      }
      if (typeof input.base === "string" && typeof input.target === "string") {
        sendJson(res, 200, { report: await source.compareReleaseRequirements(input.cwd, input.base, input.target) });
        return;
      }
    }
    sendJson(res, 400, { error: "Choose a public PR URL or two local release tags." });
  } catch (error) {
    sendJson(res, 422, { error: error instanceof Error ? error.message : "The review reading is unavailable." });
  }
}
