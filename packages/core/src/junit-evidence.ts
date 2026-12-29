import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, realpath, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { SaxesParser } from "saxes";
import { z } from "zod";
import { JUNIT_XML_MAX_BYTES } from "./change-actions.js";
import { assertValidChangeName } from "./change-name.js";
import { ciJUnitSource, type CiJUnitSource } from "./ci-junit.js";
import { openGit } from "./git-client.js";
import { formatMessage, say } from "./message-register.js";
import type { ReviewScenario } from "./scenario-evidence.js";
import { editMappingFile, type ScenarioMappingPreview } from "./scenario-mapping-edit.js";

const sha = z.string().regex(/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/u);
const label = z.string().min(1).max(400);
const identity = z.strictObject({ classname: z.string().max(400), name: label });
const testcase = identity.extend({ state: z.enum(["passed", "failed", "error", "skipped"]) });
const snapshot = z.strictObject({ testedCommit: sha, importedAt: z.string().datetime(), tests: z.array(testcase).max(2000),
  ciSource: ciJUnitSource.optional() });
const scenarioIdentity = z.strictObject({ capability: label, requirement: label, scenario: label });
const associations = z.strictObject({ scenarios: z.array(scenarioIdentity.extend({
  tests: z.array(identity).min(1).max(100),
})).max(1000) });
const request = z.strictObject({ head: sha, testedCommit: sha, xml: z.string() });
const reportId = z.string().regex(/^[a-f0-9]{64}$/u);
const testSelection = z.strictObject({ head: sha, reportId, scenario: scenarioIdentity, test: identity });
const repairSelection = z.strictObject({ head: sha, fromScenario: scenarioIdentity, scenario: scenarioIdentity });
const mappingSelection = z.union([testSelection, repairSelection]);
const testMappingRequest = z.discriminatedUnion("mode", [
  z.strictObject({ mode: z.literal("preview"), selection: mappingSelection }),
  z.strictObject({ mode: z.literal("save"), selection: mappingSelection, revision: reportId }),
]);
export type JUnitMappingRequest = z.infer<typeof testMappingRequest>;
export type JUnitMappingPreview = ScenarioMappingPreview<z.infer<typeof mappingSelection>>;
type TestCase = z.infer<typeof testcase>;
type Snapshot = z.infer<typeof snapshot>;
type Associations = z.infer<typeof associations>;
const MAPPING_MAX_BYTES = 256 * 1024;

export interface JUnitMappingChoices {
  scenarios: ReviewScenario[];
  tests: TestCase[];
  testedCommit: string;
  reportId: string;
  ciSource?: CiJUnitSource;
}

export interface JUnitRepairChoices {
  scenarios: ReviewScenario[];
  unresolved: (ReviewScenario & { testCount: number })[];
}

function refused(): Error {
  return new Error(formatMessage(say("OSW-CHG-014")));
}

/** JUnit is data. No entities, report output, filesystem access or network. */
export function parseJUnit(xml: string): TestCase[] {
  if (Buffer.byteLength(xml, "utf8") > JUNIT_XML_MAX_BYTES) throw refused();
  const parser = new SaxesParser();
  const stack: string[] = [];
  const tests: TestCase[] = [];
  let current: (TestCase & { depth: number }) | undefined;
  parser.on("doctype", () => { throw refused(); });
  parser.on("error", () => { throw refused(); });
  parser.on("opentag", (tag) => {
    stack.push(tag.name);
    if (stack.length > 64 || (stack.length === 1 && !["testsuite", "testsuites"].includes(tag.name))) throw refused();
    if (tag.name === "testcase") {
      if (current || !stack.slice(0, -1).includes("testsuite") || tests.length >= 2000) throw refused();
      const parsed = identity.safeParse({ classname: tag.attributes.classname ?? "", name: tag.attributes.name });
      if (!parsed.success) throw refused();
      const notRun = ["notrun", "disabled", "skipped"].includes(String(tag.attributes.status ?? "").toLowerCase())
        || ["suppressed", "skipped"].includes(String(tag.attributes.result ?? "").toLowerCase());
      current = { ...parsed.data, state: notRun ? "skipped" : "passed", depth: stack.length };
    } else if (current && stack.length === current.depth + 1) {
      if (tag.name === "error") current.state = "error";
      else if (tag.name === "failure" && current.state !== "error") current.state = "failed";
      else if (tag.name === "skipped" && current.state === "passed") current.state = "skipped";
    }
  });
  parser.on("closetag", () => {
    if (current && stack.length === current.depth) {
      const { depth: _depth, ...test } = current;
      tests.push(test);
      current = undefined;
    }
    stack.pop();
  });
  try { parser.write(xml).close(); } catch { throw refused(); }
  return tests;
}

