// A `.yaml` or `.yml` file's module: its data, typed as `as const` would type it. YAML 1.2, read
// with yaml (DESIGN.md, "The YAML parser: yaml"). `@motherload/md` reads a Markdown file's
// frontmatter with `parseYamlFile`.
import { parseAllDocuments, visit, type Document } from "yaml";
import { carry, CODES, fail, moduleLoader, valueModule, type Parsed, type Problem } from "@motherload/core";

/** The aliases with no anchor before them, which yaml reports only by throwing from `toJS`, with no place. */
function unresolvedAliases(doc: Document): Problem[] {
  const problems: Problem[] = [];
  const anchors = new Set<string>();
  visit(doc, {
    Value(_, node) {
      if (node.anchor) anchors.add(node.anchor);
    },
    Alias(_, alias) {
      if (anchors.has(alias.source)) return;
      const [start, end] = alias.range!;
      problems.push({ message: `The alias *${alias.source} has no anchor before it.`, start, length: Math.max(end - start, 1), code: CODES.syntax });
    },
  });
  return problems;
}

export function parseYamlFile(source: string): Parsed {
  const documents = parseAllDocuments(source, { merge: true });
  // `parseAllDocuments` returns an EmptyStream (an empty array with extra fields) for a file with no document.
  const list = Array.from(documents);
  const problems: Problem[] = list.flatMap((doc) =>
    doc.errors.map((e) => ({ message: e.message.split("\n")[0]!.replace(/:$/, ""), start: e.pos[0], length: Math.max(e.pos[1] - e.pos[0], 1), code: CODES.syntax })),
  );
  if (problems.length === 0) problems.push(...list.flatMap(unresolvedAliases));
  if (problems.length) return { ok: false, problems };
  if (list.length === 0) return { ok: true, value: null };
  const values: unknown[] = [];
  for (const doc of list) {
    try {
      values.push(doc.toJS());
    } catch (error) {
      // What is left has no place of its own: a merge key whose value is no mapping, and yaml's limit on expanding aliases.
      return fail((error as Error).message, doc.contents?.range?.[0] ?? 0, 1);
    }
  }
  // One document is its value; several are the list of their values, in order.
  return carry(values.length === 1 ? values[0] : values);
}

export const loader = moduleLoader("@motherload/yaml", [".yaml", ".yml"], /\.ya?ml$/, (source) => valueModule(parseYamlFile(source)));
