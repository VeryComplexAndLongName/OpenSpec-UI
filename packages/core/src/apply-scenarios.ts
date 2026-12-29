import { changeDocuments } from "./change-documents.js";
import { openGit } from "./git-client.js";
import { indexTests, parseJUnitAssociations, readJUnit, scenarioKey, testKey } from "./junit-evidence.js";
import { scenarioEvidence, type ReviewScenario } from "./scenario-evidence.js";

type Report = Awaited<ReturnType<typeof readJUnit>>;
const unavailable = { message: "Apply scenarios unavailable: check the change deltas, scenario-tests.json and saved JUnit evidence." };

function label(value: string) {
  return value.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, " ").slice(0, 400);
}

export function summarizeApplyScenarios(scenarios: ReviewScenario[], mapping: string | undefined, report: Report, head?: string) {
  const links = new Map(parseJUnitAssociations(mapping).scenarios.map((row) => [scenarioKey(row), row.tests]));
  const results = indexTests(report?.tests ?? []);
  const historical = report !== undefined && report.testedCommit !== head;
  const counts = { passed: 0, unlinked: 0, unknown: 0, historical: 0, nonPassing: 0 };
  const tasks: string[] = [];
  let gaps = 0;
  for (const scenario of scenarios) {
    const tests = links.get(scenarioKey(scenario));
    links.delete(scenarioKey(scenario));
    const issues: string[] = [];
    if (!tests) issues.push("Link a test in PR Review");
    for (const test of tests ?? []) {
      const match = results.get(testKey(test));
      const state = !report ? "no report" : match === null ? "ambiguous" : match?.state ?? "missing";
      if (state !== "passed" || historical) {
        issues.push(`${label(test.classname)} / ${label(test.name)} (${historical ? "historical " : ""}${state})`);
      }
    }
    if (!issues.length) {
      counts.passed++;
      continue;
    }
    if (!tests) counts.unlinked++;
    else if (historical) counts.historical++;
    else if (tests.some((test) => {
      const state = results.get(testKey(test))?.state;
      return state && state !== "passed";
    })) counts.nonPassing++;
    else counts.unknown++;
    gaps++;
    if (tasks.length < 50) {
      const title = [scenario.capability, scenario.requirement, scenario.scenario].map(label).join(" / ");
      const task = `- [ ] ${title}: ${issues.join("; ")}`;
      tasks.push(task.length > 1200 ? task.slice(0, 1200) + " (truncated)" : task);
    }
  }
  if (gaps > tasks.length) tasks.push(`Showing 50 of ${gaps} follow-ups. See PR Review for the rest.`);
  const revision = report ? `Tested commit ${report.testedCommit} (${report.ciSource ? "CI" : "user-declared"}). `
    + (historical ? "Historical: working tree changed or revision unconfirmed." : "Matches clean HEAD.") : "No JUnit report.";
  const message = `Apply scenarios: ${scenarios.length} total, ${counts.passed} with all linked tests passing, `
    + `${counts.unlinked} unlinked, ${counts.unknown} unknown, ${counts.historical} historical, ${counts.nonPassing} non-passing. `
    + revision + (links.size ? ` ${links.size} unresolved mapping(s). Repair in PR Review.` : "");
  return { message, applyScenarios: tasks.join("\n") };
}

export async function applyScenarioReport(root: string, change: string): Promise<{ message: string; applyScenarios?: string } | undefined> {
  try {
    const documents = await changeDocuments(root, change);
    const deltas = await documents.deltas();
    const { scenarios } = scenarioEvidence(deltas);
    if (!scenarios.length) return undefined;
    if (scenarios.length > 1000 || new Set(scenarios.map(scenarioKey)).size !== scenarios.length) return unavailable;
    const mapping = await documents.read("scenario-tests.json");
    const report = await readJUnit(root, change);
    if (!report || mapping === undefined) return summarizeApplyScenarios(scenarios, mapping, report);
    const git = openGit(root);
    const head = await git.revparse(["HEAD"]);
    const prefix = `openspec/changes/${change}/`;
    const matches = async (file: string, value: string) => {
      const committed = await git.raw(["show", `${head}:${prefix}${file}`]).catch(() => undefined);
      return value.replaceAll("\r\n", "\n") === committed?.replaceAll("\r\n", "\n");
    };
    if (!await matches("scenario-tests.json", mapping)) return summarizeApplyScenarios(scenarios, mapping, report);
    for (const { capability, text } of deltas) {
      if (!await matches(`specs/${capability}/spec.md`, text)) return summarizeApplyScenarios(scenarios, mapping, report);
    }
    const dirty = await git.raw(["status", "--porcelain", "--untracked-files=normal", "--ignore-submodules=none"]);
    const clean = !dirty && head === await git.revparse(["HEAD"]);
    return summarizeApplyScenarios(scenarios, mapping, report, clean ? head : undefined);
  } catch {
    return unavailable;
  }
}
