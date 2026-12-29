import { changeDocuments } from "./change-documents.js";
import { parseQuestions } from "./decisions-file.js";
import { say } from "./message-register.js";

function escapeText(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function section(title: string, text: string) {
  return `<section><h2>${escapeText(title)}</h2><pre>${escapeText(text)}</pre></section>`;
}

export async function readChangeBrief(root: string, change: string): Promise<string> {
  try {
    const documents = await changeDocuments(root, change);
    const proposal = await documents.read("proposal.md");
    if (!proposal?.trim()) throw new Error("Missing proposal");
    const design = await documents.read("design.md");
    const specs = await documents.deltas();
    const questions = parseQuestions(await documents.read("decisions.md"))
      .filter((question) => question.answer === undefined)
      .map((question) => `${question.id}: ${question.text}`);
    const content = [
      section("Proposal", proposal),
      section("Design", design?.trim() ? design : "No design supplied."),
      ...(specs.length ? specs.sort((a, b) => a.capability.localeCompare(b.capability)).map(({ capability, text }) => section(`Delta: ${capability}`, text))
        : [section("Deltas", "No specification deltas found.")]),
      section("Open questions", questions.join("\n") || "No unanswered operator questions found."),
    ];
    return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeText(change)} | OpenSpec Workbench</title>
<style>
body { max-width: 76ch; margin: 3rem auto; padding: 0 1rem; color: #17243a; font: 1rem/1.6 system-ui, sans-serif; }
h1, h2 { overflow-wrap: anywhere; }
h2 { margin-top: 2rem; border-bottom: 1px solid #b6c8df; color: #164a84; }
pre { white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; }
@media print { h2 { break-after: avoid; } }
</style></head>
<body><main><h1>${escapeText(change)}</h1><p>OpenSpec Workbench | Working copy</p>
${content.join("\n")}
</main></body></html>`;
  } catch {
    throw new Error(say("OSW-CHG-042").text);
  }
}