async function evidencePath(root: string, change: string, create = false, baseline = false): Promise<string> {
  assertValidChangeName(change);
  const common = await realpath((await openGit(root).raw(["rev-parse", "--path-format=absolute", "--git-common-dir"])).trim());
  const directory = path.join(common, "openspec-ui", "junit");
  if (create) await mkdir(directory, { recursive: true });
  const resolved = await realpath(directory).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return undefined;
  });
  if (resolved !== undefined && path.relative(directory, resolved) !== "") throw refused();
  return path.join(directory, createHash("sha256").update(change).digest("hex") + (baseline ? ".baseline.json" : ".json"));
}

export async function importJUnit(root: string, change: string, input: unknown, displayedHead: string | undefined,
  ciSource?: CiJUnitSource, baselineCommit?: string,
): Promise<void> {
  const parsed = request.safeParse(input);
  if (!parsed.success) throw refused();
  const value = parsed.data;
  const git = openGit(root);
  const currentHead = async () => (await git.raw(["rev-parse", "--verify", "HEAD"])).trim();
  if (value.head !== displayedHead || await currentHead() !== value.head) throw new Error(formatMessage(say("OSW-CHG-015")));
  const declared = (await git.raw(["rev-parse", "--verify", "--end-of-options", `${value.testedCommit}^{commit}`]).catch(() => "")).trim();
  if (declared !== value.testedCommit) throw new Error(formatMessage(say("OSW-CHG-016")));
  if (baselineCommit !== undefined && declared !== baselineCommit) {
    throw new Error("The baseline report must name the current target commit shown in PR Review.");
  }
  const data: Snapshot = { testedCommit: declared, importedAt: new Date().toISOString(), tests: parseJUnit(value.xml),
    ...(ciSource === undefined ? {} : { ciSource: ciJUnitSource.parse(ciSource) }) };
  const file = await evidencePath(root, change, true, baselineCommit !== undefined);
  const temporary = file + "." + randomUUID();
  try {
    await writeFile(temporary, JSON.stringify(data), { flag: "wx", mode: 0o600 });
    if (await currentHead() !== value.head) throw new Error(formatMessage(say("OSW-CHG-015")));
    await rename(temporary, file);
  } finally {
    await unlink(temporary).catch((error: NodeJS.ErrnoException) => { if (error.code !== "ENOENT") throw error; });
  }
}

export async function readJUnit(root: string, change: string, baseline = false): Promise<Snapshot | undefined> {
  const file = await evidencePath(root, change, false, baseline);
  const info = await lstat(file).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "ENOENT") throw error;
    return undefined;
  });
  if (!info) return undefined;
  if (!info.isFile() || info.size > 1024 * 1024) throw refused();
  return snapshot.parse(JSON.parse(await readFile(file, "utf8")));
}

export const scenarioKey = (one: ReviewScenario) => JSON.stringify([one.capability, one.requirement, one.scenario]);
export const testKey = (one: { classname: string; name: string }) => JSON.stringify([one.classname, one.name]);
const snapshotId = (report: Snapshot) => createHash("sha256").update(JSON.stringify(report)).digest("hex");

export function parseJUnitAssociations(mapping: string | undefined): Associations {
  if (mapping === undefined) return { scenarios: [] };
  if (Buffer.byteLength(mapping, "utf8") > MAPPING_MAX_BYTES) throw refused();
  const data = associations.parse(JSON.parse(mapping));
  const seen = new Set<string>();
  for (const row of data.scenarios) {
    const key = scenarioKey(row);
    if (seen.has(key) || new Set(row.tests.map(testKey)).size !== row.tests.length) throw refused();
    seen.add(key);
  }
  return data;
}

