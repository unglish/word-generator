import { mkdirSync, writeFileSync } from "node:fs";

/** The lines of a Markdown table. */
export function table(head: string[], rows: (string | number)[][]): string[] {
  return [head, head.map(() => "---"), ...rows].map(cells => `| ${cells.join(" | ")} |`);
}

/** Writes a report to `memory/`, which Git ignores. */
export function saveReport(name: string, report: object, markdown: string[]): void {
  mkdirSync("memory", { recursive: true });
  writeFileSync(`memory/${name}.json`, `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(`memory/${name}.md`, `${markdown.join("\n")}\n`);
  console.log(`Saved memory/${name}.json and memory/${name}.md`);
}
