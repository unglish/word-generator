import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parseArgs } from "node:util";

/** Reads a JSON file. Syntax errors omit the parser's message, which quotes private file content. */
export async function loadJson<T>(path: string): Promise<T> {
  const text = await readFile(resolve(path), "utf8");
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("Input file is not valid JSON. Check its syntax and try again.");
  }
}

/** Writes a new file, by default for its owner only. Never replaces one. */
export async function saveNew(path: string, text: string, mode = 0o600): Promise<void> {
  await writeFile(resolve(path), text, { flag: "wx", mode });
}
export const saveJson = (path: string, value: unknown) => saveNew(path, `${JSON.stringify(value)}\n`);

/** The values given for an option of a command. */
export interface Options {
  one(name: string): string;
  maybe(name: string): string | undefined;
  all(name: string): string[];
  flag(name: string): boolean;
}

/** Runs the command named first on the command line and prints the line it returns, or only the message of its error. */
export async function runCommand(
  commands: Record<string, (options: Options) => Promise<string>>, names: string[], flags: string[] = [],
): Promise<void> {
  try {
    const [command = "", ...args] = process.argv.slice(2);
    if (!Object.hasOwn(commands, command)) throw new Error(`Use ${Object.keys(commands).join(", ")}.`);
    const { values } = parseArgs({ args, options: {
      ...Object.fromEntries(names.map(name => [name, { type: "string" as const, multiple: true }])),
      ...Object.fromEntries(flags.map(name => [name, { type: "boolean" as const }])),
    } });
    const given = (name: string) => [values[name] ?? []].flat().map(String);
    const all = (name: string) => {
      if (!given(name).length) throw new Error(`--${name} is required.`);
      return given(name);
    };
    const one = (name: string) => all(name)[all(name).length - 1];
    console.log(await commands[command]({ all, one, maybe: name => given(name).at(-1), flag: name => values[name] === true }));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
}