export async function editJUnitMapping(root: string, change: string, head: string | undefined, input: unknown,
  choices: JUnitMappingChoices | undefined, repair?: JUnitRepairChoices,
): Promise<{ preview: JUnitMappingPreview } | { saved: true }> {
  const edit = testMappingRequest.parse(input);
  const { selection } = edit;
  if ("fromScenario" in selection) {
    if (!repair?.unresolved.some((entry) => scenarioKey(entry) === scenarioKey(selection.fromScenario))
        || !repair.scenarios.some((entry) => scenarioKey(entry) === scenarioKey(selection.scenario))) {
      throw new Error("Choose an unresolved mapping and a scenario from the reviewed commit.");
    }
    return editMappingFile(root, change, head, edit, {
      filename: "scenario-tests.json",
      maxBytes: MAPPING_MAX_BYTES,
      append(previous) {
        const data = parseJUnitAssociations(previous);
        const previousKey = scenarioKey(selection.fromScenario);
        const source = data.scenarios.find((entry) => scenarioKey(entry) === previousKey);
        if (!source) throw new Error("The unresolved mapping was removed. Open a fresh review before repairing it.");
        const targetKey = scenarioKey(selection.scenario);
        const target = data.scenarios.find((entry) => scenarioKey(entry) === targetKey);
        if (target) {
          target.tests = [...new Map([...target.tests, ...source.tests].map((test) => [testKey(test), test])).values()];
          data.scenarios = data.scenarios.filter((entry) => entry !== source);
        } else {
          Object.assign(source, selection.scenario);
        }
        return serializeAssociations(data);
      },
    });
  }
  if (!choices || choices.reportId !== selection.reportId
      || !choices.scenarios.some((one) => scenarioKey(one) === scenarioKey(selection.scenario))
      || !choices.tests.some((one) => testKey(one) === testKey(selection.test))) {
    throw new Error("Choose a scenario and a unique testcase from the current JUnit report.");
  }
  return editMappingFile(root, change, head, edit, {
    filename: "scenario-tests.json",
    maxBytes: MAPPING_MAX_BYTES,
    append(previous) {
      let data: Associations;
      try { data = parseJUnitAssociations(previous); }
      catch { throw new Error("Resolve invalid or duplicate entries in scenario-tests.json before adding a test."); }
      const row = data.scenarios.find((one) => scenarioKey(one) === scenarioKey(selection.scenario));
      if (row?.tests.some((test) => testKey(test) === testKey(selection.test))) {
        throw new Error("This testcase is already linked to the selected scenario.");
      }
      if (row) row.tests.push(selection.test);
      else data.scenarios.push({ ...selection.scenario, tests: [selection.test] });
      return serializeAssociations(data);
    },
    async verifyEvidence() {
      const current = await readJUnit(root, change);
      if (!current || snapshotId(current) !== selection.reportId) {
        throw new Error("The JUnit report moved. Open a fresh review before saving.");
      }
    },
  });
}

function serializeAssociations(data: Associations): string {
  const next = JSON.stringify(data, null, 2) + "\n";
  if (Buffer.byteLength(next, "utf8") > MAPPING_MAX_BYTES || !associations.safeParse(data).success) {
    throw new Error("The association exceeds the scenario-tests.json format limits.");
  }
  return next;
}

function unresolvedAssociations(data: Associations, scenarios: ReviewScenario[]): JUnitRepairChoices["unresolved"] {
  const keys = new Set(scenarios.map(scenarioKey));
  return data.scenarios.filter((entry) => !keys.has(scenarioKey(entry)))
    .map(({ capability, requirement, scenario, tests }) => ({ capability, requirement, scenario, testCount: tests.length }));
}

function repairChoices(mapping: string | undefined, scenarios: ReviewScenario[]): JUnitRepairChoices | undefined {
  if (mapping === undefined || scenarios.length === 0) return undefined;
  try {
    const unresolved = unresolvedAssociations(parseJUnitAssociations(mapping), scenarios);
    if (unresolved.length === 0) return undefined;
    return { unresolved, scenarios: scenarios.map(({ capability, requirement, scenario }) => ({ capability, requirement, scenario })) };
  } catch {
    return undefined;
  }
}

