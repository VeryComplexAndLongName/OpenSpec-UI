import { useEffect, useState } from "react";
import { say } from "@openspec-ui/core/browser";
import type { PrReviewReport } from "@openspec-ui/core";
import { PrReview } from "./ChangeActionDialog.js";

export type ReviewReadingKind = "linked-pr" | "release";

export function ReviewReadingDialog({ kind, cwd, request, onClose }: {
  kind: ReviewReadingKind;
  cwd: string;
  request: (url: string, init: RequestInit) => Promise<Response>;
  onClose: () => void;
}): JSX.Element {
  const linked = kind === "linked-pr";
  const title = linked ? "Open PR Review Link" : "Compare Releases";
  const [url, setUrl] = useState("");
  const [base, setBase] = useState("");
  const [target, setTarget] = useState("");
  const [tags, setTags] = useState<string[]>();
  const [loading, setLoading] = useState(!linked);
  const [error, setError] = useState("");
  const [report, setReport] = useState<PrReviewReport>();
  const [copyStatus, setCopyStatus] = useState("");

  useEffect(() => {
    if (linked) return;
    const controller = new AbortController();
    void read({ kind: "tags", cwd }, request, controller.signal).then((reply) => {
      if (!controller.signal.aborted) setTags(reply.tags ?? []);
    }).catch((problem: unknown) => {
      if (!controller.signal.aborted) setError(problem instanceof Error ? problem.message : fallback);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [linked, cwd, request]);

  async function submit() {
    setLoading(true);
    setError("");
    setReport(undefined);
    setCopyStatus("");
    try {
      const reply = await read(linked ? { kind, url } : { kind, cwd, base, target }, request);
      if (!reply.report) throw new Error(fallback);
      setReport(reply.report);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : fallback);
    } finally {
      setLoading(false);
    }
  }

  async function copy(summary: string) {
    try {
      await navigator.clipboard.writeText(summary);
      setCopyStatus(say(linked ? "OSW-CHG-008" : "OSW-GIT-084").text);
    } catch {
      setCopyStatus(say(linked ? "OSW-CHG-009" : "OSW-GIT-086").text);
    }
  }

  return <section className="openspec-shell-panel openspec-change-action" role="dialog" aria-modal="true"
    aria-label={title} tabIndex={-1}>
    <h3>{title}</h3>
    <form className="openspec-change-action-form" onSubmit={(event) => {
      event.preventDefault();
      void submit();
    }}>
      {linked ? <label>Public GitHub pull request URL
        <input type="url" required maxLength={2000} value={url} onChange={(event) => setUrl(event.target.value)} />
      </label> : tags && tags.length > 0 && <>
        <label>Base release tag
          <select required value={base} onChange={(event) => setBase(event.target.value)}>
            <option value="">Select a tag</option>
            {tags.map((tag) => <option key={tag}>{tag}</option>)}
          </select>
        </label>
        <label>Target release tag
          <select required value={target} onChange={(event) => setTarget(event.target.value)}>
            <option value="">Select a tag</option>
            {tags.map((tag) => <option key={tag}>{tag}</option>)}
          </select>
        </label>
      </>}
      {(linked || Boolean(tags?.length)) && <button className="button primary" type="submit"
        disabled={loading || (linked ? !url.trim() : !base || !target)}>{title}</button>}
    </form>
    {loading && <p role="status">Reading review evidence...</p>}
    {error && <p role="alert">{error}</p>}
    {tags?.length === 0 && <p role="status">{say("OSW-GIT-087").text}</p>}
    {report && <PrReview review={report} onCopy={copy} copyStatus={copyStatus}
      copyTitle={linked ? "Copy PR summary" : "Copy Release Summary"} />}
    <button className="button" type="button" onClick={onClose}>Close</button>
  </section>;
}

const fallback = "The review reading is unavailable.";

async function read(payload: object, request: (url: string, init: RequestInit) => Promise<Response>, signal?: AbortSignal) {
  const response = await request("/api/review-reading", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload), signal,
  });
  const reply = await response.json() as { tags?: string[]; report?: PrReviewReport; error?: string };
  if (!response.ok) throw new Error(reply.error ?? fallback);
  return reply;
}
