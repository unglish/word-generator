import { dirname, relative, resolve, sep } from "node:path";

const ROOT = resolve(import.meta.dirname, "../..");

/** Report every import that `allowed` does not name. A name that ends in a slash is a folder. */
export const importsOnly = {
  meta: {
    type: "problem",
    schema: [{
      type: "object",
      properties: {
        allowed: { type: "array", items: { type: "string" } },
        message: { type: "string" },
      },
      required: ["allowed", "message"],
      additionalProperties: false,
    }],
  },
  create(context) {
    const [{ allowed, message }] = context.options;
    const moduleName = (source) => source.startsWith(".")
      ? relative(ROOT, resolve(dirname(context.filename), source)).replaceAll(sep, "/").replace(/\.js$/, ".ts")
      : source;
    return {
      "ImportDeclaration, ExportNamedDeclaration, ExportAllDeclaration, ImportExpression, TSImportType"({ source }) {
        if (typeof source?.value !== "string") return;
        const name = moduleName(source.value);
        if (allowed.some((entry) => entry.endsWith("/") ? name.startsWith(entry) : name === entry)) return;
        context.report({ node: source, message });
      },
    };
  },
};