// Values are displayed as code, never as report-supplied Markdown or HTML.
function literal(text: string): string {
  const safe = text.replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, " ");
  const fence = "`".repeat(Math.max(0, ...(safe.match(/`+/gu) ?? []).map((one) => one.length)) + 1);
  return `${fence} ${safe} ${fence}`;
}

export function junitScenarioSummary(scenarios: ReviewScenario[], mapping: string | undefined, report: Snapshot | undefined, head: string): string[] {
  if (scenarios.length === 0 && report === undefined && mapping === undefined) return [];
  const lines = ["", "### Scenario test results (JUnit)", ""];
  const rows = new Map<string, z.infer<typeof identity>[]>();
  if (mapping !== undefined) {
    try {
      const data = parseJUnitAssociations(mapping);
      for (const row of data.scenarios) rows.set(scenarioKey(row), row.tests);
      const unresolved = unresolvedAssociations(data, scenarios);
      if (unresolved.length > 0) {
        lines.push(`- Unresolved JUnit mappings: ${unresolved.length}. These scenario headings are absent from the reviewed delta.`);
        for (const { capability, requirement, scenario, testCount } of unresolved.slice(0, 30)) {
          lines.push(`  - ${literal(capability)} / ${literal(requirement)} / ${literal(scenario)} (${testCount} linked test(s)).`);
        }
        if (unresolved.length > 30) lines.push(`  - ${unresolved.length - 30} more unresolved mappings.`);
      }
    } catch {
      rows.clear();
      lines.push("- scenario-tests.json is invalid or names duplicate scenarios or tests.");
    }
  } else lines.push("- Commit scenario-tests.json beside the proposal to associate scenarios with exact JUnit tests.");
  if (!report) lines.push("- No JUnit report imported. Import one with an explicitly declared tested commit.");
  else {
    if (report.ciSource) {
      const source = report.ciSource;
      const execution = source.forge === "Gitea" ? `run #${source.execution}, artifact #${source.artifact}`
        : `job #${source.execution}, pipeline #${source.pipeline}`;
      lines.push(`- CI source: ${source.forge} ${literal(source.repository)}, ${execution}. The CI checkout and execution metadata agreed on ${literal(report.testedCommit)}.`);
      lines.push(`- Imported at ${literal(report.importedAt)}.`);
    } else {
      lines.push(`- User-declared tested commit: ${literal(report.testedCommit)}. Imported at ${literal(report.importedAt)}.`);
      if (report.testedCommit === head) lines.push("- The declared revision matches the reviewed commit; this attribution is not independently verified.");
    }
    if (report.testedCommit !== head) lines.push("- Historical report: the tested revision differs from the reviewed commit. These are not current passing results.");
  }
  if (scenarios.length === 0) lines.push("- No added or modified scenarios were found in the reviewed commit.");
  lines.push("- Test results are observations, not proof of scenario coverage; suite/job totals do not establish an individual test result.");
  for (const scenario of scenarios) {
    lines.push(`- ${literal(scenario.capability)} / ${literal(scenario.requirement)} / ${literal(scenario.scenario)}`);
    const tests = rows.get(scenarioKey(scenario)) ?? [];
    if (!tests.length) lines.push("  - No test linked.");
    for (const test of tests) {
      const matches = report?.tests.filter((one) => testKey(one) === testKey(test)) ?? [];
      const state = !report ? "no report" : matches.length === 0 ? "missing" : matches.length > 1 ? "ambiguous (duplicate test identity)" : matches[0]!.state;
      lines.push(`  - ${literal(test.classname)} / ${literal(test.name)}: ${report && report.testedCommit !== head ? "historical " : ""}${state}.`);
    }
  }
  return lines;
}

export function indexTests(tests: TestCase[]): Map<string, TestCase | null> {
  const result = new Map<string, TestCase | null>();
  for (const test of tests) {
    const key = testKey(test);
    result.set(key, result.has(key) ? null : test);
  }
  return result;
}

export function junitDifference(base: TestCase[], current: TestCase[]) {
  const before = indexTests(base);
  const after = indexTests(current);
  const observed = (test: TestCase | null | undefined) => test === null ? "ambiguous" : test?.state ?? "absent";
  return [...new Set([...before.keys(), ...after.keys()])].sort().flatMap((key) => {
    const baseline = observed(before.get(key));
    const reviewed = observed(after.get(key));
    if (baseline === reviewed && baseline !== "ambiguous") return [];
    const [classname, name] = JSON.parse(key) as [string, string];
    return [{ key, classname, name, baseline, reviewed }];
  });
}

function junitComparison(baseline: Snapshot | undefined, current: Snapshot | undefined,
  base: string, head: string, mapping: string | undefined, scenarios: ReviewScenario[]): string[] {
  const lines = ["", "### JUnit changes since the target", ""];
  lines.push(`- Expected baseline ${literal(base)} and reviewed commit ${literal(head)}.`);
  if (!baseline) return [...lines, "- Import a JUnit baseline for the target commit."];
  if (baseline.testedCommit !== base) return [...lines, `- The saved baseline tested ${literal(baseline.testedCommit)}. Import a report for the current target.`];
  if (!current) return [...lines, "- Import a JUnit report for the reviewed commit."];
  if (current.testedCommit !== head) return [...lines, `- The saved review report tested ${literal(current.testedCommit)}. Import a report for this review.`];
  lines.push(`- The baseline revision is user-declared. The review report revision is ${current.ciSource ? "reported by CI" : "user-declared"}.`);
  const changes = junitDifference(baseline.tests, current.tests);
  if (!changes.length) return [...lines, "- No changed testcase outcomes were observed."];
  const matches = new Map<string, string[]>();
  try {
    const keys = new Set(scenarios.map(scenarioKey));
    for (const row of parseJUnitAssociations(mapping).scenarios) {
      if (!keys.has(scenarioKey(row))) continue;
      for (const identity of row.tests) {
        const key = testKey(identity);
        const titles = matches.get(key) ?? [];
        if (titles.length < 3) titles.push(`${row.capability} / ${row.requirement} / ${row.scenario}`);
        matches.set(key, titles);
      }
    }
  } catch {
    lines.push("- Scenario associations could not be read.");
  }
  lines.push(`- ${changes.length} changed or ambiguous testcase(s). An absent testcase has no observed outcome.`);
  for (const row of changes.slice(0, 40)) {
    const related = matches.get(row.key) ?? [];
    lines.push(`- ${literal(row.classname)} / ${literal(row.name)}: ${row.baseline} to ${row.reviewed}.`);
    if (related.length) lines.push(`  - Scenarios: ${related.map(literal).join(", ")}.`);
  }
  if (changes.length > 40) lines.push(`- Showing 40 of ${changes.length} rows.`);
  return lines;
}

export async function readJUnitReview(root: string, change: string, head: string, scenarios: ReviewScenario[], base?: string):
Promise<{ lines: string[]; choices?: JUnitMappingChoices; repair?: JUnitRepairChoices }> {
  const git = openGit(root);
  const mapping = await git.raw(["show", `${head}:openspec/changes/${change}/scenario-tests.json`]).catch(() => undefined);
  const repair = repairChoices(mapping, scenarios);
  let report: Snapshot | undefined;
  try { report = await readJUnit(root, change); }
  catch { return { repair, lines: [...junitScenarioSummary(scenarios, mapping, undefined, head), "- Saved JUnit evidence could not be read; import a new report."] }; }
  const lines = junitScenarioSummary(scenarios, mapping, report, head);
  if (base !== undefined) {
    const baseline = await readJUnit(root, change, true).catch(() => undefined);
    lines.push(...junitComparison(baseline, report, base, head, mapping, scenarios));
  }
  if (!report || scenarios.length === 0) return { lines, repair };
  const counts = new Map<string, number>();
  for (const test of report.tests) counts.set(testKey(test), (counts.get(testKey(test)) ?? 0) + 1);
  const tests = report.tests.filter((test) => counts.get(testKey(test)) === 1);
  if (tests.length === 0) return { repair, lines: [...lines, "- No unique testcases are available to link from this report."] };
  return { lines, repair, choices: { tests, testedCommit: report.testedCommit, reportId: snapshotId(report),
    ...(report.ciSource === undefined ? {} : { ciSource: report.ciSource }),
    scenarios: scenarios.map(({ capability, requirement, scenario }) => ({ capability, requirement, scenario })) } };
}
