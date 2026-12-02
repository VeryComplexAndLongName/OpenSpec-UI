import { useEffect, useState } from "react";
import type { RequirementHistory } from "@openspec-ui/core";

export function RequirementHistoryDialog({ cwd, capability, request, onClose }: {
  cwd: string;
  capability: string;
  request: (url: string, init: RequestInit) => Promise<Response>;
  onClose: () => void;
}): JSX.Element {
  const [selected, setSelected] = useState("");
  const [requirements, setRequirements] = useState<string[]>([]);
  const [history, setHistory] = useState<RequirementHistory>();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      const response = await request("/api/requirement-history", {
        method: "POST", headers: { "content-type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({ cwd, capability, ...(selected ? { requirement: selected } : {}) }),
      });
      const reply = await response.json() as RequirementHistory & { error?: string };
      if (!response.ok) throw new Error(reply.error ?? "The requirement history could not be read.");
      if (controller.signal.aborted) return;
      setRequirements(reply.requirements);
      setHistory(reply);
      setLoading(false);
    }
    void read().catch((problem: unknown) => {
      if (controller.signal.aborted) return;
      setError(problem instanceof Error ? problem.message : "The requirement history could not be read.");
      setLoading(false);
    });
    return () => controller.abort();
  }, [request, cwd, capability, selected]);

  return <section className="openspec-shell-panel openspec-change-action" role="dialog" aria-modal="true"
    aria-label="Requirement history" tabIndex={-1}>
    <h3>Requirement history</h3>
    <p>{capability}</p>
    {requirements.length > 0 && <label>Requirement
      <select value={selected} onChange={(event) => {
        setSelected(event.target.value);
        setError("");
        setHistory(undefined);
        setLoading(true);
      }}>
        <option value="">Select a requirement</option>
        {requirements.map((title) => <option key={title}>{title}</option>)}
      </select>
    </label>}
    {loading && <p role="status">Reading requirements...</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && history?.source && <>
      <p>Canonical source <code>{history.source.file}:{history.source.line}</code></p>
      {history.source.scenarios.length > 0 && <ul aria-label="Canonical scenarios">
        {history.source.scenarios.map((scenario, index) => <li key={index}>{scenario}</li>)}
      </ul>}
      <h4>Matching changes</h4>
      {history.changes?.length ? <ul>
        {history.changes.map((entry) => <li key={entry.file}>
          <details>
            <summary>{entry.change} ({entry.archived ? "archived" : "active"})</summary>
            <p><code>{entry.file}:{entry.line}</code></p>
            {entry.introduction && <p>Introduced in <code>{entry.introduction.commit}</code>
              {entry.introduction.link && <>{ " " }<a href={entry.introduction.link} target="_blank" rel="noreferrer">
                Open PR {entry.introduction.request}
              </a></>}
              {!entry.introduction.link && entry.introduction.request && <> (PR {entry.introduction.request})</>}
            </p>}
            {entry.scenarios.length > 0 && <ul>{entry.scenarios.map((scenario, index) => <li key={index}>{scenario}</li>)}</ul>}
            {entry.tests.length > 0 && <ul aria-label="JUnit associations">
              {entry.tests.map((test, index) => <li key={index}>{test.scenario} <code>{test.classname} / {test.name}</code></li>)}
            </ul>}
          </details>
        </li>)}
      </ul> : <p>No matching deltas in this checkout.</p>}
      {history.partial && <p>Some history could not be inspected within the available checkout and reading limits.</p>}
    </>}
    {!loading && !error && !requirements.length && <p>No requirements found in this specification.</p>}
    <button className="button" type="button" onClick={onClose}>Close</button>
  </section>;
}
