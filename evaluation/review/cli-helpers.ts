import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

/** Reads a JSON file. Syntax errors omit the parser's message, which quotes private file content. */
export async function loadJson<T>(path: string): Promise<T> {
  const text = await readFile(resolve(path), "utf8");
  try {
    return JSON.parse(text) as T;
  } catch (error) {
    if (error instanceof SyntaxError) throw new Error("Input file is not valid JSON. Check its syntax and try again.");
    throw error;
  }
}
