import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { captureRun, type CaptureOptions } from "./capture.js";
import { compareRuns, comparisonMarkdown, type ComparisonReport } from "./compare.js";
import { git as runGit } from "./git.js";
import { readRun } from "./run-files.js";

/** Write both report formats into an existing directory without replacing earlier reports. */
export async function writeComparison(directory: string, report: ComparisonReport): Promise<void> {
  await writeFile(join(directory, "comparison.json"), `${JSON.stringify(report, null, 2)}\n`, { flag: "wx" });
  await writeFile(join(directory, "comparison.md"), comparisonMarkdown(report), { flag: "wx" });
}

/** `root` is the candidate as it stands. `base` names the ref whose merge base with HEAD is the baseline. */
type MergeBaseOptions = Pick<CaptureOptions, "root" | "out" | "cohort" | "protocol" | "progress"> & { base: string };

/**
 * Capture the merge base's generator and the current checkout with one harness, in one
 * environment, then compare them. Writes `baseline/`, `candidate/`, and the reports to `out`.
 */
export async function compareWithMergeBase({ base, out, ...options }: MergeBaseOptions): Promise<ComparisonReport> {
  const { root, progress } = options;
  const git = (...args: string[]) => runGit(root, ...args);
  const mergeBase = git("merge-base", "HEAD", base), head = git("rev-parse", "HEAD");
  const baseline = join(out, "baseline"), candidate = join(out, "candidate");
  await mkdir(dirname(out), { recursive: true });
  await mkdir(out); // Existing comparisons are never replaced.
  const scratch = await mkdtemp(join(tmpdir(), "unglish-quality-merge-base-"));
  const checkout = join(scratch, "checkout");
  try {
    git("worktree", "add", "--detach", checkout, mergeBase);
    try {
      progress?.(`Capturing merge base ${mergeBase} from a temporary worktree`);
      await captureRun({ ...options, generatorRoot: checkout, out: baseline, id: `merge-base-${mergeBase.slice(0, 12)}` });
    } finally {
      git("worktree", "remove", "--force", checkout);
    }
  } finally {
    await rm(scratch, { recursive: true, force: true });
  }
  progress?.(`Capturing candidate ${head} from ${root}`);
  await captureRun({ ...options, out: candidate, id: `candidate-${head.slice(0, 12)}` });
  const report = compareRuns({ baseline: await readRun(baseline), candidate: await readRun(candidate) });
  await writeComparison(out, report);
  return report;
}
